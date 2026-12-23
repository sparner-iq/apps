'use strict';
/**
 * What is quickest to change in the Evangelion-inspired themes: the colours and the status words.
 * After changing a word's characters run tools/bake_fonts.py: the word font holds only the characters used here.
 */

// each theme's colours: fg numbers, dim labels, accent frames and rev band, sub the gauge bars, mid caution, hot alert
const ERAS = {
    magi: { name: 'MAGI', fg: [255, 176, 72], dim: [196, 122, 48], accent: [255, 128, 16], sub: [84, 226, 150], mid: [255, 214, 40], hot: [255, 40, 24], gear: [255, 140, 24] },
    unit01: { name: 'Unit-01', fg: [206, 255, 150], dim: [158, 128, 226], accent: [140, 84, 250], sub: [120, 246, 70], mid: [255, 150, 30], hot: [255, 40, 40], gear: [142, 250, 84] },
    unit00: { name: 'Unit-00', fg: [236, 244, 255], dim: [122, 164, 214], accent: [66, 146, 255], sub: [240, 226, 130], mid: [255, 196, 50], hot: [255, 52, 40], gear: [236, 244, 255] },
    unit02: { name: 'Unit-02', fg: [255, 226, 200], dim: [214, 120, 92], accent: [240, 50, 30], sub: [255, 150, 40], mid: [255, 170, 40], hot: [255, 238, 80], gear: [255, 226, 200] },
};

// the status word: four characters, its English line, level 0 normal / 1 caution / 2 alert
const WORDS = {
    comfort: { jp: '通常運転', en: 'NORMAL OPERATION', level: 0 },
    sport: { jp: '戦闘配置', en: 'BATTLE STATIONS', level: 0 },
    eco: { jp: '節電運転', en: 'POWER SAVING', level: 0 },
    park: { jp: '出撃準備', en: 'SORTIE STANDBY', level: 0 },
    neutral: { jp: '同期解除', en: 'SYNC RELEASED', level: 0 },
    reverse: { jp: '後方注意', en: 'WATCH BEHIND', level: 1 },
    cold: { jp: '暖機運転', en: 'ENGINE WARMING UP', level: 0 },
    fuel: { jp: '活動限界', en: 'ACTIVITY LIMIT: LOW FUEL', level: 1 },
    hot: { jp: '温度異常', en: 'TEMPERATURE ALERT', level: 2 },
};

const CHARS = Array.from(new Set(Object.keys(WORDS).map((k) => WORDS[k].jp).join('').split('')));
// the engine's glyph atlas holds printable ASCII only: each character is baked under a letter, A.. then a..
const letterOf = (i) => String.fromCharCode(i < 26 ? 65 + i : 97 + i - 26);
const MAP = {};
CHARS.forEach((c, i) => { MAP[letterOf(i)] = c; });

function letters(id) { return WORDS[id].jp.split('').map((c) => letterOf(CHARS.indexOf(c))); }

module.exports = { ERAS, WORDS, MAP, letters };
if (require.main === module) console.log(JSON.stringify({ map: MAP }));     // for tools/bake_fonts.py
