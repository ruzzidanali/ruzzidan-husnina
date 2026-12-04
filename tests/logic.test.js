const assert = require("assert");
const fs = require("fs");
const path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const m = html.match(/\/\/ <logic>([\s\S]*?)\/\/ <\/logic>/);
assert(m, "logic block not found in index.html");
const L = new Function(
  m[1] +
    "; return {WEDDING_AT, countdownParts, normalizePhone, validateRsvp, validateWish, postRow, getWishes, renderWishes, guarded, alphaBounds, sceneState, stageProgress, tabForScroll, guestName, monthGrid};",
)();
let n = 0;
const t = async (name, fn) => {
  await fn();
  n++;
  console.log("ok -", name);
};

(async () => {
  const T = L.WEDDING_AT;
  await t("countdown 10 days out", () => {
    const r = L.countdownParts(new Date(T - 10 * 864e5), T);
    assert.strictEqual(r.days, 10);
    assert.strictEqual(r.passed, false);
  });
  await t("countdown at target", () => {
    const r = L.countdownParts(T, T);
    assert.deepStrictEqual(r, {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      passed: true,
    });
  });
  await t("countdown after target has no negatives", () => {
    const r = L.countdownParts(new Date(+T + 864e5), T);
    assert.strictEqual(r.passed, true);
    assert(r.days >= 0 && r.hours >= 0 && r.minutes >= 0 && r.seconds >= 0);
  });
  await t("wedding time is 11:00 MYT", () =>
    assert.strictEqual(T.toISOString(), "2027-07-03T03:00:00.000Z"),
  );

  await t("phone formats", () => {
    assert.strictEqual(L.normalizePhone("012-345 6789"), "0123456789");
    assert.strictEqual(L.normalizePhone("+60123456789"), "+60123456789");
    assert.strictEqual(L.normalizePhone("(012) 3456789"), "0123456789");
    assert.strictEqual(L.normalizePhone("abc"), null);
    assert.strictEqual(L.normalizePhone("12"), null);
  });
  await t("rsvp validation", () => {
    assert.strictEqual(
      L.validateRsvp({ name: "", phone: "0123456789", attendance: "hadir" }).ok,
      false,
    );
    assert.strictEqual(
      L.validateRsvp({ name: "Ali", phone: "0123456789", attendance: "" }).ok,
      false,
    );
    const r = L.validateRsvp({
      name: " Ali ",
      phone: "012-3456789",
      attendance: "hadir",
    });
    assert.deepStrictEqual(r, {
      ok: true,
      value: { name: "Ali", phone: "0123456789", attendance: "hadir", pax: 1 },
    });
  });
  await t("pax rules", () => {
    const v = (x) =>
      L.validateRsvp(
        Object.assign(
          { name: "Ali", phone: "0123456789", attendance: "hadir" },
          x,
        ),
      );
    assert.strictEqual(v({ pax: 3 }).value.pax, 3);
    assert.strictEqual(v({ pax: 0 }).ok, false);
    assert.strictEqual(v({ pax: 11 }).ok, false);
    assert.strictEqual(v({ pax: "x" }).ok, false);
    assert.strictEqual(v({ attendance: "tidak_hadir", pax: 5 }).value.pax, 1);
  });
  await t("wish validation", () => {
    assert.strictEqual(
      L.validateWish({ name: "Ali", message: "x".repeat(501) }).ok,
      false,
    );
    assert.strictEqual(
      L.validateWish({ name: "Ali", message: "Tahniah 🎉" }).ok,
      true,
    );
    assert.strictEqual(L.validateWish({ name: "  ", message: "hi" }).ok, false);
  });
  await t("postRow failure paths and request shape", async () => {
    assert.deepStrictEqual(
      await L.postRow("rsvps", { a: 1 }, async () => ({ ok: false })),
      { ok: false },
    );
    assert.deepStrictEqual(
      await L.postRow("rsvps", { a: 1 }, async () => {
        throw new Error("offline");
      }),
      { ok: false },
    );
    let seen;
    const r = await L.postRow("wishes", { a: 1 }, async (u, o) => {
      seen = { u, o };
      return { ok: true };
    });
    assert.strictEqual(r.ok, true);
    assert.strictEqual(
      seen.u,
      "https://cgzgjpptvwliyuqfigzd.supabase.co/rest/v1/wishes",
    );
    assert(
      seen.o.headers.apikey &&
        seen.o.headers.apikey.startsWith("sb_publishable_"),
    );
    assert.strictEqual(seen.o.method, "POST");
  });
  await t("getWishes throws on non-2xx", async () => {
    await assert.rejects(() =>
      L.getWishes(async () => ({ ok: false, status: 500 })),
    );
    const rows = await L.getWishes(async () => ({
      ok: true,
      json: async () => [{ name: "A", message: "B", created_at: "x" }],
    }));
    assert.strictEqual(rows.length, 1);
  });
  await t("renderWishes never makes markup", () => {
    const made = [];
    const el = () => ({
      children: [],
      textContent: "",
      className: "",
      innerHTML: null,
      append(...c) {
        this.children.push(...c);
      },
      replaceChildren(...c) {
        this.children = c;
      },
    });
    const doc = {
      createElement: (tag) => {
        const e = el();
        e.tag = tag;
        made.push(e);
        return e;
      },
    };
    const list = el();
    L.renderWishes(
      list,
      [
        {
          name: "<b>x</b>",
          message: "<script>alert(1)</script>",
          created_at: "2027-01-01T00:00:00Z",
        },
      ],
      doc,
    );
    assert(made.every((e) => e.tag !== "script" && e.innerHTML === null));
    assert(made.some((e) => e.textContent === "<script>alert(1)</script>"));
  });
  await t("sceneState: doors start open, camera starts zoomed in", () => {
    const a = L.sceneState(0);
    assert.strictEqual(a.open, 1);
    assert.strictEqual(a.ui, 1);
    assert.strictEqual(a.ss, 1.9);
    assert.strictEqual(a.op, 1);
    assert.deepStrictEqual(
      [a.tb, a.ta, a.tt, a.cpl, a.mA, a.mB, a.fgr],
      [0, 0, 0, 0, 0, 0, 0],
    );
  });
  await t("sceneState: doors close then camera zooms out", () => {
    assert.strictEqual(L.sceneState(0.15).open, 0);
    assert(L.sceneState(0.3).ss < 1.2 && L.sceneState(0.3).op < 0.01);
  });
  await t(
    "sceneState: each story beat has a moment where it is fully shown",
    () => {
      assert.strictEqual(L.sceneState(0.44).tb, 1);
      assert.strictEqual(L.sceneState(0.66).ta, 1);
      assert.strictEqual(L.sceneState(0.86).cpl, 1);
      assert.strictEqual(L.sceneState(1).tt, 1);
      assert.strictEqual(L.sceneState(1).ss, 1);
    },
  );
  await t(
    "sceneState: pans right, back to centre, left, back to centre",
    () => {
      assert.strictEqual(L.sceneState(0.44).sx, -5);
      assert.strictEqual(L.sceneState(0.53).sx, 0);
      assert.strictEqual(L.sceneState(0.64).sx, 5);
      assert.strictEqual(L.sceneState(0.74).sx, 0);
    },
  );
  await t(
    "sceneState: every value is finite and within safe limits for any progress",
    () => {
      for (let p = -0.5; p <= 1.5; p += 0.01) {
        const q = L.sceneState(p);
        for (const [k, v] of Object.entries(q))
          assert(Number.isFinite(v), k + " @" + p);
        assert(
          q.ss >= 1 &&
            q.ss <= 1.9 &&
            Math.abs(q.sx) <= 5 &&
            q.blur >= 0 &&
            q.blur <= 7,
        );
        for (const k of [
          "ui",
          "open",
          "op",
          "mA",
          "mB",
          "tb",
          "ta",
          "tt",
          "fgr",
          "fgl",
          "cpl",
        ])
          assert(q[k] >= 0 && q[k] <= 1, k + " @" + p);
      }
    },
  );
  await t("stageProgress clamps", () => {
    assert.strictEqual(L.stageProgress(0, 0, 3000, 800), 0);
    assert.strictEqual(L.stageProgress(1100, 0, 3000, 800), 0.5);
    assert.strictEqual(L.stageProgress(9999, 0, 3000, 800), 1);
    assert.strictEqual(L.stageProgress(5, 0, 800, 800), 0);
  });
  await t("tabForScroll picks the current section", () => {
    const secs = [
      { id: "tarikh", top: 3000 },
      { id: "lokasi", top: 4000 },
      { id: "rsvp", top: 5000 },
    ];
    assert.strictEqual(L.tabForScroll(100, secs, 800), null);
    assert.strictEqual(L.tabForScroll(2700, secs, 800), "tarikh");
    assert.strictEqual(L.tabForScroll(3800, secs, 800), "lokasi");
    assert.strictEqual(L.tabForScroll(9000, secs, 800), "rsvp");
  });
  await t("guestName from link", () => {
    assert.strictEqual(L.guestName(""), "Tetamu Istimewa");
    assert.strictEqual(L.guestName("?to=Ahmad%20Ali"), "Ahmad Ali");
    assert.strictEqual(L.guestName("?to=%20%20"), "Tetamu Istimewa");
    assert.strictEqual(L.guestName("?to=" + "x".repeat(100)).length, 40);
    assert.strictEqual(L.guestName("?to=<b>x</b>"), "<b>x</b>");
  });
  await t("monthGrid July 2027 starts on Thursday", () => {
    const g = L.monthGrid(2027, 6);
    assert.strictEqual(g.length % 7, 0);
    assert.strictEqual(g.indexOf(1), 4);
    assert.strictEqual(g.indexOf(3) % 7, 6);
    assert.strictEqual(g.filter(Boolean).length, 31);
  });
  await t("guarded ignores a second call while pending", async () => {
    let calls = 0;
    const g = L.guarded(async () => {
      calls++;
      await new Promise((r) => setTimeout(r, 20));
    });
    await Promise.all([g(), g(), g()]);
    assert.strictEqual(calls, 1);
    await g();
    assert.strictEqual(calls, 2);
  });
  await t("alphaBounds finds the door leaf edges", () => {
    const w = 10,
      h = 2,
      d = new Uint8ClampedArray(w * h * 4);
    for (const x of [3, 4, 5])
      for (let y = 0; y < h; y++) d[(y * w + x) * 4 + 3] = 255;
    assert.deepStrictEqual(L.alphaBounds(d, w, h), { minX: 3, maxX: 5, w: 10 });
    assert.strictEqual(
      L.alphaBounds(new Uint8ClampedArray(w * h * 4), w, h),
      null,
    );
  });
  console.log(`\n${n} tests passed`);
})().catch((e) => {
  console.error("FAIL:", e.message);
  process.exit(1);
});
