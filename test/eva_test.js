'use strict';
// node test/eva_test.js: the status word follows the car's state, and every layout fits its rules
const assert = require('assert'), fs = require('fs'), path = require('path');
const eva = require('../shared/eva'), { WORDS, letters, MAP } = require('../shared/eva_words');
const alerts = require('../shared/eva_alerts');
const spec = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'apps', 'sparner_cluster_themes', 'app.json'), 'utf8'));
const defaults = {}; spec.settings.forEach((s) => { defaults[s.key] = s.default; });
// every warning's switch and limit is a setting, and its default is one of its steps
alerts.ROWS.forEach((r) => { assert.strictEqual(typeof defaults[alerts.keyOf(r)], 'boolean', r.name); if (r.limit) assert.ok(defaults[r.limit] > 0, r.limit); });
spec.settings.forEach((s) => { if (s.steps) assert.ok(s.steps.indexOf(s.default) >= 0, s.key); });
const hud = (o, set) => ({
    set: Object.assign({}, defaults, set), v: Object.assign({ oil: 95, coolant: 90, rpm: 2000, fuel: 0.5, ambient: 20, speed: 60 }, o.v), tripMs: o.trip || 0, driveMode: o.mode,
    setting(k) { return this.set[k]; }, _us: () => false, _tyre(p, k) { return (o.tyres || {})[k] || 2.4; }, voltDme: o.volt, get voltDmeAt() { return Date.now(); },
    car: { data: () => ({ stage: o.stage || 'D', speed: 60 }) }, _raw(k) { return this.v[k]; },
});
// the word 12 s into a state (every warning's wait is over; still inside its first ten seconds for the long waits)
const after = (h, ms, from) => { let a; for (let t = from || 60000; t <= (from || 60000) + ms; t += 100) a = alerts.now(h, t); return a; };
const all = {}; alerts.ROWS.forEach((r) => { all[alerts.keyOf(r)] = true; });
const CASES = [
    [{}, 'comfort'], [{ mode: 'sport' }, 'sport'], [{ mode: 'eco' }, 'eco'], [{ stage: 'P' }, 'park'], [{ stage: 'N' }, 'neutral'], [{ stage: 'R' }, 'reverse'],
    [{ v: { oil: 135 }, stage: 'P' }, 'hot', 'al_oil'], [{ v: { coolant: 120 } }, 'hot', 'al_coolant'], [{ v: { oilP: 0.4 } }, 'oilp', 'al_oilp'],
    [{ v: { rpm: 7100 } }, 'rev', 'al_rev'], [{ v: { boost: 1.9 } }, 'boost', 'al_boost'], [{ tyres: { FL: 1.6 } }, 'tyre', 'al_tyre'], [{ volt: 11.2 }, 'volt', 'al_volt'],
    [{ v: { fuel: 0.05 } }, 'fuel', 'al_fuel'], [{ v: { speed: 130 } }, 'speed', 'al_speed'], [{ v: { ambient: 1 } }, 'ice', 'al_ice'], [{ v: { intake: 80 } }, 'intake', 'al_intake'],
    [{ trip: 2 * 3600000 + 5000 }, 'rest', 'al_rest'],
    [{ v: { oilP: 0.4, rpm: 0 } }, 'comfort'], [{ v: { fuel: null, oil: null, coolant: null, ambient: null, rpm: null, speed: null } }, 'comfort'],
];
CASES.forEach(([o, want, key]) => {
    assert.strictEqual(after(hud(o, all), 9000).id, want, JSON.stringify(o));
    if (key) assert.notStrictEqual(after(hud(o, Object.assign({}, all, { [key]: false })), 9000).id, want, key + ' off still warns');
});
{   // a caution gives the word back, returns now and then, and goes when its reason goes; an alert stays
    const h = hud({ v: { fuel: 0.05 } }), seen = {};
    for (let t = 60000; t < 150000; t += 100) { const a = alerts.now(h, t); if (t > 80000) seen[a.id] = (seen[a.id] || 0) + 1; assert.ok(t < 69000 || a.max === 1); }
    assert.ok(seen.comfort > seen.fuel && seen.fuel > 50, JSON.stringify(seen));
    h.v.fuel = 0.5; assert.strictEqual(after(h, 3000, 150000).max, 0);
    const k = hud({ v: { oil: 140 } }); for (let t = 60000; t < 120000; t += 100) assert.strictEqual(alerts.now(k, t).id, 'hot');
}
{   // the cold start: counts up, warns about revs, says once it is warm, then stays quiet; off: nothing
    const h = hud({ v: { oil: 20, coolant: 20, rpm: 1200 } }); let a = after(h, 1000);
    assert.strictEqual(a.id, 'cold'); assert.strictEqual(a.text, 'WARMING UP 20/80°C'); assert.strictEqual(a.warm, 0.25);
    h.v.oil = 50; h.v.coolant = 75; a = after(h, 1000, 62000); assert.ok(Math.abs(a.warm - 0.625) < 0.01);
    h.v.rpm = 4200; assert.strictEqual(after(h, 200, 64000).id, 'coldrev'); h.v.rpm = 1500;
    h.v.oil = 81; assert.strictEqual(after(h, 200, 65000).id, 'ready'); assert.strictEqual(after(h, 200, 76000).id, 'comfort');
    h.v.oil = 72; assert.strictEqual(after(h, 200, 77000).id, 'comfort', 'cooling a little is not a cold start');
    assert.strictEqual(after(hud({ v: { oil: 20, coolant: 20 } }, { warmUp: false }), 1000).id, 'comfort');
    assert.strictEqual(after(hud({ v: { oil: 20, coolant: 20, rpm: 0 } }), 1000).id, 'comfort', 'engine off');
}
assert.ok(Object.keys(MAP).length <= 64, 'more characters than the atlas holds');
{   // the page's test shows every warning once, and only while the car stands
    const h = hud({}), seen = {}, real = Date.now; Date.now = () => 60000;
    h.car = { data: () => ({ stage: 'P', speed: 0 }) }; assert.ok(alerts.test(h)); Date.now = real;
    for (let t = 60000; t < 60000 + 40000; t += 100) seen[alerts.now(h, t).id] = 1;
    alerts.ROWS.forEach((r) => assert.ok(seen[r.id], r.id)); assert.ok(seen.park && !alerts.testing(h));
    assert.strictEqual(alerts.test(hud({})), false);
}
{   // these have no getter on the car: asking to read them ("r") makes the Store refuse the app
    const light = require('../apps/sparner_cluster_themes/app.json').signals['de.bmw.body.Light'];
    assert.deepStrictEqual([light.IndicatorSteeringColumn, light.IndicatorSteeringColumnComplete], ['s', 's']);
}
const app = path.join(__dirname, '..', 'apps', 'sparner_cluster_themes', 'hud');
const font = JSON.parse(fs.readFileSync(path.join(app, 'fonts', 'ev_word.json'), 'utf8'));
Object.keys(WORDS).forEach((id) => {
    assert.strictEqual(WORDS[id].jp.length, 4, id);
    letters(id).forEach((l, i) => { assert.ok(font.glyphs[l], id); assert.strictEqual(MAP[l], WORDS[id].jp[i]); });
});
// breathing: never a hard blink (at most a small step between two ticks), and "still" holds one brightness
const run = (motion, id) => {
    const sent = [], h = Object.assign(hud(id === 'hot' ? { v: { oil: 140 } } : {}, { wordMotion: motion }), { theme: eva.themes.magi });
    const real = Date.now; let clock = 0; Date.now = () => clock;
    const x = { w: { type: 'evword' }, ref: 1, atlas: { chars: Object.keys(MAP) }, c: { uniform: (r, n, v) => { if (n === 'u_st') sent.push(v[1]); } } };
    for (let t = 0; t < 12000; t += 50) { clock = 1000 + t; eva.update(h, x, clock, false); }
    Date.now = real;
    return sent;
};
['comfort', 'hot'].forEach((id) => {
    const s = run('soft', id);
    assert.ok(Math.min.apply(null, s) >= 0.38, 'too dark');
    s.slice(1).forEach((v, i) => assert.ok(Math.abs(v - s[i]) < 0.12, id + ' jumps'));
    assert.deepStrictEqual(run('still', id), [1]);
});
{   // the start screen: plays as soon as it is on the display, starts over when the cluster takes the screen back, then goes
    const start = (shownAt, o) => {
        o = o || {};
        const log = [], uni = [0], real = Date.now; let clock = 100000, gone = 0; Date.now = () => clock;
        const h = Object.assign(hud({ stage: 'P' }, o.set), { layerStates: new Map(), widgets: new Map([['splash', 1]]), 
            log: { warn() {}, info() {} }, _dropWidget() { gone = clock; }, _guard() {} });
        h.car = { data: () => (o.car ? o.car(clock - 100000) : { stage: 'P', speed: 0 }) };
        const c = { uniform: (r, n, v) => { if (n === 'u_t') uni.push(v[0]); else if (n === 'u_at' && v[0] < 9000) log.push([v[0], clock - 100000]); } };
        const x = { w: { type: 'evsplash' }, ref: 1, ci: 0, c, made: clock, sent: 0 };
        for (let was = false; clock < 170000 && !gone; clock += 16) {
            const on = shownAt(clock - 100000);
            if (o.mode && clock - 100000 > o.mode) h.driveMode = 'sport';
            if (on !== was) { was = on; h.layerStates.set('0:1', { state: on ? 'shown' : 'waiting', since: clock }); }
            assert.strictEqual(eva.tachUniform(h, x), null);
            if (!gone) { assert.strictEqual(eva.busy(h), true); if (log.length === 1 && on) assert.strictEqual(eva.playing(h), true); }
        }
        assert.strictEqual(eva.busy(h), false, 'the map still waits');
        Date.now = real;
        return { plays: log.map((l) => l[1]), gone: gone - 100000, uni };
    };
    const near = (a, b) => assert.ok(Math.abs(a - b) < 40, a + ' is not ' + b);
    let r = start((t) => t > 500);
    assert.strictEqual(r.plays.length, 1); near(r.plays[0], 510); near(r.gone, 4110);
    r = start((t) => t > 500 && !(t > 1700 && t < 2100));                 // interrupted: starts over
    assert.strictEqual(r.plays.length, 2); near(r.plays[1], 2110); near(r.gone, 5710);
    // the demo data's drive, before the car answers, is no reason to leave it out (0.3.0 did); the car's own is
    r = start((t) => t > 500, { car: (t) => ({ speed: t > 1000 ? 80 : 0, demo: true }) }); assert.strictEqual(r.plays.length, 1); near(r.gone, 4110);
    r = start((t) => t > 500, { car: (t) => ({ speed: t > 1000 ? 80 : 0 }) }); near(r.gone, 1010);
    r = start((t) => t > 500, { set: { byMode: true }, mode: 1200 }); near(r.plays[0], 1210);   // a theme a drive mode: the mode first
    r = start((t) => t > 500);                                            // our own steps alone play it to the end too
    assert.ok(r.uni.length > 180 && Math.max.apply(null, r.uni) > 3.3, r.uni.length + ' ' + Math.max.apply(null, r.uni));
    r = start(() => false); assert.strictEqual(r.plays.length, 1);        // no word from the display: plays anyway
    r = start((t) => t % 2000 > 300); assert.ok(r.plays.length <= 4 && r.gone < 30000, JSON.stringify(r.plays));
}
{   // every layout keeps its words clear of the driver camera and of BMW's warning lights and gear block
    const { CAMERA, BELT } = require('../shared/visible'), hits = (w, b) => w.x < b[2] && b[0] < w.x + w.w && w.y < b[3] && b[1] < w.y + w.h;
    fs.readdirSync(path.join(app, 'layouts')).forEach((f) => JSON.parse(fs.readFileSync(path.join(app, 'layouts', f), 'utf8')).widgets.forEach((w) => {
        if (w.type === 'text') [BELT, [1388, 660, 1456, 720]].forEach((b) => assert.ok(!hits(w, b), f + ' ' + w.id));
        if (w.type === 'text' && w.x + w.w > CAMERA[0] && w.x < CAMERA[2]) assert.ok(w.y + w.h / 2 - 11 >= CAMERA[3], f + ' ' + w.id + ' under the camera');
        if (w.type === 'evtach') assert.ok(w.y + 16 > CAMERA[3], f);
    }));
}
{   // the turn signals: every way a car may say them
    [[1, 1], [3, 1], [2, 2], [4, 2], [8, 3], [0, 0], ['BLINKEN_LINKS', 1], ['TURN_RIGHT', 2], ['HAZARD', 3], ['LINKS_AUS', 0], [15, null], [undefined, null]]
        .forEach((c) => assert.strictEqual(eva.side(c[0]), c[1], String(c[0])));
    const h = Object.assign(hud({}), { log: { info() {} } });
    eva.turnSignal(h, { controlIndicateDirection: 8 }); assert.ok(h.evTurn.l && h.evTurn.r);
    h.evFx = {}; assert.strictEqual(eva.saying(h).id, 'hazard');
    h.set.turnFx = false; assert.notStrictEqual(eva.saying(h).id, 'hazard');
    h.set.turnFx = true; h.v.oil = 140; assert.notStrictEqual(after(h, 5000, Date.now()).id, 'comfort');
    eva.turnSignal(h, { controlIndicateDirection: 0 }); assert.ok(!h.evTurn.l && !h.evTurn.r);
}
// a fresh install draws nothing until the driver picks a theme: another cluster app may be in use
assert.deepStrictEqual([defaults.hudLayout, defaults.byMode], ['off', false]);
console.log('eva_test: ok');
