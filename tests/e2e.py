import sys, json, os
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/work/shots'
os.makedirs(OUT, exist_ok=True)
URL = 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'index.html'))
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    mode = {'v': 'ok'}; posted = []
    wishes = [{'name':'<b>Aina</b>','message':'Tahniah! <script>alert(1)</script>','created_at':'2026-12-01T00:00:00Z'}]
    def handle(route):
        r = route.request
        if 'fonts.g' in r.url: return route.abort()
        if r.method == 'POST':
            posted.append(r.post_data)
            if mode['v'] == 'ok': return route.fulfill(status=201, body='')
            if mode['v'] == '500': return route.fulfill(status=500, body='')
            return route.abort()
        if mode['v'] == '500': return route.fulfill(status=500, body='')
        return route.fulfill(status=200, content_type='application/json', body=json.dumps(wishes))
    pg.route('**/*', lambda route: handle(route) if ('supabase.co' in route.request.url or 'fonts.g' in route.request.url) else route.continue_())
    pg.goto(URL + '?to=Ahmad%20Ali'); pg.wait_for_timeout(400)
    print('guest pill:', pg.inner_text('#guest'), '| nav visible at top:', pg.evaluate("document.querySelector('#nav').classList.contains('on')"))
    pg.screenshot(path=f'{OUT}/0-cover.png')
    H = pg.evaluate("document.querySelector('#stage').offsetHeight - innerHeight")
    for name, f in [('1-doors',.2),('2-bismillah',.66),('3-couple',1.0)]:
        pg.evaluate(f"window.scrollTo(0,{H}*{f})"); pg.wait_for_timeout(250); pg.screenshot(path=f'{OUT}/{name}.png')
    print('nav visible after scroll:', pg.evaluate("document.querySelector('#nav').classList.contains('on')"))
    print('horizontal overflow:', pg.evaluate('document.documentElement.scrollWidth > window.innerWidth'))
    for t in ['tarikh','lokasi','rsvp','hadiah','ucapan']:
        pg.click(f'#nav a[data-id={t}]'); pg.wait_for_timeout(900)
        act = pg.evaluate("document.querySelector('#nav a.on') && document.querySelector('#nav a.on').dataset.id")
        print('nav', t, '-> active', act)
        pg.screenshot(path=f'{OUT}/4-{t}.png')
    pg.click('#nav a[data-id=rsvp]'); pg.wait_for_timeout(900)
    pg.fill('#r-name','Aisyah'); pg.fill('#r-phone','abc'); pg.check('input[value=hadir]', force=True)
    print('pax row shown for hadir:', pg.evaluate("document.querySelector('#pax-row').classList.contains('on')"))
    pg.click('#pax-p'); pg.click('#pax-p'); pg.click('#r-send')
    print('bad phone:', pg.inner_text('#r-msg'), '| posted', len(posted))
    pg.fill('#r-phone','012-345 6789'); mode['v']='500'; pg.click('#r-send'); pg.wait_for_timeout(300); print('500:', pg.inner_text('#r-msg'))
    mode['v']='abort'; pg.click('#r-send'); pg.wait_for_timeout(300); print('offline:', pg.inner_text('#r-msg'))
    mode['v']='ok'; before=len(posted); pg.dblclick('#r-send'); pg.wait_for_timeout(400)
    print('ok:', pg.inner_text('#r-msg'), '| posts from double click:', len(posted)-before, '|', posted[-1])
    pg.click('#nav a[data-id=ucapan]'); pg.wait_for_timeout(900)
    print('script elements in wishes:', pg.evaluate("document.querySelectorAll('#wish-list script, #wish-list b b').length"), '| count:', pg.inner_text('#w-count'))
    pg.fill('#w-name','Hana'); pg.fill('#w-msg','Selamat pengantin baru 🎉'); pg.click('#w-send'); pg.wait_for_timeout(400)
    print('wish:', pg.inner_text('#w-msg-status'))
    pg.screenshot(path=f'{OUT}/5-ucapan-done.png')
    print('music button visible:', pg.is_visible('#mus'))
    print('page errors:', errors)
    # no ?to= default
    pg.goto(URL); pg.wait_for_timeout(300); print('default guest:', pg.inner_text('#guest'))
    # image slot fallback and use
    open(os.path.join(os.path.dirname(URL[7:]), 'art', 'house.jpg'), 'wb').write(open('/home/claude/work/qr.jpg','rb').read())
    pg.goto(URL); pg.wait_for_timeout(500)
    print('house slot used:', pg.evaluate("getComputedStyle(document.querySelector('#art-house')).display"), '| svg hidden:', pg.evaluate("getComputedStyle(document.querySelector('#svg-house')).display"))
    os.remove(os.path.join(os.path.dirname(URL[7:]), 'art', 'house.jpg'))
    b.close()
