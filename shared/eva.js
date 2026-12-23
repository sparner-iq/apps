'use strict';
/**
 * The Evangelion-inspired themes (Sparner Cluster Themes): their colours, the status word and the three effect widgets.
 * hud.js calls in here from _create, _update, _tachUniform and _token; everything about the theme's look is in this
 * file (the warnings: eva_alerts.js), eva_shaders.js and tools/gen_eva.py.
 *
 *   evbase  the backdrop: hex grid, the two panels, the fuel bar, three gauge bars ("left", "right", "fuel", "rows"), and the
 *           map's window ("hole", an octagon in that square: see-through while a map shows, hud.js _hole)
 *   evtach  the octagon rev counter: "tach" [cx, cy, apothem]; its scale ends at the "revMax" setting (thousands)
 *   evsplash the Sparner logo when the cluster starts ("pic": hud/pics, tools/make_splash.py), then dropped
 *   evword  the four-character status word: "font" (tools/bake_fonts.py bakes WORDS' characters under ASCII letters)
 */
const { ERAS, WORDS, letters } = require('./eva_words');
const alerts = require('./eva_alerts');

const TYPES = { evsplash: ['pic'], evbase: ['left', 'right', 'fuel', 'rows', 'hole'], evtach: ['tach'], evword: ['font'] };
const FADE_MS = 900;            // one word fading into the next
// the word's slow breathing: [seconds a breath, how far it dims] for normal, caution, alert and good news. Never a hard blink.
const BREATH = [[6, 0.15], [5, 0.22], [3.6, 0.35], [4, 0.12]];
const ALERT_IN_MS = 3000;       // a new alert: two deeper, still soft, pulses, then its slow breathing
const BOOT_MS = 2200;           // the start: the rev band runs up and back, a wave goes out through the hex grid
const SPLASH_MS = 3400, SPLASH_OUT = 0.76;   // the Sparner start screen; from SPLASH_OUT on it opens up over the cluster
const SPLASH_LEAD_MS = 500;                   // for its picture to arrive after the layer
const SPLASH_WAIT_MS = 4000;                  // its layer not reported as drawn by then: it plays anyway
const WAVE_MS = 1300, RIPPLE_MS = 650;

const isNum = (v) => typeof v === 'number' && isFinite(v);
const q = (v, n) => Math.round(Math.min(1, Math.max(0, v)) * n) / n;
const lin = (c) => [c[0] / 255, c[1] / 255, c[2] / 255];
const lively = (hud) => hud.setting('fx') !== 'calm';

/** The right panel's pages of three readings; the BC button on the left stalk goes through them. abs: the bar shows the size. */
const PAGES = [
    [{ s: 'oil', jp: '油温', en: 'OIL', u: 'u:temp', min: 40, max: 150 }, { s: 'coolant', jp: '水温', en: 'WATER', u: 'u:temp', min: 40, max: 130 },
        { s: 'boost', jp: '増圧', en: 'BOOST', u: 'u:boost', min: 0, max: 2 }],
    [{ s: 'intake', jp: '吸気', en: 'INTAKE', u: 'u:temp', min: 0, max: 100 }, { s: 'oilP', jp: '油圧', en: 'OIL PRESS', u: 'u:boost', min: 0, max: 7 },
        { s: 'volt', jp: '電圧', en: 'BATTERY', u: 'V', min: 11, max: 15 }],
    [{ s: 'gLat', jp: '旋回', en: 'CORNER', u: 'G', min: 0, max: 1.2, abs: true }, { s: 'gLong', jp: '加減', en: 'ACCEL', u: 'G', min: 0, max: 1.2, abs: true },
        { s: 'run', jp: '計時', en: 'run', u: 'S', min: 0, max: 100 }],
];
const WARNS = { oil: 'hot', coolant: 'hot', boost: 'boost', intake: 'intake', oilP: 'oilp', volt: 'volt' };
function pageNo(hud) { return ((Number(hud.setting('panelPage')) || 0) + (hud.bcView || 0)) % PAGES.length; }
function reading(hud, s) { return s === 'volt' ? alerts.volt(hud) : s === 'run' ? hud._raw('speed') : hud._raw(s); }

/** What the word says now (eva_alerts.js), with the start's word before it. */
function saying(hud) {
    const t = Date.now();
    if (boot(hud, t) >= 0) return { id: 'boot', text: WORDS.boot.en, level: 0, max: 0, warm: -1, ids: [] };
    return alerts.now(hud, t);
}
/** The start animation, once per run of the app and only at a standstill: 0..1, or -1. */
function boot(hud, t) {
    const S = hud.evFx;
    if (!S || !S.boot) return -1;
    const k = (t - S.boot) / BOOT_MS;
    if (k < 0) return -1;                    // after the start screen
    if (k >= 1 || hud.car.data().speed > 3) { S.boot = 0; return -1; }
    return k;
}

/** The effects' clock: starts a wave (a new alert, the drive mode, the engine warm) and a ripple (a gear change). */
function effects(hud, t) {
    const S = hud.evFx, d = hud.car.data(), a = alerts.now(hud, t);
    if (S.at === t) return S;
    S.at = t;
    const wave = (role) => { S.wave = t; S.role = role; };
    const loud = a.max === 2 ? a.id : a.id === 'ready' ? 'ready' : '';
    if (loud !== S.loud) { if (loud) wave(loud === 'ready' ? 3 : 2); S.loud = loud; }
    if (hud.driveMode !== S.mode) { if (S.mode) wave(0); S.mode = hud.driveMode; }
    const g = isNum(d.gear) && d.gear > 0 && !d.gearGuessed ? d.gear : 0;
    if (g && S.gear && g !== S.gear) S.ripple = t;
    if (g) S.gear = g;
    return S;
}
const phase = (t, at, ms) => (at && t - at < ms && t >= at ? Math.round((t - at) / ms * 100) / 100 : -1);

function revMax(hud) { return Number(hud.setting('revMax')) || 8; }

/** The state of the start and the effects, made with the first layout after the app starts or the car wakes up (restart). */
function starting(hud) {
    if (hud.evFx) return hud.evFx;
    const t = Date.now(), live = lively(hud), sp = hud.setting('splash') === true && !(hud.car.data().speed > 3);
    hud.evFx = { boot: live && !sp ? t : 0, wave: live && !sp ? t : 0, role: 0, loud: '', mode: null, gear: 0, ripple: 0, splash: sp, made: t, from: 0 };
    return hud.evFx;
}
/** The next layout starts afresh, start screen included (the car switched off, or the setting turned on). */
function restart(hud) { hud.evFx = null; }
/** Whether the layout gets its start screen (hud.js setting "splashDue"). */
function splashDue(hud) { return starting(hud).splash === true; }

/** The start screen, on every frame: 0..1, once its layer is drawn; past the end, or when the car moves off, it goes for good. */
function splashTick(hud, x, now) {
    const S = starting(hud);
    if (!S.from) {
        const st = hud.layerStates.get(x.ci + ':' + x.ref);
        if (!(st && st.state === 'shown') && now - S.made < SPLASH_WAIT_MS && !(hud.car.data().speed > 3)) return 0;
        S.from = now + SPLASH_LEAD_MS;
        if (lively(hud)) { S.boot = S.from + SPLASH_MS * SPLASH_OUT; S.wave = 0; }
    }
    const k = (now - S.from) / SPLASH_MS;
    if (k < 1 && !(hud.car.data().speed > 3)) return Math.max(0, Math.round(k * 1000) / 1000);
    S.splash = false;
    hud._dropWidget(x);
    return 1;
}

function create(hud, x) {
    const w = x.w, c = x.c, ref = x.ref, t = hud.theme;
    starting(hud);
    c.uniform(ref, 'u_size', [w.w, w.h]);
    if (w.type === 'evbase') {
        c.uniform(ref, 'u_left', w.left);
        c.uniform(ref, 'u_right', w.right);
        c.uniform(ref, 'u_rows', w.rows);
        c.uniform(ref, 'u_acc', lin(t.accent));
        c.uniform(ref, 'u_sub', lin(t.sub));
        c.uniform(ref, 'u_hot', lin(t.hot));
        c.uniform(ref, 'u_fuel', w.fuel.concat([0]));
        c.uniform(ref, 'u_barV', [0, 0, 0, 0]);
        c.uniform(ref, 'u_barW', [0, 0, 0, 0]);
        c.uniform(ref, 'u_mid', lin(t.mid));
        c.uniform(ref, 'u_hole', hud._hole(w));
        c.uniform(ref, 'u_fx', [-1, 0, 0, 0]);
        c.uniform(ref, 'u_st', [-1, 0]);
        x.lastFx = null; x.lastHole = null;
    } else if (w.type === 'evtach') {
        const max = revMax(hud), red = hud.setting('redline') / 1000 / max;
        c.uniform(ref, 'u_cfg', [max, Math.min(red, 0.97), Math.max(0, red - 1 / max), 0]);
        c.uniform(ref, 'u_acc', lin(t.accent));
        c.uniform(ref, 'u_mid', lin(t.mid));
        c.uniform(ref, 'u_hot', lin(t.hot));
        c.uniform(ref, 'u_shift', [0, 0]);
        c.uniform(ref, 'u_load', [0]);
        c.uniform(ref, 'u_fx', [-1, 0, 0, 0]);
        x.lastTach = null; x.lastShift = null;
    } else if (w.type === 'evsplash') {
        const a = hud._maskAsset(w.pic, x.ci), S = starting(hud);
        if (!S.from) S.made = Date.now();
        x.mask = a;
        if (a) c.bind(ref, 'u_pic', a.ref);
        c.uniform(ref, 'u_box', w.box);
        c.uniform(ref, 'u_acc', lin(t.accent));
        c.uniform(ref, 'u_t', [0, 0, 0, 0]);
        x.lastTach = null;
    } else if (w.type === 'evword') {
        const a = hud._atlasSpaced(w.font, x.ci);
        x.atlas = a;
        c.bind(ref, 'u_font', a.ref);
        c.uniform(ref, 'u_atlas', [a.cols, a.rows, a.cellW, a.cellH]);
    }
}

function update(hud, x, now, force) {
    const w = x.w, c = x.c, ref = x.ref, t = hud.theme;
    if (w.type === 'evbase') {
        const P = PAGES[pageNo(hud)], a = saying(hud), S = effects(hud, now), live = lively(hud);
        needs(hud, P);
        const v = P.map((b) => { let r = reading(hud, b.s); if (b.abs && isNum(r)) r = Math.abs(r); return isNum(r) ? q((r - b.min) / (b.max - b.min), 200) : 0; });
        const warn = P.map((b) => (WARNS[b.s] && a.ids.indexOf(WARNS[b.s]) >= 0 && (WARNS[b.s] !== 'hot' || hud._overLimit(b.s)) ? 1 : 0));
        const f = hud._raw('fuel'), fuel = isNum(f) ? q(f, 200) : 0;
        const hole = hud._hole(w), hk = hole.join('|');
        if (force || hk !== x.lastHole) { x.lastHole = hk; c.uniform(ref, 'u_hole', hole); }
        // the wave, its colour, the grid's drift (0..1 in 8 s) and how strongly it glows
        const load = hud._raw('torquePct'), glow = live ? 0.35 + 0.65 * (isNum(load) ? q(load / 100, 10) : 0) : 0;
        const fx = [live ? phase(now, S.wave, WAVE_MS) : -1, S.role, live ? Math.round(now % 8000 / 80) / 100 : 0, glow], fk = fx.join('|');
        if (force || fk !== x.lastFx) { x.lastFx = fk; c.uniform(ref, 'u_fx', fx); }
        const key = v.concat(warn, [fuel, a.max, a.warm, pageNo(hud), a.ids.indexOf('fuel')]).join('|');
        if (!force && key === x.last) return;
        x.last = key;
        c.uniform(ref, 'u_barV', v.concat([a.max]));
        c.uniform(ref, 'u_barW', warn.concat([a.ids.indexOf('fuel') >= 0 ? 1 : 0]));
        c.uniform(ref, 'u_fuel', w.fuel.concat([fuel]));
        c.uniform(ref, 'u_st', [a.warm < 0 ? -1 : q(a.warm, 100), pageNo(hud)]);
    } else if (w.type === 'evtach') {
        const l = hud._raw('torquePct'), load = isNum(l) ? q(l / 100, 40) : 0, S = effects(hud, now), live = lively(hud);
        const f = hud._raw('rpm'), pk = live ? hud._revPeak(now, isNum(f) ? q(f / 1000 / revMax(hud), 2000) : 0) : [0, 0];
        const fx = [live ? phase(now, S.ripple, RIPPLE_MS) : -1, hud.setting('ringMap') ? 1 : 0, pk[0], pk[1] * (live ? 1 : 0)], fk = fx.join('|');
        if (force || fk !== x.lastFx) { x.lastFx = fk; c.uniform(ref, 'u_fx', fx); }
        if (!force && load === x.last) return;
        x.last = load;
        c.uniform(ref, 'u_load', [load]);
    } else if (w.type === 'evword') {
        const S = hud.evWord || (hud.evWord = { id: null, prev: null, at: 0 }), A = saying(hud), id = A.id;
        if (id !== S.id) { S.prev = S.id; S.id = id; S.at = now; }
        const still = hud.setting('wordMotion') === 'still', word = WORDS[S.id], since = now - S.at;
        const k = S.prev ? q(since / FADE_MS, 30) : 1;
        let b = 1;
        if (!still) {
            const B = BREATH[word.level];
            if (word.level === 2 && since < ALERT_IN_MS) b = 1 - 0.6 * (0.5 - 0.5 * Math.cos(since / ALERT_IN_MS * 4 * Math.PI));
            else b = 1 - B[1] * (0.5 - 0.5 * Math.cos((since - (word.level === 2 ? ALERT_IN_MS : 0)) / 1000 / B[0] * 2 * Math.PI));
        }
        b = q(b, 60);
        const key = [S.id, k, b].join('|');
        if (!force && key === x.last) return;
        const idx = (wid) => (wid ? letters(wid).map((ch) => x.atlas.chars.indexOf(ch)) : [-1, -1, -1, -1]);
        if (force || S.id !== x.lastId) {
            x.lastId = S.id;
            const role = (wid) => lin([t.accent, t.mid, t.hot, t.good][wid ? WORDS[wid].level : 0]);
            c.uniform(ref, 'u_new', idx(S.id));
            c.uniform(ref, 'u_old', idx(S.prev));
            c.uniform(ref, 'u_colN', role(S.id));
            c.uniform(ref, 'u_colO', role(S.prev));
        }
        x.last = key;
        c.uniform(ref, 'u_st', [k, b]);
    }
}

/** Which readings the engine unit is asked for: only what this page or a warning that is on uses. */
function needs(hud, P) {
    const shows = (k) => P.some((b) => b.s === k), on = (k, lim) => hud.setting('al_' + k) === true && hud.setting(lim) > 0;
    hud.needsIntake = shows('intake') || on('intake', 'warnIntake');
    hud.needsOilP = shows('oilP') || on('oilp', 'warnOilP');
    hud.needsBoost = shows('boost') || on('boost', 'warnBoost');
    hud.needsVolt = true;                     // on the cluster all the time (under the right panel)
}

/** The rev counter's per-frame uniform, as _tachUniform's others: [name, vec4 with the revs last]. */
function tachUniform(hud, x) {
    if (x.w.type === 'evsplash') return ['u_t', [0, 0, 0, splashTick(hud, x, Date.now())]];
    const w = x.w, rpm = hud._raw('rpm'), b = boot(hud, Date.now());
    let v = isNum(rpm) ? q(rpm / 1000 / revMax(hud), 2000) : 0;
    if (b >= 0) v = Math.max(v, q(Math.sin(Math.min(1, b / 0.85) * Math.PI), 400));
    return ['u_tach', [w.tach[0] - w.x, w.tach[1] - w.y, w.tach[2], v]];
}

/** A setting the next tick picks up by itself (no rebuild, which takes seconds on the car). */
function live(key) { return /^(al_|warn)/.test(key) || ['fx', 'panelPage', 'wordMotion', 'bmwMap', 'warmUp', 'readyAt', 'coldRpm', 'tyreAt', 'voltAt', 'fuelAt', 'speedAt', 'iceAt'].indexOf(key) >= 0; }

/** Text tokens. null: not one of ours. */
function token(hud, tok) {
    if (tok === 'evaWord') return saying(hud).text;                             // the status word in English
    if (tok === 'evaVolt') { const v = alerts.volt(hud); return v === null ? '--' : v.toFixed(1); }
    if (tok === 'evaTrip') { const us = hud.setting('units') !== 'metric', k = hud.car.data().demo ? 27 : hud.tripKm; return String(Math.floor(us ? k * 0.621371 : k)); }
    if (tok === 'evaPow') return hud.setting('units') !== 'metric' ? 'HP' : 'KW';
    const m = /^eva([JEVU])([0-2])$/.exec(tok);                               // the right panel's rows
    if (!m) return null;
    const r = PAGES[pageNo(hud)][Number(m[2])];
    if (m[1] === 'J') return r.jp;
    if (m[1] === 'E') return r.en === 'run' ? hud._token('runLabel').replace(/ .*/, '') : r.en;
    if (m[1] === 'U') return r.u.indexOf('u:') === 0 ? hud._token(r.u) : r.u;
    return r.s === 'volt' ? token(hud, 'evaVolt') : hud._token(r.s);
}

const themes = {};
Object.keys(ERAS).forEach((k) => {
    const e = ERAS[k], a = (c) => c.concat([255]);
    themes[k] = {
        name: e.name, fg: a(e.fg), dim: a(e.dim), ghost: e.fg.concat([26]), accent: a(e.accent), sub: a(e.sub), mid: a(e.mid), hot: a(e.hot), good: [90, 255, 150, 255],
        gear: a(e.gear), track: a(e.dim), arc: a(e.accent), icon: a(e.fg), cool: a(e.sub), line: a(e.accent), head: a(e.fg),
        faint: a(e.dim), ink: [0, 0, 0, 255], bg: [0, 0, 0, 255], panel: [0, 0, 0, 255], well: [0, 0, 0, 255],
        glow: 0, stripe: false, bar: { low: e.accent, mid: e.mid, high: e.hot, midAt: 'shift' }, rev: { from: e.accent, to: e.hot },
    };
});

module.exports = { TYPES, PAGES, themes, create, update, tachUniform, token, live, restart, splashDue, saying, boot };
