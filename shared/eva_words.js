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

// the status word: four characters, its English line ({x} is filled in by eva.js), level 0 normal / 1 caution / 2 alert / 3 good news
const WORDS = {
    // what the car is doing
    comfort: { jp: '通常運転', en: 'NORMAL OPERATION', level: 0 },
    sport: { jp: '戦闘配置', en: 'BATTLE STATIONS', level: 0 },
    eco: { jp: '節電運転', en: 'POWER SAVING', level: 0 },
    park: { jp: '出撃準備', en: 'SORTIE STANDBY', level: 0 },
    neutral: { jp: '同期解除', en: 'SYNC RELEASED', level: 0 },
    reverse: { jp: '後方注意', en: 'WATCH BEHIND', level: 1 },
    boot: { jp: '起動開始', en: 'SYNCHRO START', level: 0 },
    hazard: { jp: '非常点滅', en: 'HAZARD LIGHTS', level: 1 },
    power: { jp: '全力出撃', en: 'FULL POWER', level: 0 },
    // the cold start
    cold: { jp: '暖機運転', en: 'WARMING UP {x}', level: 0 },
    ready: { jp: '準備完了', en: 'WARM: READY TO DRIVE', level: 3 },
    coldrev: { jp: '回転注意', en: 'COLD: KEEP UNDER {x}', level: 1 },
    // the warnings (eva_alerts.js)
    hot: { jp: '温度異常', en: '{x}', level: 2 },
    oilp: { jp: '油圧低下', en: 'OIL PRESSURE {x}', level: 2 },
    rev: { jp: '回転限界', en: 'REV LIMIT', level: 2 },
    tyre: { jp: '空気圧低', en: 'LOW TYRE {x}', level: 1 },
    fuel: { jp: '活動限界', en: 'LOW FUEL {x}', level: 1 },
    volt: { jp: '電圧低下', en: 'BATTERY {x}', level: 1 },
    boost: { jp: '過給異常', en: 'BOOST {x}', level: 2 },
    speed: { jp: '速度超過', en: 'OVER {x}', level: 1 },
    ice: { jp: '路面凍結', en: 'ICE POSSIBLE {x}', level: 1 },
    intake: { jp: '吸気高温', en: 'HOT INTAKE AIR {x}', level: 1 },
    rest: { jp: '休憩推奨', en: 'TIME FOR A BREAK', level: 1 },
};

const CHARS = Array.from(new Set(Object.keys(WORDS).map((k) => WORDS[k].jp).join('').split('')));
// the engine's glyph atlas holds printable ASCII only: each character is baked under one, A.. a.. 0.. (64 at most, hud.js _atlasSpaced)
const letterOf = (i) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!#$%&()*+,-./:;<=>?@[]^_{|}~'.charAt(i);
const MAP = {};
CHARS.forEach((c, i) => { MAP[letterOf(i)] = c; });

function letters(id) { return WORDS[id].jp.split('').map((c) => letterOf(CHARS.indexOf(c))); }

module.exports = { ERAS, WORDS, MAP, letters };
if (require.main === module) console.log(JSON.stringify({ map: MAP }));     // for tools/bake_fonts.py
