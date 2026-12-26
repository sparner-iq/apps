'use strict';
/**
 * Takumi's layers (GLSL ES 1.00), see takumi.js: the backdrop, the stage beside the dial (Sport's and Eco's graphics), the
 * dial that moves, and the start screen. Positions are display pixels (1920 x 720). u_look: how far the theme is in Sport
 * and in Eco (0..1 each, eased by takumi.js).
 */
const HEAD = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_uv;
uniform vec2 u_size;
uniform vec2 u_org;     // the layer's top left corner on the display
uniform vec4 u_look;    // Sport 0..1, Eco 0..1, the engine's load 0..1, not used
float cov(float d) { return clamp(0.5 - d, 0.0, 1.0); }
const vec3 ICE = vec3(0.62, 0.74, 0.88);
const vec3 RED = vec3(0.93, 0.10, 0.06);
const vec3 TEAL = vec3(0.10, 0.86, 0.66);
const vec3 AMBER = vec3(1.0, 0.62, 0.04);
vec3 accent() { return mix(mix(ICE, RED, u_look.x), TEAL, u_look.y); }
`;

const TKBASE = HEAD + `
uniform vec4 u_pos;     // the dial: centre x, y, radius
uniform vec4 u_cols;    // the outer columns: left x0, x1, right x0, x1
uniform vec4 u_bars;    // water, oil, battery, fuel 0..1
uniform vec4 u_warn;    // the same four: 1 in warning
uniform vec4 u_rows;    // the left bars' first y, step, the fuel bar's y
uniform vec4 u_hole;    // the map's window x, y, w, h (w 0: none)
uniform float u_win;    // the stage shows the map: 1 left of the dial, 2 right of it
uniform vec3 u_turn;    // the indicators: left, right 0 / 1, the flash 0..1
uniform vec4 u_gap;     // BMW's bottom strip: the warning lights' place, then the gear letter's, never drawn over
vec3 bar(vec3 c, vec2 p, float x0, float x1, float y, float v, float w) {
    float t = (p.x - x0) / (x1 - x0), a = step(0.0, t) * step(t, 1.0) * cov(abs(p.y - y) - 2.5);
    vec3 k = mix(mix(vec3(0.86, 0.89, 0.93), accent(), 0.35), RED, w);
    c = mix(c, k * (0.13 + 0.87 * step(t, v)), a);
    return c + k * step(0.0, t) * step(t, 1.0) * exp(-abs(t - v) * 26.0 - abs(p.y - y) * 0.28) * 0.5 * step(0.004, v);
}
void main() {
    vec2 p = v_uv * u_size;
    vec3 ac = accent(), c = vec3(0.0);
    float dx = abs(p.x - u_pos.x);
    // the wings: two fine metal lines out from the dial to the columns, bending towards it
    float bend = 34.0 * exp(-max(0.0, dx - 215.0) / 60.0), out_ = smoothstep(150.0, 260.0, dx) * smoothstep(110.0, 260.0, p.x) * (1.0 - smoothstep(1660.0, 1810.0, p.x));
    float y0 = 172.0 + bend, y1 = 604.0 - bend, near = exp(-max(0.0, dx - 220.0) / 260.0);
    float ln = max(cov(abs(p.y - y0) - 0.7), cov(abs(p.y - y1) - 0.7));
    c += mix(vec3(0.30, 0.32, 0.35), ac, 0.25 + 0.6 * near) * ln * out_ * (0.45 + 0.75 * near);
    // the indicators: amber light runs out along the wings on that side
    float tl = p.x < u_pos.x ? u_turn.x : u_turn.y, f = u_turn.z, fr = 200.0 + f * 1100.0;
    float run = step(dx, fr) * exp(-max(0.0, fr - dx) / 420.0) * (1.0 - smoothstep(0.75, 1.0, f)) * tl * step(200.0, dx);
    float near_y = min(abs(p.y - y0), abs(p.y - y1));
    c += AMBER * run * (exp(-near_y * 0.10) * 0.75 + cov(near_y - 1.6)) * smoothstep(90.0, 200.0, p.x) * (1.0 - smoothstep(1720.0, 1830.0, p.x));
    // the columns' bars
    c = bar(c, p, u_cols.x, u_cols.y, u_rows.x, u_bars.x, u_warn.x);
    c = bar(c, p, u_cols.x, u_cols.y, u_rows.x + u_rows.y, u_bars.y, u_warn.y);
    c = bar(c, p, u_cols.x, u_cols.y, u_rows.x + 2.0 * u_rows.y, u_bars.z, u_warn.z);
    c = bar(c, p, u_cols.z, u_cols.w, u_rows.z, u_bars.w, u_warn.w);
    // the map lies on the stage beside the dial, its edges melting into the black
    float al = 1.0;
    if (u_hole.z > 0.0 && u_win > 0.5) {
        vec2 q = (p - u_hole.xy), e = u_hole.zw - q;
        float o = u_win < 1.5 ? q.x : e.x, n = u_win < 1.5 ? e.x : q.x;     // to the outer edge, and to the one under the dial
        float m = smoothstep(0.0, 110.0, o) * smoothstep(0.0, 95.0, n) * smoothstep(0.0, 60.0, q.y) * smoothstep(0.0, 60.0, e.y);
        al = 1.0 - 0.94 * m;                                    // a breath of the theme's black stays over it
        c = mix(c, ac * 0.05, m);
    }
    al *= 1.0 - step(660.0, p.y) * max(step(u_gap.x, p.x) * step(p.x, u_gap.y), step(u_gap.z, p.x) * step(p.x, u_gap.w));
    gl_FragColor = vec4(c, al);
}
`;

const TKSTAGE = HEAD + `
uniform vec2 u_view;    // what the stage shows: 1 Sport, 2 Eco (0: nothing), not used
uniform vec4 u_g;       // the G ball x, y (-1..1 of the range), its strongest so far, not used
uniform vec4 u_bars;    // boost, power, torque 0..1, the run timer's 0..1
uniform vec4 u_eco;     // the score 0..1, the flow's phase, coasting 0..1, hard on the pedal 0..1
float leafWidth(float t) { return 0.36 * pow(max(0.0, sin(3.14159 * pow(clamp(t, 0.0, 1.0), 0.78))), 0.82); }
void main() {
    vec2 p = v_uv * u_size + u_org;
    vec3 c = vec3(0.0);
    float al;
    if (u_view.x > 0.5 && u_view.x < 1.5) {
        // Sport: the G ball
        vec2 q = p - vec2(540.0, 376.0);
        float r = length(q), R = 126.0;
        c = vec3(0.045) * cov(r - R) * (1.0 - r / R * 0.6);
        c += vec3(0.75) * cov(abs(r - R) - 1.1) + vec3(0.30) * cov(abs(r - R * 0.5) - 0.6);
        c += vec3(0.20) * cov(min(abs(q.x), abs(q.y)) - 0.5) * step(r, R) * step(10.0, r);
        c += vec3(0.55) * cov(min(abs(q.x), abs(q.y)) - 0.9) * step(r, R + 9.0) * step(R - 9.0, r);
        c += RED * cov(abs(r - R * u_g.z) - 1.0) * 0.75 * step(0.05, u_g.z);
        vec2 b = q - u_g.xy * R;
        float bl = length(b), along = clamp(dot(q, u_g.xy) / max(0.0001, dot(u_g.xy, u_g.xy) * R), 0.0, 1.0);
        c += RED * 0.45 * exp(-length(q - u_g.xy * R * along) * 0.16) * along;                 // a streak from the middle to the ball
        c = mix(c, mix(RED, vec3(1.0, 0.75, 0.7), exp(-length(b + 3.0) * 0.22)), cov(bl - 12.0));
        c += RED * exp(-max(0.0, bl - 12.0) * 0.12) * 0.5;
        // the four rows' bars, cut on the slant
        float i = floor((p.y - 216.0) / 96.0), y = 216.0 + i * 96.0 + 48.0, t = (p.x + (p.y - y) * 0.5 - 720.0) / 280.0;
        if (i > -0.5 && i < 3.5) {
            float v = i < 0.5 ? u_bars.x : i < 1.5 ? u_bars.y : i < 2.5 ? u_bars.z : u_bars.w;
            float a = step(0.0, t) * step(t, 1.0) * cov(abs(p.y - y) - 4.0) * step(1.8, mod(t * 280.0, 10.0));
            c = mix(c, mix(vec3(0.95), RED, smoothstep(0.55, 0.95, t)) * (0.13 + 0.87 * step(t, v)), a);
        }
    } else if (u_view.x > 1.5) {
        // Eco: a leaf that fills with light as you drive gently; the wind runs past it
        vec3 hi = mix(mix(TEAL, vec3(0.45, 0.95, 0.35), 0.35), AMBER, min(1.0, u_eco.w * 1.3)), co = mix(hi, vec3(0.35, 0.75, 1.0), u_eco.z * 0.75);
        float fl = u_eco.y;
        // the wind: ribbons from the dial, over the leaf, calm while the foot is light
        float wind = 0.0;
        for (int i = 0; i < 5; i++) {
            float k = float(i), ph = k * 1.7;
            float yy = 250.0 + k * 62.0 + sin(p.x * 0.0085 + ph + fl * 6.2832) * (16.0 + 22.0 * u_eco.w) - 40.0 * exp(-pow((p.x - 1075.0) / 120.0, 2.0)) * (2.0 - k) * 0.6;
            float dash = fract(p.x / 520.0 - fl * (2.0 + mod(k, 3.0)) + k * 0.37);
            wind += exp(-abs(p.y - yy) * 0.75) * smoothstep(0.35, 0.95, dash) * step(dash, 0.985);
        }
        c += co * wind * (0.55 + 0.45 * u_eco.z) * smoothstep(890.0, 960.0, p.x) * (1.0 - smoothstep(1180.0, 1262.0, p.x));
        // the leaf, leaning to the right: x along it 0..1 from the stem, y across
        vec2 q = p - vec2(995.0, 520.0);
        vec2 ax = vec2(0.5150, -0.8572), l = vec2(dot(q, ax), dot(q, vec2(-ax.y, ax.x))) / 316.0;
        l.y += 0.05 * sin(l.x * 3.14159);                                                      // the midrib bends a little
        float w = leafWidth(l.x), in_ = step(0.0, l.x) * step(l.x, 1.0), d = (abs(l.y) - w) * 316.0;
        float body = cov(d) * in_, lit = smoothstep(u_eco.x + 0.03, u_eco.x - 0.05, l.x - abs(l.y) * 0.45);
        float vein = abs(fract((l.x - abs(l.y) * 0.85) * 7.0) - 0.5) * 45.0;                    // the side veins, forward and out
        float vn = max(cov(vein - 0.9) * step(0.02, l.x) * step(l.x, 0.95), cov(abs(l.y) * 316.0 - 1.5));
        float pulse = smoothstep(0.80, 1.0, fract((l.x - abs(l.y) * 0.85) * 1.0 + abs(l.y) * 1.3 - fl * 3.0));
        c *= 1.0 - 0.80 * body;
        c += co * body * (0.055 + lit * (0.20 + 0.16 * (1.0 - abs(l.y) / max(0.02, w))));
        c += co * body * vn * (0.16 + lit * (0.55 + 0.9 * pulse));
        c += co * cov(abs(d) - 1.3) * in_ * (0.35 + 0.65 * lit);
        c += co * exp(-max(0.0, d) * 0.05) * in_ * (1.0 - body) * 0.20 * lit * (0.5 + 0.8 * u_eco.z);
        c += co * cov(abs(l.y) * 316.0 - 2.0) * step(-0.17, l.x) * step(l.x, 0.0) * 0.8;       // the stem
        // the score's bar beside the texts
        float t = (p.x - 1250.0) / 262.0;
        c += mix(hi * 0.13, hi, step(t, u_eco.x)) * step(0.0, t) * step(t, 1.0) * cov(abs(p.y - 360.0) - 2.5);
    }
    // only the light itself: the wings behind stay
    al = min(1.0, max(c.r, max(c.g, c.b)));
    gl_FragColor = vec4(c / max(al, 0.001), al);
}
`;

const TKTACH = HEAD + `
uniform sampler2D u_pic;    // the dial's characters (tools/gen_takumi.py): big digits, the scale's numbers, words
uniform vec4 u_pos;     // the dial: centre x, y, radius, how far its face has turned white 0..1
uniform vec4 u_rev;     // the revs 0..1 of the scale, where the needle's afterimage ends, the change of colour's light, not used
uniform vec4 u_cfg;     // the scale's thousands, red from 0..1, the first number's angle, the scale's sweep (degrees, 0 at the top)
uniform vec4 u_gear;    // the gear's two characters (-1: none), the unit's word, the mode's word
uniform vec4 u_spd;     // the speed's three digits (-1: none), how many
uniform vec2 u_open;    // the stage: how far it is uncovered 0..1, 1 while there is something on it
uniform vec2 u_shift;   // the shift light's count 0..1 (its blink is not used)

float pic(vec2 a) { return texture2D(u_pic, a / vec2(1024.0, 328.0)).r; }
void main() {
    vec2 P = v_uv * u_size + u_org, p = P - u_pos.xy;
    float r = length(p), R = u_pos.z;
    if (r > R + 1.0) {
        // outside: the dial's shadow, and the cover over the stage, drawn back from the dial outwards
        float far = (r - R) / 560.0, bend = 34.0 * exp(-max(0.0, abs(p.x) - 215.0) / 60.0);      // between the wings (tkbase)
        float veil = u_open.y * (1.0 - smoothstep(0.0, 1.0, u_open.x * 2.0 - far)) * step(177.0 + bend, P.y) * step(P.y, 599.0 - bend);
        float sh = 0.85 * exp(-(r - R) / 26.0);
        vec3 g = accent() * 0.30 * exp(-(r - R) / 9.0) * (0.35 + 0.65 * u_look.z);
        float a = max(veil, sh);
        gl_FragColor = vec4(g / max(a, 0.01) * a, a);
        return;
    }
    float s = u_look.x, eco = u_look.y, rad = 0.0174533, a = degrees(atan(p.x, -p.y));
    float F = R - 17.0, wv = u_pos.w * 1.12, wf = cov((r / F - wv) * 60.0) * step(0.001, u_pos.w);   // the white spreads from the middle
    float red = smoothstep(0.55, 1.0, u_shift.x);
    // the face
    vec3 blk = vec3(0.012, 0.013, 0.016) + vec3(0.050, 0.054, 0.062) * smoothstep(0.55, 1.0, r / F) * (0.55 + 0.45 * sin((a + 60.0) * rad));
    blk += RED * red * (0.10 + 0.45 * smoothstep(0.35, 1.0, r / F)) + accent() * 0.05 * eco * smoothstep(0.4, 1.0, r / F);
    vec3 wht = mix(vec3(0.97, 0.975, 0.98), vec3(0.74, 0.76, 0.79), pow(r / F, 5.0)) * (0.97 + 0.03 * sin((a * 2.0 + 60.0) * rad));
    wht = mix(wht, vec3(0.98, 0.20, 0.13), red * (0.30 + 0.50 * smoothstep(0.35, 1.0, r / F)));
    vec3 c = mix(blk, wht, wf), ink = mix(vec3(0.94, 0.95, 0.97), vec3(0.035, 0.037, 0.045), wf);
    // the scale
    float n = u_cfg.x, k = mod(a - u_cfg.z + 180.0 - u_cfg.w * 0.5, 360.0) - 180.0 + u_cfg.w * 0.5, t = k / u_cfg.w;   // 0..1 along it
    float on = step(-0.004, t) * step(t, 1.004), px = u_cfg.w * rad * r / n;
    float hot = smoothstep(u_cfg.y - 0.001, u_cfg.y + 0.001, t) * on;
    vec3 rd = mix(RED, vec3(0.42, 0.0, 0.0), red * wf), mk = mix(ink, rd, hot);                 // darker once the face itself is red
    c = mix(c, rd * mix(0.85, 1.0, wf), hot * cov(abs(r - F + 7.0 + 2.0 * s) - 5.0 - 2.0 * s) * step(t, 1.0));                 // the red zone
    c = mix(c, TEAL * (0.45 + 0.55 * step(t, u_rev.x)), eco * on * step(0.0, t) * step(t * n, 2.5) * cov(abs(r - F + 7.0) - 5.0));   // Eco's zone
    float mn = abs(fract(t * n * 5.0 + 0.5) - 0.5) * px / 5.0, mj = abs(fract(t * n + 0.5) - 0.5) * px;
    c = mix(c, mk, on * 0.60 * cov(mn - 0.8) * step(r, F - 3.0) * step(F - 15.0, r));
    c = mix(c, mk, on * cov(mj - 1.7 - 1.0 * s) * step(r, F - 3.0) * step(F - 27.0, r));
    float i = clamp(floor(t * n + 0.5), 0.0, n), ia = (u_cfg.z + i / n * u_cfg.w) * rad, sc = mix(0.86, 1.06, s);
    vec2 q = (p - (F - 57.0) * vec2(sin(ia), -cos(ia))) / sc;
    if (abs(q.x) < 27.0 && abs(q.y) < 31.0) c = mix(c, mix(ink, rd, step(u_cfg.y - 0.001, i / n)), pic(vec2(i * 56.0 + 28.0 + q.x, 152.0 + q.y)));
    // the needle, its light and its afterimage
    float H = 116.0, na = (u_cfg.z + u_rev.x * u_cfg.w) * rad;
    vec2 nd = vec2(sin(na), -cos(na));
    float al = dot(p, nd), pe = abs(dot(p, vec2(-nd.y, nd.x))), rr = step(H, r) * step(r, F - 4.0);
    vec3 nc = mix(mix(vec3(1.0, 0.16, 0.08), vec3(0.90, 0.05, 0.03), wf), vec3(0.35, 1.0, 0.82), eco * (1.0 - wf));
    float bk = (u_rev.x - t) * u_cfg.w, tr = max(0.5, (u_rev.x - u_rev.y) * u_cfg.w);
    float glow = step(0.0, bk) * step(-0.01, t) * (exp(-bk / 9.0) * (0.16 + 0.22 * u_look.z) + 0.40 * step(bk, tr) * (1.0 - bk / tr) * smoothstep(1.0, 8.0, tr));
    c = mix(c, nc, clamp(glow, 0.0, 0.8) * rr * smoothstep(H, F, r));
    c += nc * exp(-pe * 0.16) * 0.35 * rr * step(0.0, al) * (1.0 - wf);
    c = mix(c, vec3(0.0), 0.28 * wf * rr * step(0.0, al) * exp(-abs(dot(p - vec2(3.0, 5.0), vec2(-nd.y, nd.x))) * 0.35));
    c = mix(c, mix(nc, vec3(1.0), 0.35 * cov(pe - 0.6) * (1.0 - wf)), rr * step(0.0, al) * cov(pe - mix(4.6, 1.6, (r - H) / (F - H))));
    // the middle: gear, speed, unit, drive mode
    if (r < H + 2.0) {
        vec3 hb = mix(mix(vec3(0.030, 0.032, 0.037), vec3(0.004), r / H) + RED * red * 0.16, mix(vec3(0.99), vec3(0.90, 0.91, 0.925), r / H) - vec3(0.0, 0.22, 0.24) * red, wf);
        c = mix(c, hb, cov(r - H));
        c = mix(c, mix(mix(accent(), vec3(0.8), 0.5), vec3(0.45, 0.46, 0.48), wf), cov(abs(r - H) - 1.0));
        vec2 g = p - vec2(0.0, -73.0);
        float two = step(0.0, u_gear.y), gi = two > 0.5 ? step(0.0, g.x) : 0.0, gs = 0.70;
        vec2 gb = abs(g) - vec2(21.0 + 13.0 * two, 23.0);
        c = mix(c, mix(ink, RED, step(0.98, u_shift.x)), cov(abs(max(max(gb.x, gb.y), (gb.x + gb.y + 7.0) * 0.7071)) - 1.0) * 0.75);
        vec2 gq = vec2(g.x - two * (gi * 28.0 - 14.0), g.y) / gs;
        float gc = gi > 0.5 ? u_gear.y : u_gear.x;
        if (abs(gq.x) < 28.0 && abs(gq.y) < 32.0 && gc > -0.5) c = mix(c, ink, pic(vec2(gc * 56.0 + 28.0 + gq.x, 152.0 + gq.y)));
        vec2 v = vec2(p.x, p.y + 1.0) / 0.74;
        float vi = floor(v.x / 69.0 + u_spd.w * 0.5), vc = vi < 0.5 ? u_spd.x : vi < 1.5 ? u_spd.y : u_spd.z, vx = v.x - (vi + 0.5 - u_spd.w * 0.5) * 69.0;
        if (vi > -0.5 && vi < u_spd.w - 0.5 && abs(v.y) < 60.0) c = mix(c, ink, pic(vec2(vc * 84.0 + 42.0 + vx, 60.0 + v.y)));
        // the unit under the speed, the drive mode under that
        float row = step(66.0, p.y), wd = row > 0.5 ? u_gear.w : u_gear.z;
        vec2 wq = vec2(p.x, p.y - mix(54.0, 81.0, row)) / mix(0.72, 0.66, row);
        if (abs(wq.x) < 160.0 && abs(wq.y) < 18.0 && wd > -0.5)
            c = mix(c, mix(ink * 0.85 + 0.15 * wf, mix(accent(), RED, wf), row), pic(vec2(mod(wd, 3.0) * 341.0 + 170.0 + wq.x, 202.0 + floor(wd / 3.0) * 36.0 + wq.y)));
    }
    // the light at the edge of the spreading colour
    c += vec3(1.0, 0.95, 0.9) * exp(-abs(r / F - wv) * 22.0) * u_rev.z * step(r, F);
    // the metal ring; its shine rolls as the dial moves
    float roll = a * rad + (u_pos.x - 960.0) / R, m = r - F;
    float shine = 0.30 + 0.38 * pow(0.5 + 0.5 * cos(roll * 2.0 + 0.9), 3.0) + 0.32 * pow(0.5 + 0.5 * cos(roll - 0.5), 18.0) + 0.22 * pow(0.5 + 0.5 * cos(roll + 2.4), 24.0);
    float bev = smoothstep(0.0, 4.0, m) * (0.62 + 0.38 * smoothstep(13.0, 5.0, m));
    vec3 mt = vec3(0.86, 0.89, 0.93) * shine * bev;
    mt = mix(mt, accent() * (0.75 + 0.6 * u_look.z), cov(abs(m - 2.0) - 1.2) * max(max(s, eco), 0.35));
    c = mix(c, mt, cov(-m));
    gl_FragColor = vec4(c, cov(r - R));
}
`;

const TKSPLASH = HEAD + `
uniform sampler2D u_pic;    // the logo's white parts, under them its red ones
uniform float u_gear;       // 1: BMW's gear letter stays uncovered
uniform vec4 u_box;         // where the logo goes: x, y, w, h
uniform float u_time;       // seconds since the layer was made, kept by cluster-render
uniform float u_at;         // u_time as it starts to play (9999: not yet)
uniform float u_t;          // the seconds played as eva.js counts them, a little behind
uniform vec3 u_acc;
void main() {
    vec2 p = v_uv * u_size, o = p - vec2(960.0, 408.0), q = (p - u_box.xy) / u_box.zw;
    float t = max(u_t, u_time - u_at), r = length(o), R = 249.0, F = 232.0, a = degrees(atan(o.x, -o.y));
    vec3 red = vec3(0.969, 0.216, 0.094), c = vec3(0.0);
    // the dial's ring is drawn by a point of light, once round from the bottom left; its ticks wake up behind it
    float k = mod(a + 135.0, 360.0), e = smoothstep(0.10, 1.00, t) * 372.0, done = step(k, e);
    float head = exp(-max(0.0, e - k) / 26.0) * done * (1.0 - smoothstep(1.0, 1.3, t));
    float back = 1.0 - 0.78 * smoothstep(1.0, 1.35, t) * (1.0 - smoothstep(2.35, 2.6, t));         // quieter behind the logo
    float roll = a * 0.0174533, shine = 0.30 + 0.38 * pow(0.5 + 0.5 * cos(roll * 2.0 + 0.9), 3.0) + 0.32 * pow(0.5 + 0.5 * cos(roll - 0.5), 18.0);
    c += vec3(0.86, 0.89, 0.93) * shine * cov(abs(r - 240.5) - 8.5) * done * back;
    c += mix(u_acc, vec3(1.0), 0.6) * head * (cov(abs(r - 240.5) - 8.5) + 0.55 * exp(-abs(r - 240.5) * 0.07));
    float tk = abs(fract(k / 33.75 + 0.5) - 0.5) * 33.75 * 0.0174533 * r, tm = abs(fract(k / 6.75 + 0.5) - 0.5) * 6.75 * 0.0174533 * r;
    c += vec3(0.8) * done * step(k, 271.0) * max(cov(tk - 1.7) * step(F - 27.0, r), 0.5 * cov(tm - 0.8) * step(F - 15.0, r)) * step(r, F - 3.0) * back;
    // the needle sweeps up as the logo is wiped in behind it, left to right
    float w = (t - 0.75) / 0.85, wx = mix(-0.08, 1.12, clamp(w, 0.0, 1.0)), sl = q.x - (q.y - 0.5) * 0.12;
    float in_ = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0), show = smoothstep(0.0, 0.02, wx - sl) * step(0.0, w);
    vec2 u = clamp(q, 0.0, 1.0);
    float wh = texture2D(u_pic, vec2(u.x, u.y * 0.496)).r * in_ * show, rd = texture2D(u_pic, vec2(u.x, 0.504 + u.y * 0.496)).r * in_ * show;
    float band = smoothstep(0.62, 0.30, abs(q.y - 0.5)) * smoothstep(-0.10, 0.02, q.x) * smoothstep(1.10, 0.98, q.x);
    c *= 1.0 - 0.55 * band * step(0.0, w) * clamp(w, 0.0, 1.0);
    // out: the logo's metal dims as the dial opens
    float gone = smoothstep(2.50, 2.90, t);
    // brushed metal with a shine that passes over it
    float gl = exp(-abs(sl - (t - 1.55) / 0.75) * 9.0) * step(1.4, t);
    vec3 mt = mix(vec3(0.80, 0.82, 0.86), vec3(1.0), 0.5 + 0.5 * sin(q.y * 9.0 + 0.6)) + 0.35 * gl;
    c = mix(c, mt, wh * (1.0 - gone));
    c = mix(c, red + vec3(0.6, 0.45, 0.4) * gl, rd * (1.0 - gone));
    c += mix(red, vec3(1.0), 0.35) * exp(-abs(sl - wx) * 85.0) * band * step(0.0, w) * step(w, 1.05) * 1.1;
    // it opens over the cluster from the ring outwards and inwards, the ring itself last
    float d = abs(r - 240.5), op = (t - 2.60) / 0.72;
    float al = 1.0 - smoothstep(0.0, 1.0, op * 1.7 - (r < F ? 1.0 - r / F : min(1.0, d / 800.0)) * 0.7);
    al = clamp(al, 0.0, 1.0);
    c += mix(u_acc, vec3(1.0), 0.4) * exp(-d * 0.05) * 0.8 * smoothstep(2.35, 2.62, t) * (1.0 - smoothstep(2.62, 3.2, t));
    // BMW's warning lights in the bottom strip are never covered, its gear letter only when asked to
    al *= 1.0 - step(660.0, p.y) * max(step(1388.0, p.x) * step(p.x, 1456.0) * u_gear, step(503.0, p.x) * step(p.x, 692.0));
    gl_FragColor = vec4(c, al);
}
`;
module.exports = { tkbase: TKBASE, tkstage: TKSTAGE, tktach: TKTACH, tksplash: TKSPLASH };
