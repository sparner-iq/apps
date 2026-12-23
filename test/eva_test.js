'use strict';
// node test/eva_test.js: the status word follows the car's state, and every layout fits its rules
const assert = require('assert'), fs = require('fs'), path = require('path');
const eva = require('../shared/eva'), { WORDS, letters, MAP } = require('../shared/eva_words');
const hud = (o) => ({
    driveMode: o.mode, _overLimit: (id) => (o.over === id ? id : null), car: { data: () => ({ stage: o.stage || 'D' }) },
    _raw: (k) => (k === 'fuel' ? (o.fuel === undefined ? 0.5 : o.fuel) : k === 'oil' ? (o.oil === undefined ? 95 : o.oil) : null),
});
[[{}, 'comfort'], [{ mode: 'sport' }, 'sport'], [{ mode: 'eco' }, 'eco'], [{ stage: 'P' }, 'park'], [{ stage: 'N' }, 'neutral'], [{ stage: 'R' }, 'reverse'],
    [{ oil: 40 }, 'cold'], [{ fuel: 0.05, oil: 40 }, 'fuel'], [{ fuel: null, oil: null }, 'comfort'], [{ over: 'oil', stage: 'P' }, 'hot'], [{ over: 'coolant' }, 'hot'],
].forEach(([o, want]) => assert.strictEqual(eva.wordId(hud(o)), want, JSON.stringify(o)));
const app = path.join(__dirname, '..', 'apps', 'sparner_cluster_themes', 'hud');
const font = JSON.parse(fs.readFileSync(path.join(app, 'fonts', 'ev_word.json'), 'utf8'));
Object.keys(WORDS).forEach((id) => {
    assert.strictEqual(WORDS[id].jp.length, 4, id);
    letters(id).forEach((l, i) => { assert.ok(font.glyphs[l], id); assert.strictEqual(MAP[l], WORDS[id].jp[i]); });
});
// breathing: never a hard blink (at most a small step between two ticks), and "still" holds one brightness
const run = (motion, id) => {
    const sent = [], h = Object.assign(hud(id === 'hot' ? { over: 'oil' } : {}), { theme: eva.themes.magi, setting: () => motion });
    const x = { w: { type: 'evword' }, ref: 1, atlas: { chars: Object.keys(MAP) }, c: { uniform: (r, n, v) => { if (n === 'u_st') sent.push(v[1]); } } };
    for (let t = 0; t < 12000; t += 50) eva.update(h, x, 1000 + t, false);
    return sent;
};
['comfort', 'hot'].forEach((id) => {
    const s = run('soft', id);
    assert.ok(Math.min.apply(null, s) >= 0.38, 'too dark');
    s.slice(1).forEach((v, i) => assert.ok(Math.abs(v - s[i]) < 0.12, id + ' jumps'));
    assert.deepStrictEqual(run('still', id), [1]);
});
console.log('eva_test: ok');
