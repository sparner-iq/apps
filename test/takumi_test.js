'use strict';
// node test/takumi_test.js: Takumi's dial goes where the drive mode sends it, and its stage changes only under cover
const assert = require('assert'), fs = require('fs'), path = require('path');
const tk = require('../shared/takumi'), { hoodY, CAMERA, BELT } = require('../shared/visible');
const app = path.join(__dirname, '..', 'apps', 'sparner_cluster_themes');
const spec = JSON.parse(fs.readFileSync(path.join(app, 'app.json'), 'utf8')), layout = JSON.parse(fs.readFileSync(path.join(app, 'hud', 'layouts', 'takumi.json'), 'utf8'));
const defaults = {}; spec.settings.forEach((s) => { defaults[s.key] = s.default; });
const make = (o) => {
    const base = Object.assign({}, layout.widgets.find((w) => w.id === 'base')), h = {
        set: Object.assign({}, defaults, o && o.set), v: Object.assign({ rpm: 2000, speed: 60, torquePct: 20, gLong: 0, gLat: 0, oil: 95, coolant: 90, fuel: 0.6, range: 400 }, o && o.v),
        driveMode: 'comfort', bcView: 0, hosted: 0, widgets: new Map(), setting(k) { return this.set[k]; }, _raw(k) { return this.v[k]; }, _tankLitres: () => 65, _us: () => false, _tyre: () => 2.4,
        car: { data() { return { speed: h.v.speed, stage: 'D' }; } }, _hole: (w) => w.hole, _wazeWant() { h.hosted++; },
    };
    h.widgets.set('base', { w: base, ref: 1, c: { uniform() {} } });
    return h;
};
let clock = 1e6;
const run = (h, ms, each) => { let S; for (const end = clock + ms; clock < end; clock += 16) { S = tk.motion(h, clock); if (each) each(S); } return S; };
const at = (S, view, sport, eco) => { assert.strictEqual(S.shown, view); assert.strictEqual(S.x, tk.PLACE[view]); assert.strictEqual(S.sport, sport); assert.strictEqual(S.ecoK, eco); assert.strictEqual(S.open, view === 'none' ? 0 : 1); };
{   // Comfort in the middle and black; Sport right and white; back; Eco left. Smooth, and the stage changes only when covered
    const h = make(); at(run(h, 500), 'none', 0, 0);
    let last = null;
    const smooth = (S) => { if (last) { assert.ok(Math.abs(S.x - last.x) < 45, 'the dial jumps'); if (S.shown !== last.shown) assert.strictEqual(S.open, 0); } last = { x: S.x, shown: S.shown }; };
    h.driveMode = 'sport'; at(run(h, 2500, smooth), 'sport', 1, 0);
    h.driveMode = 'comfort'; at(run(h, 2500, smooth), 'none', 0, 0);
    h.driveMode = 'eco'; at(run(h, 2500, smooth), 'eco', 0, 1);
    h.driveMode = 'sport'; at(run(h, 2500, smooth), 'sport', 1, 0);
    h.driveMode = 'comfort'; run(h, 300, smooth); h.driveMode = 'sport'; at(run(h, 2500, smooth), 'sport', 1, 0);      // changed its mind on the way
    h.driveMode = null; at(run(h, 2500, smooth), 'none', 0, 0);                                                         // not said: as Comfort
}
{   // the map: by itself in Comfort, on the right, so Sport still moves the dial; the button turns it over until the mode changes
    const h = make({ set: { mapUp: true } }), hole = () => h.widgets.get('base').w.hole[0];
    at(run(h, 2000), 'mapr', 0, 0); assert.strictEqual(hole(), 790);
    h.bcView = 1; at(run(h, 2000), 'none', 0, 0); h.bcView = 0;
    h.driveMode = 'sport'; at(run(h, 2500), 'sport', 1, 0);
    h.bcView = 1; at(run(h, 2500), 'mapl', 1, 0); assert.strictEqual(hole(), 390); assert.ok(h.hosted > 0);
    h.driveMode = 'eco'; at(run(h, 2500), 'eco', 0, 1); assert.strictEqual(h.bcView, 0);
    h.set.tkMap = 'calm'; at(run(h, 2500), 'mapr', 0, 1); assert.strictEqual(hole(), 790);
    h.driveMode = 'sport'; at(run(h, 2500), 'sport', 1, 0); h.set.tkMap = 'all'; at(run(h, 2500), 'mapl', 1, 0);
    h.set.mapUp = false; at(run(h, 2500), 'sport', 1, 0);                                                                // the phone's map gone
}
{   // Eco: coasting and a light foot raise the score, a heavy one and hard braking lower it; standing leaves it
    const go = (v, word) => { const h = make({ v }), S = run(h, 100), was = S.eco; run(h, 8000); assert.strictEqual(h.tk.word, word); return h.tk.eco - was; };
    assert.ok(go({ torquePct: 0, rpm: 1200 }, 'COASTING') > 0.1); assert.ok(go({ torquePct: 20, rpm: 1500 }, 'GENTLE') > 0.1);
    assert.ok(go({ torquePct: 90, rpm: 4500 }, 'EASE OFF') < -0.1); assert.ok(go({ torquePct: 0, gLong: -0.5, rpm: 1500 }, 'BRAKE EARLIER') < 0); assert.strictEqual(go({ speed: 0, torquePct: 5 }, 'STANDING'), 0);
    const h = make(); run(h, 100); assert.ok(Math.abs(tk.use(h) - 9.75) < 0.01); h.v.range = 0; assert.strictEqual(tk.use(h), null); assert.strictEqual(tk.token(h, 'tkUse'), '--');
    const none = make({ v: { torquePct: null, gLong: null, rpm: null, oil: null, coolant: null, fuel: null } }); run(none, 1000); assert.ok(isFinite(none.tk.eco) && isFinite(none.tk.flow));
}
[6, 7, 8, 9].forEach((m) => [4000, 5000, 7000, 8500].forEach((red) => {       // Sport's red starts at the top on every scale
    const h = make({ set: { revMax: String(m), redline: red } }), A = tk.scale(h, 1);
    assert.ok(Math.abs(A[0] + Math.min(red / 1000 / m, 0.97) * A[1] - 18) < 0.01); assert.deepStrictEqual(tk.scale(h, 0), [-135, 270]);
}));
{   // the texts stay clear of the hood, the camera, BMW's lights and gear letter, the dial, and each other
    const T = layout.widgets.filter((w) => w.type === 'text'), hits = (w, b) => w.x < b[2] && b[0] < w.x + w.w && w.y < b[3] && b[1] < w.y + w.h, box = (w) => [w.x, w.y, w.x + w.w, w.y + w.h];
    T.forEach((w, i) => {
        [BELT, [1388, 660, 1456, 720], CAMERA].forEach((b) => assert.ok(!hits(w, b), w.id));
        assert.ok(w.y > hoodY(w.x) && w.y > hoodY(w.x + w.w), w.id + ' under the hood');
        (w.showWhen ? [tk.PLACE[w.showWhen.slice(3)]] : [630, 960, 1290]).forEach((cx) => {
            const dx = Math.max(w.x - cx, 0, cx - w.x - w.w), dy = Math.max(w.y - 408, 0, 408 - w.y - w.h);
            assert.ok(w.y > 660 || Math.sqrt(dx * dx + dy * dy) > 251, w.id + ' under the dial at ' + cx);
        });
        T.slice(i + 1).forEach((o) => { if (!w.showWhen || !o.showWhen || w.showWhen === o.showWhen) assert.ok(!hits(w, box(o)) || (w.x + w.w - o.x) * (o.x + o.w - w.x) < 0 || /_l$|_u$/.test(w.id + ' ' + o.id) || w.id.split('_')[0] === o.id.split('_')[0], w.id + ' over ' + o.id); });
    });
}
['hudLayout', 'inComfort', 'inSport', 'inEco'].forEach((k) => assert.ok(spec.settings.find((s) => s.key === k).options.some((o) => o[0] === 'takumi'), k));
console.log('takumi_test: ok');
