'use strict';
/**
 * Takumi (Sparner Cluster Themes): one theme for every drive mode, after the moving rev counter of the Lexus LFA and LC.
 * hud.js calls in here from _create, _update, _tachUniform, _token and _shownNow. The shapes: takumi_shaders.js; positions,
 * texts and the dial's characters: tools/gen_takumi.py; warnings, turn signals and the start screen's timing: eva.js.
 *
 *   tkbase   the backdrop: the wings, the outer columns' bars, the map's window
 *   tkstage  the space the dial uncovers when it moves aside: Sport's G ball and bars, Eco's leaf
 *   tktach   the dial. It covers the stage (and its texts) while it moves, and uncovers them
 *   tksplash the Sparner start screen
 *
 * Comfort: the dial in the middle, black. Sport: it moves right, its face turns white, its scale grows and turns until the
 * red zone is at the top. Eco: it moves left, beside a leaf that fills as you drive gently. With a map (setting "tkMap", or a
 * press of the BC button) it uncovers the map: it moves left for it in Comfort and Eco, so Sport still moves it right, and
 * stays right in Sport. What the stage shows changes only while it is covered.
 */
const eva = require('./eva');

const TYPES = { tkbase: ['cols', 'rows', 'hole', 'lights', 'gear'], tkstage: [], tktach: ['pic'], tksplash: ['pic', 'box'] };
const PLACE = { none: 960, sport: 1290, mapl: 1290, eco: 630, mapr: 630 };     // the dial's middle for each view (map on the left, on the right)
const CY = 408, R = 249;
const MOVE_MS = 950;                    // the dial's way from one place to another, and its change of colour
const SHUT_MS = 220, OPEN_MS = 520;     // the cover over the stage
const SWAP_MS = 130;                    // the stage's new texts get this long to be painted under the cover
// the scale: the angle of its 0 and its sweep, in degrees from the top. Sport's 0 is worked out so that red starts at RED_AT
const COMFORT = [-135, 270], SPORT_SWEEP = 250, RED_AT = 18;
const FACE = '0123456789PRNDSM-';       // the scale's characters in the picture (tools/gen_takumi.py), as are WORDS
const WORDS = ['COMFORT', 'SPORT', 'SPORT PLUS', 'SPORT INDIVIDUAL', 'ECO PRO', 'ECO PRO PLUS', 'ECO PRO INDIVIDUAL', 'COMFORT PLUS', 'COMFORT INDIVIDUAL', 'KM/H', 'MPH'];
const G_RANGE = 1.0;
const SCORE_S = 25;                     // Eco's score follows your foot over about this many seconds
const QUIET = ['boot', 'power', 'comfort', 'sport', 'eco', 'park', 'neutral'];     // states that need no message

const isNum = (v) => typeof v === 'number' && isFinite(v);
const cl = (v) => Math.min(1, Math.max(0, v));
const r3 = (v) => Math.round(v * 1000) / 1000;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2);
const lively = (hud) => hud.setting('fx') !== 'calm';

/** Which view the driver's choices ask for: 'none' (the dial in the middle), 'sport', 'eco', 'mapl' or 'mapr'. */
function wanted(hud, S) {
    const m = hud.driveMode || 'comfort', own = m === 'sport' ? 'sport' : m === 'eco' ? 'eco' : 'none';
    if (m !== S.mode) {                 // another drive mode: the button's choice was for the last one
        S.mode = m;
        if (hud.bcView) { hud.bcView = 0; hud.bcAlt = false; }
    }
    if (hud.setting('mapUp') !== true) return own;
    const on = hud.setting('tkMap'), first = on === 'all' || m === 'comfort' || (m === 'eco' && on === 'calm');
    return first !== (hud.bcView === 1) ? (m === 'sport' ? 'mapl' : 'mapr') : own;
}

/** The theme's motion, stepped once a frame: the dial's place, its colours, what the stage shows and how far it is open. */
function motion(hud, now) {
    let S = hud.tk;
    if (!S) {
        S = hud.tk = { mode: null, at: 0, open: 0, shown: 'none', swapAt: 0, eco: 0.5, coastKm: 0, flow: 0, coast: 0, push: 0, lag: 0, word: '' };
        S.to = S.shown = wanted(hud, S);
        S.x = PLACE[S.to]; S.sport = S.mode === 'sport' ? 1 : 0; S.ecoK = S.mode === 'eco' ? 1 : 0;
        S.move = null; S.first = true;
    }
    if (S.first && hud.widgets.get('base')) { S.first = false; mapSide(hud, S.shown); }
    if (S.at === now) return S;
    const dt = S.at ? Math.min(100, Math.max(0, now - S.at)) : 0;
    S.at = now;
    const to = wanted(hud, S), sp = S.mode === 'sport' ? 1 : 0, ek = S.mode === 'eco' ? 1 : 0;
    if (PLACE[to] !== (S.move ? S.move.x1 : S.x) || sp !== (S.move ? S.move.s1 : S.sport) || ek !== (S.move ? S.move.e1 : S.ecoK)) {
        S.move = { t: now, x0: S.x, x1: PLACE[to], s0: S.sport, s1: sp, e0: S.ecoK, e1: ek };
    }
    S.to = to;
    S.flash = 0;
    if (S.move) {
        const M = S.move, k = lively(hud) ? cl((now - M.t) / MOVE_MS) : 1, e = ease(k), mix = (a, b) => a + (b - a) * e;
        S.x = mix(M.x0, M.x1); S.sport = mix(M.s0, M.s1); S.ecoK = mix(M.e0, M.e1);
        if (M.s0 !== M.s1) S.flash = Math.sin(k * Math.PI);
        if (k >= 1) S.move = null;
    }
    // the stage: covered, changed, uncovered once the dial is well on its way
    if (S.shown !== to) {
        S.open = Math.max(0, S.open - dt / SHUT_MS);
        if (S.open === 0) { S.shown = to; S.swapAt = now; mapSide(hud, to); hud.widgets.forEach((x) => { if (x.w.showWhen) { x.last = null; x.lastPaint = 0; x.lastCheck = 0; } }); }
    } else if (to !== 'none' && now - S.swapAt > SWAP_MS && Math.abs(S.x - PLACE[to]) < 120) S.open = Math.min(1, S.open + dt / OPEN_MS);
    drive(hud, S, dt / 1000);
    return S;
}

/** The map's window on the side the view has it: ours, and where Maps on cluster puts its picture. */
function mapSide(hud, view) {
    const x = view.indexOf('map') === 0 && hud.widgets.get('base'), at = x && x.w.sides[view === 'mapl' ? 0 : 1];
    if (!at || x.w.hole === at.hole) return;
    Object.assign(x.w, at);             // hud.js _mapHost reads them from the widget
    x.c.uniform(x.ref, 'u_hole', hud._hole(x.w));
    hud._wazeWant();
}

/** Eco's reading of your driving, from the engine's load, the revs and the car's push and pull; and the needle's afterimage. */
function drive(hud, S, dt) {
    const d = hud.car.data(), pct = hud._raw('torquePct'), g = hud._raw('gLong'), rpm = hud._raw('rpm'), v = isNum(d.speed) ? d.speed : 0;
    const load = isNum(pct) ? cl(pct / 100) : cl((isNum(g) ? g : 0) / 0.4), brake = isNum(g) && v > 3 ? cl((-g - 0.12) / 0.3) : 0;
    const coast = v > 15 && load < 0.04 && brake < 0.2;
    const push = cl((load - 0.38) / 0.4) || 0, revs = isNum(rpm) ? cl((rpm - 2600) / 2000) : 0;
    S.load = load;
    if (v > 3) S.eco += ((coast ? 1 : cl(1 - push - 0.7 * revs - 0.8 * brake)) - S.eco) * Math.min(1, dt / SCORE_S);
    if (coast) S.coastKm += v * dt / 3600;
    const to = (k, w) => { S[k] += (w - S[k]) * Math.min(1, dt * 3); };
    to('coast', coast ? 1 : 0); to('push', Math.max(push, 0.8 * revs));
    S.flow = (S.flow + dt * (v > 1 ? 0.05 + 0.10 * cl(v / 120) + 0.22 * S.push : 0.02)) % 1;
    S.word = v <= 3 ? 'STANDING' : brake > 0.35 ? 'BRAKE EARLIER' : coast ? 'COASTING' : push > 0.25 || revs > 0.3 ? 'EASE OFF' : 'GENTLE';
}

const revMax = (hud) => Number(hud.setting('revMax')) || 8;
/** Where the scale's red starts (0..1): the redline; with a cold engine at the cold rev limit, moving up as it warms. */
function redFrom(hud) {
    const top = revMax(hud) * 1000, red = Math.min(hud.setting('redline') / top, 0.97), a = eva.saying(hud);
    if (!(a.warm >= 0 && a.warm < 1)) return red;
    return r3(Math.min(red, hud.setting('coldRpm') / top + (red - hud.setting('coldRpm') / top) * cl((a.warm - 0.35) / 0.65)));
}
/** The scale's first angle and sweep, between Comfort's and Sport's. */
function scale(hud, k) {
    const s0 = RED_AT - Math.min(hud.setting('redline') / 1000 / revMax(hud), 0.97) * SPORT_SWEEP;
    return [COMFORT[0] + (s0 - COMFORT[0]) * k, COMFORT[1] + (SPORT_SWEEP - COMFORT[1]) * k];
}

/** A uniform, sent only when it changed. */
function put(x, name, v) {
    const U = x.sentU || (x.sentU = {}), k = v.join('|');
    if (U[name] !== k) { U[name] = k; x.c.uniform(x.ref, name, v); }
}

function create(hud, x) {
    const w = x.w, c = x.c, ref = x.ref;
    x.sentU = {};
    c.uniform(ref, 'u_size', [w.w, w.h]);
    c.uniform(ref, 'u_org', [w.x, w.y]);
    if (w.pic) {
        const a = hud._maskAsset(w.pic, x.ci);
        if (a) c.bind(ref, 'u_pic', a.ref);
        if (w.type === 'tksplash') { eva.splashCreate(hud, x, a); return; }
    }
    if (w.type === 'tkbase') {
        const none = [-1, -1];
        c.uniform(ref, 'u_gap', hud.setting('keepStrip') === true ? [0, w.w, -1, -1] : w.lights.concat(hud.setting('coverGear') === true ? none : w.gear));
        c.uniform(ref, 'u_cols', w.cols);
        c.uniform(ref, 'u_rows', w.rows.concat([0]));
        if (hud.tk) hud.tk.first = true;                 // a layout made again: its map window on the view's side
        c.uniform(ref, 'u_hole', hud._hole(w));
    }
    frame(hud, x, Date.now());
}

/** Everything that moves, on every frame. */
function frame(hud, x, now) {
    const S = motion(hud, now), t = x.w.type;
    if (t === 'tksplash') return;
    // the load in few steps: the backdrop is the whole display, drawn again at each
    const load = lively(hud) ? Math.round((S.load || 0) * (t === 'tkbase' ? 10 : 30)) / (t === 'tkbase' ? 10 : 30) : 0;
    put(x, 'u_look', [r3(S.sport), r3(S.ecoK), load, 0]);
    if (t === 'tkstage') {
        const v = S.shown === 'sport' ? 1 : S.shown === 'eco' ? 2 : 0;
        put(x, 'u_view', [v, 0]);
        if (v === 1) {
            const q = (n) => { const g = hud._raw(n); return isNum(g) ? Math.max(-1, Math.min(1, g / G_RANGE)) : 0; };
            const gx = q('gLat'), gy = -q('gLong'), len = Math.sqrt(gx * gx + gy * gy), f = len > 1 ? 1 / len : 1;
            S.gBest = Math.max(Math.min(1, len), (S.gBest || 0) - 0.0004);
            put(x, 'u_g', [r3(gx * f), r3(gy * f), Math.round(S.gBest * 100) / 100, 0]);
        } else if (v === 2) put(x, 'u_eco', [r3(S.eco), lively(hud) ? Math.round(S.flow * 1500) / 1500 : 0.3, Math.round(S.coast * 50) / 50, Math.round(S.push * 50) / 50]);
        return;
    }
    if (t === 'tkbase') {
        put(x, 'u_pos', [Math.round(S.x), CY, R, 0]);
        put(x, 'u_win', [S.shown === 'mapl' ? 1 : S.shown === 'mapr' ? 2 : 0]);
        put(x, 'u_turn', eva.turnNow(hud, now));
        return;
    }
    const rpm = hud._raw('rpm'), rv = Math.max(isNum(rpm) ? cl(rpm / 1000 / revMax(hud)) : 0, eva.sweep(hud, now));
    S.lag += (rv - S.lag) * Math.min(1, Math.max(0, now - (S.lagAt || now)) / 110);
    S.lagAt = now;
    const A = scale(hud, S.sport);
    put(x, 'u_pos', [Math.round(S.x * 2) / 2, CY, R, r3(S.sport)]);
    put(x, 'u_cfg', [revMax(hud), redFrom(hud), r3(A[0]), r3(A[1])]);
    put(x, 'u_open', [r3(S.open), S.shown === 'none' ? 0 : 1]);
    put(x, 'u_rev', [Math.round(rv * 2000) / 2000, lively(hud) ? Math.round(Math.min(rv, S.lag) * 500) / 500 : rv, r3(S.flash), 0]);
    // the characters: gear, speed, unit, drive mode
    const g = String(hud._token('gearnum')).slice(0, 2), sp = String(hud._token('speed')), ix = (ch) => (ch === undefined ? -1 : FACE.indexOf(ch));
    const n = sp === '--' ? [10, 10] : sp.slice(-3).split('').map(Number);
    const word = WORDS.indexOf(hud._token('mode'));
    put(x, 'u_gear', [ix(g[0]), ix(g[1]), WORDS.indexOf(hud._token('u:speed')), word]);
    put(x, 'u_spd', [n[0], n.length > 1 ? n[1] : -1, n.length > 2 ? n[2] : -1, n.length]);
}

/** The slower readings, on hud.js's tick. */
function update(hud, x, now) {
    const t = x.w.type, S = motion(hud, now), a = eva.saying(hud), q = (v, lo, hi) => (isNum(v) ? Math.round(cl((v - lo) / (hi - lo)) * 200) / 200 : 0);
    if (t === 'tkbase') {
        eva.needs(hud, S.shown === 'sport' ? [{ s: 'boost' }] : []);
        const volt = Number(eva.token(hud, 'evaVolt')), is = (id) => a.ids.indexOf(id) >= 0;
        put(x, 'u_bars', [q(hud._raw('coolant'), 40, 130), q(hud._raw('oil'), 40, 150), q(volt, 11, 15), q(hud._raw('fuel'), 0, 1)]);
        put(x, 'u_warn', [is('hot') && hud._overLimit('coolant') ? 1 : 0, is('hot') && hud._overLimit('oil') ? 1 : 0, is('volt') ? 1 : 0, is('fuel') ? 1 : 0]);
    } else if (t === 'tkstage' && S.shown === 'sport') {
        put(x, 'u_bars', [q(hud._raw('boost'), 0, 2), q(hud._raw('powerPct'), 0, 100), q(hud._raw('torquePct'), 0, 100), q(hud._raw('speed'), 0, hud.setting('units') === 'metric' ? 100 : 96.56)]);
    }
}

/** hud.js's per-frame call; everything is sent from here, so there is nothing for it to send. */
function tachUniform(hud, x) {
    const now = Date.now();
    if (x.w.type === 'tksplash') eva.tachUniform(hud, x); else frame(hud, x, now);
    return null;
}

/** "showWhen": "tk=<view>": the stage shows it now. */
function shows(hud, view) { return motion(hud, Date.now()).shown === view; }
const live = (key) => key === 'tkMap';

/** The fuel use the car itself reckons with: the litres in the tank over the range left. L/100 km, or null. */
function use(hud) {
    const f = hud._raw('fuel'), km = hud._raw('range'), l = isNum(hud.fuelL) ? hud.fuelL : isNum(f) ? f * hud._tankLitres() : null;
    const u = isNum(l) && isNum(km) && km >= 30 ? l / km * 100 : null;
    return u !== null && u > 1 && u < 60 ? u : null;
}

/** Text tokens. null: not one of ours. */
function token(hud, tok) {
    if (tok.indexOf('tk') !== 0) return null;
    const S = hud.tk || motion(hud, Date.now()), units = hud.setting('units');
    switch (tok) {
        case 'tkMsg': { const a = eva.saying(hud); return QUIET.indexOf(a.id) >= 0 ? '' : a.id === 'cold' ? a.text.replace('WARMING UP', 'WARMING UP ') : a.text; }
        case 'tkEco': return S.word;
        case 'tkScore': return String(Math.round(S.eco * 100));
        case 'tkCoast': { const k = units === 'metric' ? S.coastKm : S.coastKm * 0.621371; return k.toFixed(k < 99.95 ? 1 : 0); }
        case 'tkUse': { const u = use(hud); return u === null ? '--' : units === 'metric' ? u.toFixed(1) : String(Math.round((units === 'us' ? 235.215 : 282.481) / u)); }
        case 'tkUseU': return units === 'metric' ? 'L/100' : 'MPG';
        case 'tkG': { const a = hud._raw('gLat'), b = hud._raw('gLong'); return isNum(a) && isNum(b) ? Math.sqrt(a * a + b * b).toFixed(2) : '--'; }
        default: return null;
    }
}
/** The message's colour: a warning's red, a caution's amber, green for good news; or Eco's word: amber when it asks for less. */
function role(hud, by) {
    if (by === 'eco') return hud.tk && /EASE|BRAKE/.test(hud.tk.word) ? 'mid' : 'good';
    return ['fg', 'mid', 'hot', 'good'][eva.saying(hud).level] || 'fg';
}

const a = (r, g, b) => [r, g, b, 255];
const themes = {
    takumi: {
        name: 'Takumi', fg: a(240, 243, 247), dim: a(138, 148, 162), ghost: [240, 243, 247, 26], accent: a(158, 189, 224), sub: a(158, 189, 224), mid: a(255, 176, 40), hot: a(255, 52, 36), good: a(70, 230, 160),
        gear: a(240, 243, 247), track: a(138, 148, 162), arc: a(158, 189, 224), icon: a(240, 243, 247), cool: a(158, 189, 224), line: a(158, 189, 224), head: a(240, 243, 247),
        faint: a(138, 148, 162), ink: a(0, 0, 0), bg: a(0, 0, 0), panel: a(0, 0, 0), well: a(0, 0, 0),
        glow: 0, stripe: false, bar: { low: [158, 189, 224], mid: [255, 176, 40], high: [255, 52, 36], midAt: 'shift' }, rev: { from: [158, 189, 224], to: [255, 52, 36] },
    },
};

module.exports = { TYPES, themes, PLACE, FACE, WORDS, create, update, tachUniform, token, role, live, shows, motion, scale, redFrom, use };
if (require.main === module) console.log(JSON.stringify({ face: FACE, words: WORDS }));     // for tools/gen_takumi.py
