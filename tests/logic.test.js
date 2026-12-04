const assert = require('assert');
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/\/\/ <logic>([\s\S]*?)\/\/ <\/logic>/);
assert(m, 'logic block not found in index.html');
const L = new Function(m[1] + '; return {WEDDING_AT, countdownParts, normalizePhone, validateRsvp, validateWish, postRow, getWishes, renderWishes, guarded, alphaBounds, layerState, stageProgress, tabForScroll, guestName, monthGrid};')();
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('ok -', name); };

(async () => {
  const T = L.WEDDING_AT;
  await t('countdown 10 days out', () => { const r = L.countdownParts(new Date(T - 10*864e5), T); assert.strictEqual(r.days, 10); assert.strictEqual(r.passed, false); });
  await t('countdown at target', () => { const r = L.countdownParts(T, T); assert.deepStrictEqual(r, {days:0,hours:0,minutes:0,seconds:0,passed:true}); });
  await t('countdown after target has no negatives', () => { const r = L.countdownParts(new Date(+T + 864e5), T); assert.strictEqual(r.passed, true); assert(r.days>=0&&r.hours>=0&&r.minutes>=0&&r.seconds>=0); });
  await t('wedding time is 11:00 MYT', () => assert.strictEqual(T.toISOString(), '2027-07-03T03:00:00.000Z'));

  await t('phone formats', () => {
    assert.strictEqual(L.normalizePhone('012-345 6789'), '0123456789');
    assert.strictEqual(L.normalizePhone('+60123456789'), '+60123456789');
    assert.strictEqual(L.normalizePhone('(012) 3456789'), '0123456789');
    assert.strictEqual(L.normalizePhone('abc'), null);
    assert.strictEqual(L.normalizePhone('12'), null);
  });
  await t('rsvp validation', () => {
    assert.strictEqual(L.validateRsvp({name:'', phone:'0123456789', attendance:'hadir'}).ok, false);
    assert.strictEqual(L.validateRsvp({name:'Ali', phone:'0123456789', attendance:''}).ok, false);
    const r = L.validateRsvp({name:' Ali ', phone:'012-3456789', attendance:'hadir'});
    assert.deepStrictEqual(r, {ok:true, value:{name:'Ali', phone:'0123456789', attendance:'hadir', pax:1}});
  });
  await t('pax rules', () => {
    const v = x => L.validateRsvp(Object.assign({name:'Ali', phone:'0123456789', attendance:'hadir'}, x));
    assert.strictEqual(v({pax:3}).value.pax, 3);
    assert.strictEqual(v({pax:0}).ok, false);
    assert.strictEqual(v({pax:11}).ok, false);
    assert.strictEqual(v({pax:'x'}).ok, false);
    assert.strictEqual(v({attendance:'tidak_hadir', pax:5}).value.pax, 1);
  });
  await t('wish validation', () => {
    assert.strictEqual(L.validateWish({name:'Ali', message:'x'.repeat(501)}).ok, false);
    assert.strictEqual(L.validateWish({name:'Ali', message:'Tahniah 🎉'}).ok, true);
    assert.strictEqual(L.validateWish({name:'  ', message:'hi'}).ok, false);
  });
  await t('postRow failure paths and request shape', async () => {
    assert.deepStrictEqual(await L.postRow('rsvps', {a:1}, async () => ({ok:false})), {ok:false});
    assert.deepStrictEqual(await L.postRow('rsvps', {a:1}, async () => { throw new Error('offline'); }), {ok:false});
    let seen; const r = await L.postRow('wishes', {a:1}, async (u, o) => { seen = {u, o}; return {ok:true}; });
    assert.strictEqual(r.ok, true);
    assert.strictEqual(seen.u, 'https://cgzgjpptvwliyuqfigzd.supabase.co/rest/v1/wishes');
    assert(seen.o.headers.apikey && seen.o.headers.apikey.startsWith('sb_publishable_'));
    assert.strictEqual(seen.o.method, 'POST');
  });
  await t('getWishes throws on non-2xx', async () => {
    await assert.rejects(() => L.getWishes(async () => ({ok:false, status:500})));
    const rows = await L.getWishes(async () => ({ok:true, json: async () => [{name:'A', message:'B', created_at:'x'}]}));
    assert.strictEqual(rows.length, 1);
  });
  await t('renderWishes never makes markup', () => {
    const made = [];
    const el = () => ({ children: [], textContent: '', className: '', innerHTML: null, append(...c){ this.children.push(...c); }, replaceChildren(...c){ this.children = c; } });
    const doc = { createElement: (tag) => { const e = el(); e.tag = tag; made.push(e); return e; } };
    const list = el();
    L.renderWishes(list, [{name:'<b>x</b>', message:'<script>alert(1)</script>', created_at:'2027-01-01T00:00:00Z'}], doc);
    assert(made.every(e => e.tag !== 'script' && e.innerHTML === null));
    assert(made.some(e => e.textContent === '<script>alert(1)</script>'));
  });
  await t('layerState at start and end', () => {
    const a = L.layerState(0), z = L.layerState(1);
    assert.deepStrictEqual([a.ui, a.door, a.house, a.b, a.c], [1, 0, 1, 0, 0]);
    assert.deepStrictEqual([z.ui, z.door, z.house, z.b, z.c], [0, 1, 0, 0, 1]);
    assert.strictEqual(L.layerState(0.65).b, 1);
    for (const p of [-1, 0.3, 0.9, 2]) { const q = L.layerState(p); assert(Object.values(q).every(v => v >= 0 && v <= 3 && !isNaN(v))); }
  });
  await t('stageProgress clamps', () => {
    assert.strictEqual(L.stageProgress(0, 0, 3000, 800), 0);
    assert.strictEqual(L.stageProgress(1100, 0, 3000, 800), 0.5);
    assert.strictEqual(L.stageProgress(9999, 0, 3000, 800), 1);
    assert.strictEqual(L.stageProgress(5, 0, 800, 800), 0);
  });
  await t('tabForScroll picks the current section', () => {
    const secs = [{id:'tarikh', top:3000}, {id:'lokasi', top:4000}, {id:'rsvp', top:5000}];
    assert.strictEqual(L.tabForScroll(100, secs, 800), null);
    assert.strictEqual(L.tabForScroll(2700, secs, 800), 'tarikh');
    assert.strictEqual(L.tabForScroll(3800, secs, 800), 'lokasi');
    assert.strictEqual(L.tabForScroll(9000, secs, 800), 'rsvp');
  });
  await t('guestName from link', () => {
    assert.strictEqual(L.guestName(''), 'Tetamu Istimewa');
    assert.strictEqual(L.guestName('?to=Ahmad%20Ali'), 'Ahmad Ali');
    assert.strictEqual(L.guestName('?to=%20%20'), 'Tetamu Istimewa');
    assert.strictEqual(L.guestName('?to=' + 'x'.repeat(100)).length, 40);
    assert.strictEqual(L.guestName('?to=<b>x</b>'), '<b>x</b>');
  });
  await t('monthGrid July 2027 starts on Thursday', () => {
    const g = L.monthGrid(2027, 6);
    assert.strictEqual(g.length % 7, 0);
    assert.strictEqual(g.indexOf(1), 4);
    assert.strictEqual(g.indexOf(3) % 7, 6);
    assert.strictEqual(g.filter(Boolean).length, 31);
  });
  await t('guarded ignores a second call while pending', async () => {
    let calls = 0; const g = L.guarded(async () => { calls++; await new Promise(r => setTimeout(r, 20)); });
    await Promise.all([g(), g(), g()]); assert.strictEqual(calls, 1);
    await g(); assert.strictEqual(calls, 2);
  });
  await t('alphaBounds finds the door leaf edges', () => {
    const w = 10, h = 2, d = new Uint8ClampedArray(w * h * 4);
    for (const x of [3, 4, 5]) for (let y = 0; y < h; y++) d[(y * w + x) * 4 + 3] = 255;
    assert.deepStrictEqual(L.alphaBounds(d, w, h), { minX: 3, maxX: 5, w: 10 });
    assert.strictEqual(L.alphaBounds(new Uint8ClampedArray(w * h * 4), w, h), null);
  });
  console.log(`\n${n} tests passed`);
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
