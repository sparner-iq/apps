'use strict';
/** The Evangelion-inspired themes' effect layers (GLSL ES 1.00), see eva.js. No textures but the word's glyph atlas. */
const HEAD = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_uv;
uniform vec2 u_size;
float cov(float d) { return clamp(0.5 - d, 0.0, 1.0); }
`;

const EVBASE = HEAD + `
uniform vec4 u_left;    // the left panel x0, y0, x1, y1
uniform vec4 u_right;   // the right panel
uniform vec4 u_rows;    // the gauge bars: x0, x1, the first one's y, the step
uniform vec4 u_fuel;    // the fuel bar: x0, x1, y, level 0..1
uniform vec4 u_barV;    // three levels 0..1, then the status word's level 0..2
uniform vec4 u_barW;    // three warnings 0 / 1, then low fuel
uniform vec3 u_acc;
uniform vec3 u_sub;
uniform vec3 u_hot;

// a box with its corners cut: distance to its edge
float cut(vec2 p, vec4 b, float k) {
    vec2 h = (b.zw - b.xy) * 0.5, q = abs(p - b.xy - h) - h;
    return max(max(q.x, q.y), (q.x + q.y + k) * 0.7071);
}
// a segmented bar
vec4 seg(vec2 p, float x0, float x1, float y, float h, float n, float lv) {
    float t = (p.x - x0) / (x1 - x0), i = floor(t * n), px = (x1 - x0) / n;
    float a = step(0.0, t) * step(t, 1.0) * cov(abs(p.y - y) - h) * step(2.0, mod(p.x - x0, px));
    return vec4(a, step(i + 0.5, lv * n), 0.0, 0.0);
}
void main() {
    vec2 p = v_uv * u_size;
    // the hex grid, faint, gone behind the rev counter
    vec2 s = vec2(64.0, 110.85), a = mod(p, s) - s * 0.5, b = mod(p + s * 0.5, s) - s * 0.5;
    vec2 g = abs(dot(a, a) < dot(b, b) ? a : b);
    float hx = max(g.x, g.x * 0.5 + g.y * 0.866);
    float far = clamp((abs(p.x - 960.0) - 260.0) / 420.0, 0.0, 1.0);
    vec3 c = u_acc * (0.012 + 0.075 * cov(31.0 - hx) * far);
    // the panels: a dark plate, a fine edge, heavier corners
    float m = p.x < 960.0 ? 0.0 : 1.0;
    vec4 bx = m < 0.5 ? u_left : u_right;
    float d = cut(p, bx, 26.0);
    vec2 mid = (bx.xy + bx.zw) * 0.5, hf = (bx.zw - bx.xy) * 0.5, e = hf - abs(p - mid);
    c = mix(c, u_acc * 0.035, cov(d));
    c = mix(c, u_acc * 0.5, cov(abs(d + 1.0) - 0.8));
    c = mix(c, u_acc, cov(abs(d + 2.0) - 2.0) * step(e.x, 58.0) * step(e.y, 58.0));
    // hazard stripes along the top of the word's panel, in the alert colour while one is on
    float top = bx.y + 14.0;
    float hz = m * cov(abs(p.y - top) - 5.0) * step(bx.x + 40.0, p.x) * step(p.x, bx.z - 40.0);
    vec3 hc = u_barV.w > 1.5 ? u_hot : u_acc;
    c = mix(c, hc * (u_barV.w > 0.5 ? 1.0 : 0.55), hz * step(10.0, mod(p.x + p.y, 20.0)));
    // the bars
    vec4 f = seg(p, u_fuel.x, u_fuel.y, u_fuel.z, 9.0, 24.0, u_fuel.w);
    vec3 fc = u_barW.w > 0.5 ? u_hot : u_sub;
    c = mix(c, fc * (0.16 + 0.84 * f.y), f.x);
    float r = floor((p.y - u_rows.z) / u_rows.w + 0.5);
    if (r > -0.5 && r < 2.5 && m > 0.5) {
        float v = r < 0.5 ? u_barV.x : r < 1.5 ? u_barV.y : u_barV.z, w = r < 0.5 ? u_barW.x : r < 1.5 ? u_barW.y : u_barW.z;
        vec4 q = seg(p, u_rows.x, u_rows.y, u_rows.z + r * u_rows.w, 3.5, 36.0, v);
        c = mix(c, (w > 0.5 ? u_hot : u_sub) * (0.16 + 0.84 * q.y), q.x);
    }
    gl_FragColor = vec4(c, 1.0);
}
`;

const EVTACH = HEAD + `
uniform vec4 u_tach;    // centre x, y, the ring's outer apothem, revs 0..1 of the scale
uniform vec4 u_cfg;     // the scale's thousands, red from, caution from (0..1)
uniform vec2 u_shift;   // the shift light's count 0..1 (its blink is not used: the ring turns red and stays red)
uniform float u_load;   // engine load 0..1: how bright the inner octagons are
uniform vec3 u_acc;
uniform vec3 u_mid;
uniform vec3 u_hot;

void main() {
    vec2 p = v_uv * u_size - u_tach.xy, q = abs(p);
    float R = u_tach.z, d = max(max(q.x, q.y), (q.x + q.y) * 0.70711);     // the octagon's distance (apothem)
    // along the ring: seven sides, clockwise from the bottom left corner; the bottom side is left open
    float a = mod(degrees(atan(p.x, -p.y)) + 157.5, 360.0), sd = floor(a / 45.0);
    float t = (sd + 0.5 + 0.5 * tan(radians(a - sd * 45.0 - 22.5)) / 0.41421) / 7.0;
    float on = step(a, 315.0), n = u_cfg.x * 8.0, W = 34.0;
    float px = 7.0 * 0.82843 * R / n;                                      // a segment's length in px
    float s = t * n, i = floor(s), fr = (s - i) * px;
    vec3 c = vec3(0.0);
    float al = 0.0;
    // the lit band
    float ring = cov(abs(d - R + W * 0.5) - W * 0.5) * step(3.0, fr) * on;
    float at = (i + 0.5) / n, full = step(0.98, u_shift.x);
    vec3 z = at > u_cfg.y ? u_hot : at > u_cfg.z ? u_mid : u_acc;
    z = mix(z, u_hot, full);
    float lit = step(at, u_tach.w), lead = lit * step(u_tach.w, at + 1.0 / n);
    vec3 rc = z * mix(at > u_cfg.y ? 0.3 : 0.15, 1.0, lit);
    rc = mix(rc, vec3(1.0), lead * 0.65);
    c = mix(c, rc, ring); al = max(al, ring);
    // a fine line outside it, a longer tick at every thousand
    float k = abs(fract(t * u_cfg.x + 0.5) - 0.5) * 8.0 * px;
    float o = max(cov(abs(d - R - 7.0) - 0.8) * 0.7, cov(k - 1.5) * step(R, d) * step(d, R + 13.0)) * on;
    c = mix(c, at > u_cfg.y ? u_hot : u_acc, o); al = max(al, o);
    // the inner octagons (the light barrier), spreading out and brightening with the load
    if (d < R - W - 8.0) {
        float r = d / (R - W - 8.0), ln = cov(abs(mod(d, 26.0) - 13.0) - 0.8);
        ln *= 1.0 - step(q.x, 160.0) * step(abs(p.y - 138.0), 26.0);          // not through the synchro rate
        float v = ln * smoothstep(0.62, 1.0, r) * (0.10 + 0.55 * u_load) + 0.05 * u_load * r * r;
        v += cov(abs(d - R + W + 10.0) - 1.0) * 0.6;
        c = mix(u_acc, u_hot, full) * v; al = 1.0;
    }
    gl_FragColor = vec4(c, al);
}
`;

const EVWORD = HEAD + `
uniform sampler2D u_font;
uniform vec4 u_atlas;   // columns, rows, cell w, cell h
uniform vec4 u_new;     // the word's four glyphs
uniform vec4 u_old;     // the one before's (-1: none)
uniform vec2 u_st;      // the change from old to new 0..1, brightness 0..1
uniform vec3 u_colN;
uniform vec3 u_colO;

void main() {
    float x = v_uv.x * 4.0, i = floor(x), t = u_st.x;
    // the new word comes in from the left, character after character
    float k = clamp(t * 2.5 - v_uv.x * 1.5, 0.0, 1.0);
    vec4 w = k < 0.5 ? u_old : u_new;
    float g = i < 0.5 ? w.x : i < 1.5 ? w.y : i < 2.5 ? w.z : w.w;
    float al = 0.0;
    if (g > -0.5) {
        vec2 cell = vec2(mod(g, u_atlas.x), floor(g / u_atlas.x));
        al = texture2D(u_font, (cell + vec2(fract(x), v_uv.y)) / u_atlas.xy).r;
    }
    al *= abs(k - 0.5) * 2.0;
    vec3 c = k < 0.5 ? u_colO : u_colN;
    c *= u_st.y * (1.0 - 0.12 * step(3.0, mod(v_uv.y * u_size.y, 4.0)));     // faint scan lines
    gl_FragColor = vec4(c, al);
}
`;
module.exports = { evbase: EVBASE, evtach: EVTACH, evword: EVWORD };
