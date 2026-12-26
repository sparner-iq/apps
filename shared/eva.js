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
const { moving } = alerts;

const TYPES = { evsplash: ['pic'], evbase: ['left', 'right', 'fuel', 'rows', 'hole', 'lights', 'gear'], evtach: ['tach'], evword: ['font'] };
const FADE_MS = 900;            // one word fading into the next
// the word's slow breathing: [seconds a breath, how far it dims] for normal, caution, alert and good news. Never a hard blink.
const BREATH = [[6, 0.15], [5, 0.22], [3.6, 0.35], [4, 0.12]];
const ALERT_IN_MS = 3000;       // a new alert: two deeper, still soft, pulses, then its slow breathing
const BOOT_MS = 2200;           // the start: the rev band runs up and back, a wave goes out through the hex grid
const SPLASH_MS = 3400, SPLASH_OUT = 0.76;   // the Sparner start screen; from SPLASH_OUT on it opens up over the cluster
const SPLASH_BEHIND_MS = 250, SPLASH_TAIL_MS = 200, MODE_WAIT_MS = 2500;
const SPLASH_WAIT_MS = 8000;                  // its layer never reported as drawn by then: it plays anyway
const SPLASH_AGAIN = 3;                       // taken off the screen while it plays (the cluster still starting): from the top, this often
const SPLASH_GONE_MS = 60000;                 // not played by then: not any more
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
    const a = alerts.now(hud, t), T = turning(hud), S = hud.evFx || {};
    if (T.l && T.r && a.max < 2) return Object.assign({}, a, { id: 'hazard', text: WORDS.hazard.en, level: 1 });
    if (S.powerTill > t && a.max < 1) return Object.assign({}, a, { id: 'power', text: WORDS.power.en, level: 0 });
    return a;
}
/**
 * Which side an indicator message names: 1 left, 2 right, 3 both, 0 none, null not said. As numbers 1, 3 left; 2, 4 right;
 * 8 both; or as BMW's names (LEFT / LINKS, RIGHT / RECHTS, a hazard; one ending in AUS is off). What cars send, from other
 * iDrive 7 projects (jaimeen77-cmyk/apps, Paget96/Paget96-Garage).
 */
function side(v) {
    if (v === null || v === undefined || typeof v === 'object') return null;
    if (typeof v === 'number' || /^\d+$/.test(v)) return { 0: 0, 1: 1, 3: 1, 2: 2, 4: 2, 8: 3 }[Number(v)] === undefined ? null : { 0: 0, 1: 1, 3: 1, 2: 2, 4: 2, 8: 3 }[Number(v)];
    const s = String(v).toUpperCase();
    if (/(AUS|OFF|INACTIVE|NONE)$/.test(s)) return 0;
    if (/HAZARD|WARNBLINK|BOTH|BEIDE/.test(s)) return 3;
    const l = /LEFT|LINKS/.test(s), r = /RIGHT|RECH/.test(s);
    return l && r ? 3 : l ? 1 : r ? 2 : null;
}
/** The car's turn signals and hazards (hud.js: de.bmw.body.Light, listened to only). */
function turnSignal(hud, v) {
    if (!v || typeof v !== 'object') return;
    let n = side(v.controlIndicateDirection);
    if (n === null) n = side(v.activeFunctionIndicateDirection);
    const T = hud.evTurn || (hud.evTurn = { l: false, r: false, at: 0, said: 0 }), t = Date.now(), raw = JSON.stringify(v);
    if (raw !== T.raw && T.said < 12) { T.raw = raw; T.said++; hud.log.info('turn signal: ' + raw.slice(0, 200) + ' -> ' + (n === null ? 'not understood' : ['off', 'left', 'right', 'both'][n])); }
    if (n === null) return;
    const l = (n & 1) > 0, r = (n & 2) > 0;
    // a new one starts its flash now; a car that repeats it at every flash sets the pace
    if (l !== T.l || r !== T.r || t - T.at >= 500) T.at = t;
    T.l = l; T.r = r;
}
const TURN_MS = 680;                          // one flash
const turning = (hud) => (hud.evTurn && hud.setting('turnFx') === true ? hud.evTurn : {});
/** What moves with the driving: [the tunnel's phase, pull 0..1, braking 0..1] and the indicators [left, right, flash 0..1]. */
function alive(hud, x, now) {
    const S = starting(hud), d = hud.car.data(), T = turning(hud);
    if (S.liveAt !== now) {
        const dt = Math.min(0.1, (now - (S.liveAt || now)) / 1000), g = isNum(d.gLong) && lively(hud) && hud.setting('driveFx') === true ? d.gLong : 0;
        S.liveAt = now;
        const up = Math.min(1, Math.max(0, (g - 0.06) / 0.5)), dn = d.speed > 3 ? Math.min(1, Math.max(0, (-g - 0.08) / 0.6)) : 0;   // standing on a slope is no braking
        S.up = (S.up || 0) + (up - (S.up || 0)) * Math.min(1, dt * (up > (S.up || 0) ? 7 : 3));
        S.dn = (S.dn || 0) + (dn - (S.dn || 0)) * Math.min(1, dt * 6);
        S.tun = ((S.tun || 0) + dt * (0.35 * Math.min(1, (d.speed || 0) / 120) + 3.2 * S.up - 2.6 * S.dn) + 1000) % 1000;
        if (S.up > 0.72) { S.upAt = S.upAt || now; if (now - S.upAt > 350) S.powerTill = now + 1200; } else S.upAt = 0;
    }
    const r3 = (v) => Math.round(v * 1000) / 1000;
    // the backdrop only while something moves in it: it is the whole display, drawn again at each step
    const still = x.w.type === 'evbase' && S.up < 0.01 && S.dn < 0.01;
    const live = still ? [0, 0, 0, 0] : [r3(S.tun), r3(S.up), r3(S.dn), 0], turn = [T.l ? 1 : 0, T.r ? 1 : 0, T.l || T.r ? r3((now - T.at) % TURN_MS / TURN_MS) : 0];
    const k = live.join('|'), k2 = turn.join('|');
    if (k !== x.liveK) { x.liveK = k; x.c.uniform(x.ref, 'u_live', live); }
    if (k2 !== x.turnK) { x.turnK = k2; x.c.uniform(x.ref, 'u_turn', turn); }
}
/** The start animation, once per run of the app and only at a standstill: 0..1, or -1. */
function boot(hud, t) {
    const S = hud.evFx;
    if (!S || !S.boot) return -1;
    const k = (t - S.boot) / BOOT_MS;
    if (k < 0) return -1;                    // after the start screen
    if (k >= 1 || moving(hud)) { S.boot = 0; return -1; }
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
/**
 * An animation: the uniform "name" goes through keys [[ms, value], ...] from the moment "at" (0: none), else it is "rest".
 * Sent from here, a step a call, on the rev counter's fast tick. cluster-render's own "animate" is not used: on the car
 * nothing it was given ever moved (0.3.0, video Dec 23 2026: a black start screen, no rev sweep).
 */
function play(x, name, at, now, keys, rest) {
    const P = x.play || (x.play = {}), t = now - at;
    let v = rest;
    for (let i = 1; at && t >= 0 && i < keys.length; i++) {
        const a = keys[i - 1], b = keys[i];
        if (t <= b[0]) { v = Math.round((a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0])) * 1000) / 1000; break; }
    }
    if (P[name] !== v) { P[name] = v; x.c.uniform(x.ref, name, [v]); }
}
const SWEEP = [];                             // the rev band up and back
for (let i = 0; i <= 32; i++) SWEEP.push([Math.round(BOOT_MS * 0.85 * i / 32), Math.round(Math.sin(i / 32 * Math.PI) * 1000) / 1000]);

function revMax(hud) { return Number(hud.setting('revMax')) || 8; }

/** The start's rev sweep now, 0..1 (0: none runs). */
function sweep(hud, now) { starting(hud); const k = boot(hud, now) / 0.85; return k > 0 && k < 1 ? Math.round(Math.sin(k * Math.PI) * 1000) / 1000 : 0; }
/** The indicators for a shader: [left, right, the flash 0..1]. */
function turnNow(hud, now) { const T = turning(hud); return [T.l ? 1 : 0, T.r ? 1 : 0, T.l || T.r ? Math.round((now - T.at) % TURN_MS / TURN_MS * 100) / 100 : 0]; }

/** The state of the start and the effects, made with the first layout after the app starts or the car wakes up (restart). */
function starting(hud) {
    if (hud.evFx) return hud.evFx;
    const t = Date.now(), live = lively(hud), sp = hud.setting('splash') === true && !moving(hud);
    hud.evFx = { boot: live && !sp ? t : 0, wave: live && !sp ? t : 0, role: 0, loud: '', mode: null, gear: 0, ripple: 0, splash: sp, made: t, from: 0, tries: 0 };
    return hud.evFx;
}
/** The next layout starts afresh, start screen included (the car switched off, or the setting turned on). */
function restart(hud) { hud.evFx = null; }
/** Whether the layout gets its start screen (hud.js setting "splashDue"). */
function splashDue(hud) { return starting(hud).splash === true; }

/** Whether the start screen's layer is on the display (its picture there too: cluster-render's "shown"). */
function onDisplay(hud, x) {
    const st = hud.layerStates.get(x.ci + ':' + x.ref), T = hud.targetState;
    return !!st && st.state === 'shown' && (!T || T.state === 'shown');
}
/** The start screen is playing (hud.js puts a rebuild off until it is over). */
function playing(hud) { const S = hud.evFx; return !!(S && S.splash && S.from && hud.widgets.has('splash')); }
/** The start screen is still to come or playing: the map waits for its end. */
function busy(hud) {
    const S = hud.evFx;
    return S ? S.splash : hud.setting('splash') === true && !moving(hud);
}
/**
 * The start screen, on every frame. It plays as soon as its layer is on the display. If the cluster takes the screen back
 * while it plays, it starts over. After it, or when the car moves off, it goes for good, and the map and a rebuild that
 * waited for it get their turn.
 */
function splashTick(hud, x, now) {
    const S = starting(hud), on = onDisplay(hud, x), drives = moving(hud);
    if (S.from && !on && S.seen && S.tries < SPLASH_AGAIN && !drives && now - S.from < SPLASH_MS * SPLASH_OUT) {
        S.from = 0; S.boot = 0; S.tries++; S.made = now;
    }
    if (!S.from && !drives) {
        S.seen = on;
        // with a theme for each drive mode: the mode first (a moment at most), so the right theme is under it
        const mode = hud.setting('byMode') !== true || hud.driveMode || now - S.made > MODE_WAIT_MS;
        if (on ? mode : !S.tries && now - S.made >= SPLASH_WAIT_MS) {
            S.from = now;
            if (lively(hud)) { S.boot = now + SPLASH_MS * SPLASH_OUT; S.wave = 0; }
        }
    }
    // the picture runs on the layer's own clock (u_time, kept by cluster-render: smooth while the head unit is busy), told
    // once where on it the start is; the steps from here, a little behind, take over should that clock stand still
    if (S.from !== x.sent) { x.sent = S.from; x.c.uniform(x.ref, 'u_at', [S.from ? Math.round(now - x.made) / 1000 : 9999]); }
    play(x, 'u_t', S.from ? S.from + SPLASH_BEHIND_MS : 0, now, [[0, 0], [SPLASH_MS, SPLASH_MS / 1000]], 0);
    if (!drives && (S.from ? now - S.from < SPLASH_MS + SPLASH_TAIL_MS : now - S.made < SPLASH_GONE_MS)) return;
    S.splash = false;
    hud.log.info('start screen: ' + (S.from && !drives ? 'played' + (S.tries ? ' after ' + S.tries + ' interruptions' : '') : drives ? 'left out, the car is moving' : 'left out, the display never showed it'));
    hud._dropWidget(x);
    setTimeout(() => hud._guard('start screen gone', () => {
        hud._wazeWant();
        // put off while it played; or a layer refused at the start (every app shares the pixel memory), now that the logo's is free
        const full = /pixel memory/.test(hud.refused || '');
        if (hud.rebuildLater || full) { if (full) hud.log.warn('made again after the start screen: ' + hud.refused); hud._rebuild(); }
        else if (hud.mapLayout && hud.setting('mapUp') !== hud.mapShown) hud._mapLive();
    }), 300);
}

/** A start screen's own state and uniforms (Takumi's too): a: its logo's asset. */
function splashCreate(hud, x, a) {
    const S = starting(hud), c = x.c, ref = x.ref;
    if (!S.from) S.made = Date.now();
    x.mask = a;
    c.uniform(ref, 'u_gear', [hud.setting('coverGear') === true ? 0 : 1]);
    c.uniform(ref, 'u_box', x.w.box);
    c.uniform(ref, 'u_acc', lin(hud.theme.accent));
    c.uniform(ref, 'u_t', [0]);
    c.uniform(ref, 'u_at', [9999]);
    x.made = Date.now(); x.sent = 0;
}

function create(hud, x) {
    const w = x.w, c = x.c, ref = x.ref, t = hud.theme;
    starting(hud);
    c.uniform(ref, 'u_size', [w.w, w.h]);
    if (w.type === 'evbase') {
        // all of BMW's bottom strip left clear, or only its warning lights and its gear letter
        const none = [-1, -1];
        c.uniform(ref, 'u_gap', hud.setting('keepStrip') === true ? [0, w.w, -1, -1] : w.lights.concat(hud.setting('coverGear') === true ? none : w.gear));
        c.uniform(ref, 'u_live', [0, 0, 0, 0]);
        c.uniform(ref, 'u_turn', [0, 0, 0]);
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
        c.uniform(ref, 'u_fx', [0, 0, 0, 0]);
        c.uniform(ref, 'u_wave', [-1]);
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
        c.uniform(ref, 'u_fx', [0, 0, 0, 0]);
        c.uniform(ref, 'u_rip', [-1]);
        c.uniform(ref, 'u_sweep', [0]);
        x.lastTach = null; x.lastShift = null;
    } else if (w.type === 'evsplash') {
        const a = hud._maskAsset(w.pic, x.ci);
        if (a) c.bind(ref, 'u_pic', a.ref);
        splashCreate(hud, x, a);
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
        // the wave, then its colour, the grid's drift (0..1 in 8 s) and how strongly it glows
        const load = hud._raw('torquePct'), glow = live ? 0.35 + 0.65 * (isNum(load) ? q(load / 100, 10) : 0) : 0;
        const fx = [0, S.role, live ? Math.round(now % 8000 / 80) / 100 : 0, glow], fk = fx.join('|');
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
        const fx = [0, hud.setting('ringMap') ? 1 : 0, pk[0], pk[1] * (live ? 1 : 0)], fk = fx.join('|');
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
    const now = Date.now(), S = starting(hud), live = lively(hud);
    if (x.w.type === 'evsplash' || x.w.type === 'tksplash') { splashTick(hud, x, now); return null; }
    if (x.w.type === 'evbase') { play(x, 'u_wave', live ? S.wave : 0, now, [[0, 0], [WAVE_MS, 1]], -1); alive(hud, x, now); return null; }
    alive(hud, x, now);
    play(x, 'u_rip', live ? S.ripple : 0, now, [[0, 0], [RIPPLE_MS, 1]], -1);
    play(x, 'u_sweep', boot(hud, now) >= 0 ? S.boot : 0, now, SWEEP, 0);
    const w = x.w, rpm = hud._raw('rpm'), v = isNum(rpm) ? q(rpm / 1000 / revMax(hud), 2000) : 0;
    return ['u_tach', [w.tach[0] - w.x, w.tach[1] - w.y, w.tach[2], v]];
}

/** A setting the next tick picks up by itself (no rebuild, which takes seconds on the car). */
function live(key) { return /^(al_|warn)/.test(key) || ['fx', 'turnFx', 'driveFx', 'panelPage', 'wordMotion', 'bmwMap', 'warmUp', 'readyAt', 'coldRpm', 'tyreAt', 'voltAt', 'fuelAt', 'speedAt', 'iceAt'].indexOf(key) >= 0; }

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

module.exports = { TYPES, PAGES, themes, create, update, tachUniform, token, live, side, turnSignal, restart, splashDue, busy, playing, saying, boot, splashCreate, sweep, turnNow, needs };
