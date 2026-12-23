'use strict';
/**
 * What the Evangelion-inspired themes' status word says: the warnings, the cold start and the car's state (eva.js draws it).
 *
 * Each warning has its own on / off setting ("al_<id>") and most have a limit (ROWS, also the page's Alerts tab). A
 * reading the car doesn't send never warns. An alert (level 2) stays up while it lasts; a caution (level 1) shows
 * NEW_MS when it comes, then CAUTION_MS of every CYCLE_MS, so a long one doesn't take the word over.
 *
 * The cold start: from an engine that runs with cold oil the word counts up to "readyAt" (COLD), warns when the revs
 * go over "coldRpm" meanwhile, and says once that the engine is warm (READY). Without an oil temperature the coolant's.
 */
const { WORDS } = require('./eva_words');

const NEW_MS = 10000, CYCLE_MS = 30000, CAUTION_MS = 6000, TURN_MS = 3000;   // several at once take turns
const OFF_MS = 2000;                 // a warning stays this long after its reason went (no flicker round the limit)
const READY_MS = 10000, COLD_AGAIN_C = 20, COOLANT_OK_C = 70;
const REST_MS = 2 * 3600000, REST_SHOW_MS = 120000;
const TEST_MS = 2500;                // the page's test: each warning this long
const isNum = (v) => typeof v === 'number' && isFinite(v);
/** The car itself moves (the demo data's made-up drive doesn't count: it can run for a moment before the car answers). */
const moving = (hud) => { const d = hud.car.data(); return !d.demo && d.speed > 3; };

/** The warnings in the order they matter: id, the page's name, its limit setting, how long the reason must last (ms). */
const ROWS = [
    { id: 'hot', name: 'Oil hot', limit: 'warnOil' },
    { id: 'hot', name: 'Coolant hot', limit: 'warnCoolant' },
    { id: 'oilp', name: 'Oil pressure low', limit: 'warnOilP', wait: 2000 },
    { id: 'rev', name: 'Rev limit' },
    { id: 'boost', name: 'Overboost', limit: 'warnBoost', wait: 300 },
    { id: 'tyre', name: 'Tyre pressure low', limit: 'tyreAt', wait: 3000 },
    { id: 'volt', name: 'Battery voltage low', limit: 'voltAt', wait: 8000 },
    { id: 'fuel', name: 'Fuel low', limit: 'fuelAt', wait: 8000 },
    { id: 'speed', name: 'Speed over', limit: 'speedAt', wait: 500 },
    { id: 'ice', name: 'Ice risk, outside under', limit: 'iceAt', wait: 3000 },
    { id: 'intake', name: 'Intake air hot', limit: 'warnIntake', wait: 3000 },
    { id: 'rest', name: 'Break after 2 hours of driving' },
];
/** The bool setting of a page row: the two temperatures have one each. */
const keyOf = (r) => (r.id === 'hot' ? (r.limit === 'warnOil' ? 'al_oil' : 'al_coolant') : 'al_' + r.id);

const f2c = (hud, c) => { const us = hud._us('temp'); return Math.round(us ? c * 9 / 5 + 32 : c) + (us ? '°F' : '°C'); };
const bar = (hud, v) => (hud._us('pressure') ? Math.round(v * 14.5038) + ' PSI' : v.toFixed(1) + ' BAR');
const kmh = (hud, v) => (hud.setting('units') !== 'metric' ? Math.round(v * 0.621371) + ' MPH' : v + ' KM/H');

/** Each row's reason now: the text for the word's English line, or null. */
function reason(hud, r) {
    if (hud.setting(keyOf(r)) !== true) return null;
    const lim = r.limit ? hud.setting(r.limit) : 0, raw = (k) => { const v = hud._raw(k); return isNum(v) ? v : null; };
    if (r.limit && !(isNum(lim) && lim > 0)) return null;
    const rpm = raw('rpm'), on = rpm !== null && rpm > 500;
    let v;
    switch (r.limit || r.id) {
        case 'warnOil': v = raw('oil'); return v !== null && v > lim ? 'OIL ' + f2c(hud, v) : null;
        case 'warnCoolant': v = raw('coolant'); return v !== null && v > lim ? 'COOLANT ' + f2c(hud, v) : null;
        case 'warnOilP': v = raw('oilP'); return on && v !== null && v < lim ? bar(hud, v) : null;
        case 'warnBoost': v = raw('boost'); return v !== null && v > lim ? bar(hud, v) : null;
        case 'warnIntake': v = raw('intake'); return v !== null && v > lim ? f2c(hud, v) : null;
        case 'rev': return rpm !== null && rpm >= hud.setting('redline') ? '' : null;
        case 'fuelAt': v = raw('fuel'); return v !== null && v * 100 < lim ? Math.round(v * 100) + '%' : null;
        case 'voltAt': v = volt(hud); return v !== null && v < lim ? v.toFixed(1) + ' V' : null;
        case 'speedAt': v = raw('speed'); return v !== null && v > lim ? kmh(hud, lim) : null;
        case 'iceAt': v = raw('ambient'); return v !== null && v <= lim ? f2c(hud, v) : null;
        case 'tyreAt': {
            const low = ['FL', 'FR', 'RL', 'RR'].filter((k) => { const p = hud._tyre('p', k); return isNum(p) && p < lim; });
            return low.length ? low.length > 1 ? low.join(' ') : low[0] + ' ' + bar(hud, hud._tyre('p', low[0])) : null;
        }
        case 'rest': return hud.tripMs >= REST_MS && hud.tripMs % REST_MS < REST_SHOW_MS ? '' : null;
        default: return null;
    }
}

/** The 12 V system's voltage from the engine unit (hud.js), or null. */
function volt(hud) {
    if (isNum(hud.voltDme) && Date.now() - hud.voltDmeAt < 15000) return hud.voltDme;
    return hud.car.data().demo ? 14.1 : null;
}

/** The cold start: { k: 0..1 on the way to warm } while cold, { ready: true } for a while once warm, else null. */
function warmUp(hud, S, now) {
    if (hud.setting('warmUp') !== true) { S.warm = null; return null; }
    const W = S.warm || (S.warm = { cold: false, done: false, at: 0 });
    const oil = hud._raw('oil'), water = hud._raw('coolant'), rpm = hud._raw('rpm');
    const main = isNum(oil) ? oil : water, to = hud.setting('readyAt');
    if (!isNum(main)) return null;
    const ready = main >= to && !(isNum(oil) && isNum(water) && water < COOLANT_OK_C);
    if (!W.cold && isNum(rpm) && rpm > 400 && main < to - (W.done ? COLD_AGAIN_C : 0) && !ready) { W.cold = true; W.at = 0; }
    if (W.cold && isNum(rpm) && rpm < 100) W.cold = false;                 // switched off before it was warm
    if (W.cold && ready) { W.cold = false; W.done = true; W.at = now; }
    if (W.cold) return { k: Math.max(0, Math.min(1, main / to)), text: f2c(hud, main).replace(/°.$/, '') + '/' + f2c(hud, to), rpm };
    return W.at && now - W.at < READY_MS ? { ready: true, k: 1 } : null;
}

/** The car's own state: the word shown while nothing warns. */
function base(hud) {
    const s = hud.car.data().stage;
    return s === 'R' ? 'reverse' : s === 'P' ? 'park' : s === 'N' ? 'neutral' : { sport: 'sport', eco: 'eco' }[hud.driveMode] || 'comfort';
}

/** What to show now: { id, text (the English line), level, max (the worst level on), warm (0..1 or -1), ids }. */
function now(hud, t) {
    const S = hud.evAlerts || (hud.evAlerts = { on: {}, at: 0, out: null, test: 0 });
    if (S.out && t - S.at < 100 && t >= S.at) return S.out;
    S.at = t;
    const word = (id, x, more) => Object.assign({ id, text: WORDS[id].en.replace('{x}', x || '').trim(), level: WORDS[id].level, max: WORDS[id].level, warm: -1, ids: [] }, more);
    if (S.test) {
        const all = Object.keys(WORDS).filter((k) => WORDS[k].level > 0 && k !== 'reverse'), i = Math.floor((t - S.test) / TEST_MS);
        if (i < all.length && !moving(hud)) return (S.out = word(all[i], 'TEST', { ids: [all[i]] }));
        S.test = 0;
    }
    const list = [];
    ROWS.forEach((r) => {
        const k = keyOf(r), x = reason(hud, r);
        let a = S.on[k];
        if (x !== null) {
            if (!a) a = S.on[k] = { since: t, shown: 0 };
            a.last = t; a.x = x;
            if (!a.shown && t - a.since >= (r.wait || 0)) a.shown = t;
        } else if (a && (!a.shown || t - a.last > OFF_MS || hud.setting(k) !== true)) { delete S.on[k]; a = null; }
        if (a && a.shown) list.push({ id: r.id, x: a.x, at: a.shown, level: WORDS[r.id].level });
    });
    const warm = warmUp(hud, S, t), max = list.reduce((m, a) => Math.max(m, a.level), 0), ids = list.map((a) => a.id);
    const more = { max, ids, warm: warm ? warm.k : -1 };
    const bad = list.filter((a) => a.level === 2), turn = (l) => l[Math.floor(t / TURN_MS) % l.length];
    const pick = (l) => { const a = turn(l); return word(a.id, a.x, more); };
    if (bad.length) return (S.out = pick(bad));
    if (warm && !warm.ready && isNum(warm.rpm) && warm.rpm > hud.setting('coldRpm')) return (S.out = word('coldrev', String(hud.setting('coldRpm')), Object.assign({}, more, { max: 1 })));
    const fresh = list.filter((a) => t - a.at < NEW_MS);
    if (fresh.length) return (S.out = pick(fresh));
    if (warm && warm.ready) return (S.out = word('ready', '', Object.assign({}, more, { max: 3 })));
    if (list.length && t % CYCLE_MS < CAUTION_MS * list.length) return (S.out = (() => { const a = list[Math.floor(t % CYCLE_MS / CAUTION_MS)]; return word(a.id, a.x, more); })());
    const b = base(hud);
    if (warm && b !== 'reverse') return (S.out = word('cold', warm.text, more));
    return (S.out = word(b, '', Object.assign({}, more, { max: Math.max(max, WORDS[b].level) })));
}

/** The page's test: every warning in turn, only while the car stands. */
function test(hud) {
    if (moving(hud)) return false;
    now(hud, Date.now());
    hud.evAlerts.test = Date.now();
    return true;
}
const testing = (hud) => !!(hud.evAlerts && hud.evAlerts.test);

module.exports = { moving, ROWS, keyOf, now, test, testing, volt, REST_MS };
