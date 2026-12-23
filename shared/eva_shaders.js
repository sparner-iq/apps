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
uniform vec3 u_mid;
uniform vec4 u_hole;    // the map's window (x, y, w, h; an octagon in it), w 0: none
uniform vec4 u_fx;      // not used, the wave's colour 0..3, the grid's drift 0..1, its glow
uniform float u_wave;   // the wave 0..1, -1 none (played by the renderer, eva.js play)
uniform vec2 u_st;      // the warm-up 0..1 (-1: warm), the right panel's page 0..2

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
    vec2 o = dot(a, a) < dot(b, b) ? a : b, g = abs(o), id = p - o;            // id: this cell's middle
    float hx = max(g.x, g.x * 0.5 + g.y * 0.866);
    float far = clamp((abs(p.x - 960.0) - 260.0) / 420.0, 0.0, 1.0);
    float rnd = fract(sin(dot(floor(id / 10.0 + 0.37), vec2(12.99, 78.23))) * 437.58), cell = cov(hx - 29.0);
    vec3 c = u_acc * (0.012 + 0.09 * cov(31.0 - hx) * far);
    // cells light up and fade as the grid drifts; more of them the harder the engine works
    float tw = max(0.0, sin(6.2832 * (u_fx.z + rnd))) * step(1.0 - 0.35 * u_fx.w, fract(rnd * 7.3));
    c += u_acc * 0.22 * tw * tw * cell * far * u_fx.w;
    // the wave: a ring of cells running out from the rev counter
    vec3 fc = u_fx.y < 0.5 ? u_acc : u_fx.y < 1.5 ? u_mid : u_fx.y < 2.5 ? u_hot : vec3(0.35, 1.0, 0.59);
    float wr = 1.0 - abs(length(id - vec2(960.0, 410.0)) - 200.0 - u_wave * 1000.0) / 150.0;
    c += fc * clamp(wr, 0.0, 1.0) * step(0.0, u_wave) * (1.0 - u_wave) * (0.25 + 0.5 * cell) * (0.5 + 0.5 * rnd);
    // while an alert is on: the cells at the edges stay lit in its colour
    c += u_hot * step(1.5, u_barV.w) * step(u_barV.w, 2.5) * cell * (0.1 + 0.25 * rnd) * smoothstep(700.0, 960.0, abs(id.x - 960.0));
    // the panels: a dark plate, a fine edge, heavier corners
    float m = p.x < 960.0 ? 0.0 : 1.0;
    vec4 bx = m < 0.5 ? u_left : u_right;
    float d = cut(p, bx, 26.0);
    vec2 mid = (bx.xy + bx.zw) * 0.5, hf = (bx.zw - bx.xy) * 0.5, e = hf - abs(p - mid);
    c = mix(c, u_acc * 0.035, cov(d));
    c = mix(c, u_acc * 0.5, cov(abs(d + 1.0) - 0.8));
    c = mix(c, u_acc, cov(abs(d + 2.0) - 2.0) * step(e.x, 58.0) * step(e.y, 58.0));
    // hazard stripes along the top of the word's panel, in the warning's colour while one is on (they drift then); while the
    // engine warms up the same strip fills up with it
    float hz = m * cov(abs(p.y - bx.y - 14.0) - 5.0) * step(bx.x + 40.0, p.x) * step(p.x, bx.z - 40.0), lv = u_barV.w;
    vec3 hc = lv > 2.5 ? vec3(0.35, 1.0, 0.59) : lv > 1.5 ? u_hot : lv > 0.5 ? u_mid : u_acc;
    float run = step(0.5, lv) * step(lv, 2.5) * u_fx.z * 160.0, st = step(10.0, mod(p.x + p.y - run, 20.0));
    float amt = lv > 0.5 ? 1.0 : 0.55;
    if (u_st.x > -0.5 && lv < 0.5) { st = 1.0; hc = u_mid; amt = p.x < mix(bx.x + 40.0, bx.z - 40.0, u_st.x) ? 1.0 : 0.18; }
    c = mix(c, hc * amt, hz * st);
    // the page shown of the three, at the panel's foot
    vec2 dq = p - vec2((bx.x + bx.z) * 0.5, bx.w - 13.0);
    float di = floor(dq.x / 26.0 + 0.5);
    c = mix(c, u_acc * (abs(di + 1.0 - u_st.y) < 0.5 ? 1.0 : 0.25), m * step(abs(di), 1.5) * cov(abs(dq.x - di * 26.0) - 9.0) * cov(abs(dq.y) - 1.5));
    // the bars
    vec4 f = seg(p, u_fuel.x, u_fuel.y, u_fuel.z, 9.0, 24.0, u_fuel.w);
    vec3 uc = u_barW.w > 0.5 ? u_mid : u_sub;
    c = mix(c, uc * (0.16 + 0.84 * f.y), f.x);
    float r = floor((p.y - u_rows.z) / u_rows.w + 0.5);
    if (r > -0.5 && r < 2.5 && m > 0.5) {
        float v = r < 0.5 ? u_barV.x : r < 1.5 ? u_barV.y : u_barV.z, w = r < 0.5 ? u_barW.x : r < 1.5 ? u_barW.y : u_barW.z;
        vec4 q = seg(p, u_rows.x, u_rows.y, u_rows.z + r * u_rows.w, 3.5, 36.0, v);
        c = mix(c, (w > 0.5 ? u_hot : u_sub) * (0.16 + 0.84 * q.y), q.x);
    }
    // the map's window
    vec2 hq = abs(p - u_hole.xy - u_hole.zw * 0.5);
    float al = u_hole.z > 0.0 ? 1.0 - cov(max(max(hq.x, hq.y), (hq.x + hq.y) * 0.70711) - u_hole.z * 0.5) : 1.0;
    gl_FragColor = vec4(c, al);
}
`;

const EVTACH = HEAD + `
uniform vec4 u_tach;    // centre x, y, the ring's outer apothem, revs 0..1 of the scale
uniform vec4 u_cfg;     // the scale's thousands, red from, caution from (0..1)
uniform vec2 u_shift;   // the shift light's count 0..1 (its blink is not used: the ring turns red and stays red)
uniform float u_load;   // engine load 0..1: how bright the inner octagons are
uniform float u_rip;    // the ripple 0..1 of a gear change, -1 none (played by the renderer, eva.js play)
uniform float u_sweep;  // the start's rev sweep 0..1 (the same)
uniform vec4 u_fx;      // not used, a map shows inside 0 / 1, the last pull's peak, its brightness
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
    float rv = max(u_tach.w, u_sweep);
    vec3 c = vec3(0.0);
    float al = 0.0;
    // the lit band
    float ring = cov(abs(d - R + W * 0.5) - W * 0.5) * step(3.0, fr) * on;
    float at = (i + 0.5) / n, full = step(0.98, u_shift.x);
    vec3 z = at > u_cfg.y ? u_hot : at > u_cfg.z ? u_mid : u_acc;
    z = mix(z, u_hot, full);
    float lit = step(at, rv), lead = lit * step(rv, at + 1.0 / n);
    vec3 rc = z * mix(at > u_cfg.y ? 0.3 : 0.15, 1.0, lit);
    rc = mix(rc, vec3(1.0), lead * 0.65);
    // the glow round the lit part, then the band, then the last pull's peak
    float gl = lit * on * exp(-max(0.0, abs(d - R + W * 0.5) - W * 0.5) * 0.16) * (0.3 + 0.35 * u_load);
    c = z; al = gl;
    c = mix(c, rc, ring); al = max(al, ring);
    float pk = cov(abs(at - u_fx.z) * n * px - 4.0) * ring * u_fx.w;
    c = mix(c, vec3(1.0), pk);
    // a fine line outside it, a longer tick at every thousand
    float k = abs(fract(t * u_cfg.x + 0.5) - 0.5) * 8.0 * px;
    float o = max(cov(abs(d - R - 7.0) - 0.8) * 0.7, cov(k - 1.5) * step(R, d) * step(d, R + 13.0)) * on;
    c = mix(c, at > u_cfg.y ? u_hot : u_acc, o); al = max(al, o);
    // the inner octagons (the light barrier), spreading out and brightening with the load
    if (d < R - W - 8.0) {
        float r = d / (R - W - 8.0), ln = cov(abs(mod(d, 26.0) - 13.0) - 0.8), edge = cov(abs(d - R + W + 10.0) - 1.0) * 0.6;
        // a gear change sends a bright octagon outwards
        float rp = max(0.0, 1.0 - abs(r - 0.25 - 0.8 * u_rip) / 0.09) * step(0.0, u_rip) * (1.0 - u_rip);
        vec3 ic = mix(u_acc, u_hot, full);
        if (u_fx.y > 0.5) {
            // over a map: the edge, the ripple faintly and a dark foot for the gear
            float foot = smoothstep(R - 112.0, R - 94.0, p.y) * 0.82;
            c = ic * (edge + rp * 0.4) / max(0.001, max(foot, max(edge, rp * 0.4)));
            al = max(foot, max(edge, rp * 0.4));
        } else {
            ln *= 1.0 - step(q.x, 160.0) * step(abs(p.y - R + 112.0), 26.0);      // not through the synchro rate
            float v = ln * smoothstep(0.62, 1.0, r) * (0.10 + 0.55 * u_load) + 0.05 * u_load * r * r;
            c = ic * (v + edge + rp * 0.55 * (1.0 - step(q.x, 160.0) * step(abs(p.y - R + 112.0), 26.0))); al = 1.0;
        }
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
const EVSPLASH = HEAD + `
uniform sampler2D u_pic;    // the logo's white parts, under them its red ones
uniform vec4 u_box;         // where it goes: x, y, w, h
uniform float u_t;          // the time 0..1 (played by the renderer, eva.js play)
uniform vec3 u_acc;

void main() {
    vec2 p = v_uv * u_size, q = (p - u_box.xy) / u_box.zw;
    float t = u_t * 3.4;                                                   // seconds
    vec3 red = vec3(0.969, 0.216, 0.094);
    // the themes' hex grid
    vec2 s = vec2(64.0, 110.85), a = mod(p, s) - s * 0.5, b = mod(p + s * 0.5, s) - s * 0.5;
    vec2 o = dot(a, a) < dot(b, b) ? a : b, g = abs(o), id = p - o;
    float hx = max(g.x, g.x * 0.5 + g.y * 0.866), far = length(id - vec2(960.0, 360.0));
    float rnd = fract(sin(dot(floor(id / 10.0 + 0.37), vec2(12.99, 78.23))) * 437.58);
    vec3 c = u_acc * 0.10 * cov(31.0 - hx) * smoothstep(0.0, 0.6, t);
    // a red wave through the grid as the logo closes
    float wr = clamp(1.0 - abs(far - (t - 0.95) * 1300.0) / 170.0, 0.0, 1.0) * step(0.95, t);
    c += red * wr * (0.15 + 0.4 * rnd) * cov(hx - 29.0);
    // the logo: wiped in along its slant behind a bright edge, its red bars after it
    float sl = q.x + (q.y - 0.5) * -0.12, e = (t - 0.25) / 0.75 * 1.25 - 0.1;
    float in_ = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
    vec2 k = clamp(q, 0.0, 1.0);
    float wh = texture2D(u_pic, vec2(k.x, k.y * 0.496)).r * in_ * step(sl, e);
    float rd = texture2D(u_pic, vec2(k.x, 0.504 + k.y * 0.496)).r * in_ * step(sl, (t - 0.75) / 0.45 * 1.2 - 0.1);
    c *= 1.0 - 0.75 * smoothstep(0.62, 0.3, abs(q.y - 0.55)) * step(-0.05, q.x) * step(q.x, 1.05);
    float edge = exp(-abs(sl - e) * 60.0) * smoothstep(0.75, 0.35, abs(q.y - 0.5)) * step(-0.05, q.x) * step(q.x, 1.05) * step(e, 1.1);
    c = mix(c, vec3(0.98), wh);
    c = mix(c, red, rd);
    c += mix(red, vec3(1.0), wh) * edge * 0.8;
    // a glint across it
    float gt = (t - 1.35) / 0.6 * 1.4 - 0.2;
    c += vec3(0.7, 0.75, 0.9) * max(wh * 0.0, rd) * exp(-abs(sl - gt) * 18.0);
    c = mix(c, c * 0.72, wh * step(1.2, t) * (1.0 - exp(-abs(sl - gt) * 9.0)) * smoothstep(1.2, 1.35, t) * (1.0 - smoothstep(1.85, 2.05, t)));
    // it opens up over the cluster, cell by cell from the middle
    float open = (t - 2.58) / 0.8 * 1.5 - far / 1100.0 - rnd * 0.25;
    float al = 1.0 - smoothstep(0.0, 0.12, open);
    c += u_acc * smoothstep(-0.12, 0.0, open) * al * 0.6 * step(2.58, t);
    // BMW's gear and programme block and its warning lights in the bottom strip are never covered
    al *= 1.0 - step(660.0, p.y) * max(step(1214.0, p.x) * step(p.x, 1525.0), step(486.0, p.x) * step(p.x, 692.0));
    gl_FragColor = vec4(c, al);
}
`;
module.exports = { evsplash: EVSPLASH, evbase: EVBASE, evtach: EVTACH, evword: EVWORD };
