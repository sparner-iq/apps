'use strict';
/**
 * The Evangelion-inspired themes (Sparner Cluster Themes): their colours, the status word and the three effect widgets.
 * hud.js calls in here from _create, _update, _tachUniform and _token; everything about the theme's look is in this
 * file, eva_shaders.js and tools/gen_eva.py.
 *
 *   evbase  the backdrop: hex grid, the two panels, the fuel bar, three gauge bars ("left", "right", "fuel", "rows", "bars")
 *   evtach  the octagon rev counter: "tach" [cx, cy, apothem]; its scale ends at the "revMax" setting (thousands)
 *   evword  the four-character status word: "font" (tools/bake_fonts.py bakes WORDS' characters under ASCII letters)
 */
const { ERAS, WORDS, letters } = require('./eva_words');

const TYPES = { evbase: ['left', 'right', 'fuel', 'rows', 'bars'], evtach: ['tach'], evword: ['font'] };
const FADE_MS = 900;            // one word fading into the next
const LOW_FUEL = 0.1, COLD_OIL_C = 60;
// the word's slow breathing: [seconds a breath, how far it dims] for normal, caution and alert. Never a hard blink.
const BREATH = [[6, 0.15], [5, 0.22], [3.6, 0.35]];
const ALERT_IN_MS = 3000;       // a new alert: two deeper, still soft, pulses, then its slow breathing

const isNum = (v) => typeof v === 'number' && isFinite(v);
const q = (v, n) => Math.round(Math.min(1, Math.max(0, v)) * n) / n;
const lin = (c) => [c[0] / 255, c[1] / 255, c[2] / 255];

/** The id of the word the car's state asks for (eva_words.js). */
function wordId(hud) {
    if (hud._overLimit('oil') || hud._overLimit('coolant')) return 'hot';
    const d = hud.car.data(), fuel = hud._raw('fuel'), oil = hud._raw('oil');
    if (d.stage === 'R') return 'reverse';
    if (d.stage === 'P') return 'park';
    if (d.stage === 'N') return 'neutral';
    if (isNum(fuel) && fuel < LOW_FUEL) return 'fuel';
    if (isNum(oil) && oil < COLD_OIL_C) return 'cold';
    return { sport: 'sport', eco: 'eco' }[hud.driveMode] || 'comfort';
}

function revMax(hud) { return Number(hud.setting('revMax')) || 8; }

function create(hud, x) {
    const w = x.w, c = x.c, ref = x.ref, t = hud.theme;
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
    } else if (w.type === 'evtach') {
        const max = revMax(hud), red = hud.setting('redline') / 1000 / max;
        c.uniform(ref, 'u_cfg', [max, Math.min(red, 0.97), Math.max(0, red - 1 / max), 0]);
        c.uniform(ref, 'u_acc', lin(t.accent));
        c.uniform(ref, 'u_mid', lin(t.mid));
        c.uniform(ref, 'u_hot', lin(t.hot));
        c.uniform(ref, 'u_shift', [0, 0]);
        c.uniform(ref, 'u_load', [0]);
        x.lastTach = null; x.lastShift = null;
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
        const v = w.bars.map((b) => { const r = hud._raw(b.signal); return isNum(r) ? q((r - b.min) / (b.max - b.min), 200) : 0; });
        const warn = w.bars.map((b) => (hud._overLimit(b.signal) ? 1 : 0));
        const f = hud._raw('fuel'), fuel = isNum(f) ? q(f, 200) : 0;
        const id = wordId(hud), level = WORDS[id].level;
        const key = v.concat(warn, [fuel, level]).join('|');
        if (!force && key === x.last) return;
        x.last = key;
        c.uniform(ref, 'u_barV', v.concat([level]));
        c.uniform(ref, 'u_barW', warn.concat([isNum(f) && f < LOW_FUEL ? 1 : 0]));
        c.uniform(ref, 'u_fuel', w.fuel.concat([fuel]));
    } else if (w.type === 'evtach') {
        const l = hud._raw('torquePct'), load = isNum(l) ? q(l / 100, 40) : 0;
        if (!force && load === x.last) return;
        x.last = load;
        c.uniform(ref, 'u_load', [load]);
    } else if (w.type === 'evword') {
        const S = hud.evWord || (hud.evWord = { id: null, prev: null, at: 0 }), id = wordId(hud);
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
            const role = (wid) => lin([t.accent, t.mid, t.hot][wid ? WORDS[wid].level : 0]);
            c.uniform(ref, 'u_new', idx(S.id));
            c.uniform(ref, 'u_old', idx(S.prev));
            c.uniform(ref, 'u_colN', role(S.id));
            c.uniform(ref, 'u_colO', role(S.prev));
        }
        x.last = key;
        c.uniform(ref, 'u_st', [k, b]);
    }
}

/** The rev counter's per-frame uniform, as _tachUniform's others: [name, vec4 with the revs last]. */
function tachUniform(hud, x) {
    const w = x.w, rpm = hud._raw('rpm');
    return ['u_tach', [w.tach[0] - w.x, w.tach[1] - w.y, w.tach[2], isNum(rpm) ? q(rpm / 1000 / revMax(hud), 2000) : 0]];
}

/** Text tokens: {{evaWord}} the status word in English. null: not one of ours. */
function token(hud, tok) { return tok === 'evaWord' ? WORDS[wordId(hud)].en : null; }

const themes = {};
Object.keys(ERAS).forEach((k) => {
    const e = ERAS[k], a = (c) => c.concat([255]);
    themes[k] = {
        name: e.name, fg: a(e.fg), dim: a(e.dim), ghost: e.fg.concat([26]), accent: a(e.accent), sub: a(e.sub), mid: a(e.mid), hot: a(e.hot),
        gear: a(e.gear), track: a(e.dim), arc: a(e.accent), icon: a(e.fg), cool: a(e.sub), line: a(e.accent), head: a(e.fg),
        faint: a(e.dim), ink: [0, 0, 0, 255], bg: [0, 0, 0, 255], panel: [0, 0, 0, 255], well: [0, 0, 0, 255],
        glow: 0, stripe: false, bar: { low: e.accent, mid: e.mid, high: e.hot, midAt: 'shift' }, rev: { from: e.accent, to: e.hot },
    };
});

module.exports = { TYPES, themes, create, update, tachUniform, token, wordId };
