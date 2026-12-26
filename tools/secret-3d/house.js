import * as T from 'three';
// Sarle's own building at dusk. The light was calculated ray by ray beforehand and is stored in textures; here it is only looked at.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const STOPS = { door: 0, wall: 2.6, hall: 4.2, call: 6 }, TOTAL = 6.6;
// s, eye, looking at, exposure (stops): written in the building's own metres: along the front, into the depth, height
const PATH = [
  [0.0, [1.8, -12.2, 1.35], [1.8, 0, 2.85], 1.30],
  [0.9, [1.8, -7.0, 1.50], [1.8, 1, 2.25], 1.10],
  [1.7, [1.8, -1.6, 1.62], [1.8, 7, 1.78], 0.65],
  [2.3, [1.80, 1.15, 1.63], [1.8, 7, 1.70], 0.42],
  [2.9, [1.86, 1.75, 1.63], [2.0, 7, 1.70], 0.38],
  [3.6, [1.75, 2.45, 1.62], [6.6, 5.9, 1.62], 0.46],
  [4.2, [2.1, 2.65, 1.61], [12.4, 4.7, 1.52], 0.58],
  [4.8, [4.6, 2.5, 1.61], [14.0, 4.1, 1.52], 0.58],
  [5.6, [7.5, 2.35, 1.60], [14.4, 3.78, 1.50], 0.58],
  [6.0, [7.7, 2.35, 1.60], [14.4, 3.86, 1.50], 0.58],
  [6.6, [7.8, 2.35, 1.60], [14.4, 3.86, 1.50], 0.58],
];
const cr = (a, b, c, d, t0, t1, t2, t3, t) => { // smooth path through unevenly spaced points
  const m1 = (c - a) / (t2 - t0) * (t2 - t1), m2 = (d - b) / (t3 - t1) * (t2 - t1), u = (t - t1) / (t2 - t1), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c + (u3 - u2) * m2; };
function pose(s) { s = clamp(s, 0, TOTAL); let i = 0; while (i < PATH.length - 2 && s > PATH[i + 1][0]) i++; const n = PATH.length, K = [PATH[Math.max(0, i - 1)], PATH[i], PATH[i + 1], PATH[Math.min(n - 1, i + 2)]], t = K.map((k) => k[0]); if (i === 0) t[0] = -1; if (i === n - 2) t[3] = t[2] + 1;
  const f = (g) => cr(g(K[0]), g(K[1]), g(K[2]), g(K[3]), ...t, s); return { p: [0, 1, 2].map((j) => f((k) => k[1][j])), t: [0, 1, 2].map((j) => f((k) => k[2][j])), e: f((k) => k[3]) }; }

const COMMON = /* glsl */`
precision highp float; varying vec2 vU, vL; varying vec3 vP, vN; varying vec4 vC;
const float PI = 3.14159265;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 dec(vec3 c, float k){ return pow(c, vec3(2.4)) * k; }
vec2 sph(vec3 d){ return vec2(0.5 + atan(d.x, -d.z) / (2.0 * PI), 0.5 + asin(clamp(d.y, -1.0, 1.0)) / PI); }`;
const ENV = /* glsl */`
uniform sampler2D tIn; uniform float kIn;                       // the lit room, seen from its middle; the box puts the reflection in the right place
const vec3 B0 = vec3(-10.8, 0.0, -6.9), B1 = vec3(14.4, 4.55, -0.1), BC = vec3(4.4, 1.6, -3.3);
vec3 room(vec3 p, vec3 r, float lod){ vec3 a = (B1 - p) / r, b = (B0 - p) / r, m = max(a, b); float t = max(0.0, min(m.x, min(m.y, m.z))); return dec(textureLod(tIn, sph(normalize(p + r * t - BC)), lod).rgb, kIn); }`;
const VS = `attribute vec2 uv1; attribute vec4 tint; varying vec2 vU, vL; varying vec3 vP, vN; varying vec4 vC; uniform vec4 uUV;
void main(){ vU = uUV.xy + uv * uUV.zw; vL = uv1; vC = tint; vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
const AGX = /* glsl */`
const mat3 S2R = mat3(vec3(0.6274, 0.0691, 0.0164), vec3(0.3293, 0.9195, 0.0880), vec3(0.0433, 0.0113, 0.8956));
const mat3 R2S = mat3(vec3(1.6605, -0.1246, -0.0182), vec3(-0.5876, 1.1329, -0.1006), vec3(-0.0728, -0.0083, 1.1187));
const mat3 AI = mat3(vec3(0.856627153315983, 0.137318972929847, 0.11189821299995), vec3(0.0951212405381588, 0.761241990602591, 0.0767994186031903), vec3(0.0482516061458583, 0.101439036467562, 0.811302368396859));
const mat3 AO = mat3(vec3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826), vec3(-0.11060664309660323, 1.157823702216272, -0.11060664309660294), vec3(-0.016493938717834573, -0.016493938717834257, 1.2519364065950405));
vec3 agc(vec3 x){ vec3 x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; }
vec3 agx(vec3 c){ c = AI * (S2R * c); c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0); c = agc(c); c = pow(max(c, 0.0), vec3(uLook.x)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = l + (c - l) * uLook.y; c = AO * c; c = pow(max(c, 0.0), vec3(2.2)); return clamp(R2S * c, 0.0, 1.0); }`;

function unpack(H) {
  return new Response(new Blob([Uint8Array.from(atob(H.z), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then((buf) => {
    const out = {}; for (const [k, m] of Object.entries(H.head)) { if (!m.o) continue; const g = new T.BufferGeometry(), at = (n, a, s, norm) => g.setAttribute(n, new T.BufferAttribute(a, s, norm));
      const q = new Uint16Array(buf, m.o[0], m.n * 3), P = new Float32Array(m.n * 3), a = new Uint16Array(buf, m.o[2], m.n * 2), U = new Float32Array(m.n * 2);
      for (let i = 0; i < m.n; i++) { for (let j = 0; j < 3; j++) P[i * 3 + j] = m.lo[j] + q[i * 3 + j] / 65535 * m.ex[j]; for (let j = 0; j < 2; j++) U[i * 2 + j] = m.ulo[j] + a[i * 2 + j] / 65535 * m.uex[j]; }
      at('position', P, 3); at('uv', U, 2); at('normal', new Int8Array(buf, m.o[1], m.n * 3), 3, true); at('uv1', new Uint16Array(buf, m.o[3], m.n * 2), 2, true); at('tint', new Uint8Array(buf, m.o[4], m.n * 4), 4, true);
      g.setIndex(new T.BufferAttribute(m.w === 4 ? new Uint32Array(buf, m.o[5], m.i) : new Uint16Array(buf, m.o[5], m.i), 1)); out[k] = g; }
    return out; });
}
const quad = (a, b, c, d, uv = [0, 0, 1, 0, 1, 1, 0, 1], uv1 = uv) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...d], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('uv1', new T.Float32BufferAttribute(uv1, 2)); g.setAttribute('tint', new T.Float32BufferAttribute(new Array(16).fill(1), 4)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

export function house(canvas, o) {
  const H = window.SARLE_HOUSE; if (!H) throw new Error('no building'); const K = H.scale, still = o.still;
  const r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = true; r.setClearColor(0x000000, 1); r.info.autoReset = true;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, 0.05, 200), mcam = new T.PerspectiveCamera(); mcam.matrixAutoUpdate = false; mcam.matrixWorldAutoUpdate = false;
  const coarse = matchMedia('(pointer: coarse)').matches; let dpr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 1.75), dirty = true, ready = false, dead = false, w = 0, h = 0, key = '';
  const aniso = Math.min(8, r.capabilities.getMaxAnisotropy()), waits = [];
  const tex = (n, { srgb = false, rep = false, mip = true, el } = {}) => { const im = el || o.tex(n); const t = new T.Texture(im); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = mip ? aniso : 1; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping;
    if (!im) throw new Error('no picture ' + n); waits.push(im.complete && im.naturalWidth ? (t.needsUpdate = true, Promise.resolve()) : new Promise((ok) => { im.addEventListener('load', () => { t.needsUpdate = true; ok(); }, { once: true }); im.addEventListener('error', ok, { once: true }); })); return t; };
  const L = (k) => ({ tL: { value: tex('lm' + k) }, kL: { value: K[k] } });
  const inn = { tIn: { value: tex('in') }, kIn: { value: K.in } }; inn.tIn.value.wrapS = T.RepeatWrapping;
  const mat = (fs, u = {}, x = {}) => new T.ShaderMaterial({ uniforms: { uUV: { value: new T.Vector4(0, 0, 1, 1) }, ...u }, vertexShader: VS, fragmentShader: COMMON + fs, side: T.DoubleSide, ...x });
  const LIT = 'uniform sampler2D tL; uniform float kL; vec3 light(){ return dec(texture2D(tL, vL).rgb, kL); }';
  const wood = tex('timber', { srgb: true, rep: true }), F = (n) => `float f${n} = pow(1.0 - clamp(abs(dot(n, v)), 0.0, 1.0), 5.0);`;
  const uTurn = { value: 0 }, GLOBE = { c: new T.Vector3(12.65, 1.30, -4.75), r: 0.74, v: 0, rest: still ? 0 : 1 / 26, drag: null, hot: false };   // one turn in 26 seconds
  const M = {
    wood: (k) => mat(`${LIT} ${ENV} uniform sampler2D tA; void main(){ vec3 a = texture2D(tA, vU).rgb * vC.rgb * vC.rgb; vec3 c = a * light(); if (vC.a > 0.05 && vP.z < 0.0) { vec3 v = normalize(cameraPosition - vP), n = normalize(vN); ${F(0)} c += (0.03 + 0.5 * f0) * room(vP, reflect(-v, n), 5.0) * 0.5; } gl_FragColor = vec4(c, 1.0); }`, { ...L(k), ...inn, tA: { value: wood } }),
    flat: mat(`${LIT} ${ENV} void main(){ vec3 a = vC.rgb * vC.rgb; vec3 c = a * light(); float g = vC.a; if (g > 0.05 && vP.z < -0.2) { vec3 v = normalize(cameraPosition - vP), n = normalize(vN); if (dot(n, v) < 0.0) n = -n; vec3 e = room(vP, reflect(-v, n), g > 0.6 ? 2.0 : 4.0); ${F(0)} c = g > 0.6 ? e * mix(vec3(0.55), vec3(1.0), f0) * 0.8 : c + e * (0.04 + 0.6 * f0) * 0.6; } gl_FragColor = vec4(c, 1.0); }`, { ...L('M'), ...inn }),
    plain: (k, col) => mat(`${LIT} uniform vec3 uC; void main(){ gl_FragColor = vec4((vL.x > 0.715 && uC.x > 0.5 ? vec3(0.70, 0.66, 0.58) : uC) * light(), 1.0); }`, { ...L(k), uC: { value: new T.Vector3(...col) } }),
    stone: mat(`${LIT} uniform sampler2D tA; void main(){ vec3 a = texture2D(tA, vU).rgb * vec3(0.80, 0.80, 0.81); gl_FragColor = vec4(a * light(), 1.0); }`, { ...L('S'), tA: { value: tex('stone', { srgb: true, rep: true }) } }),
    art: (t) => mat(`${LIT} ${ENV} uniform sampler2D tA; uniform float uK; void main(){ vec3 v = normalize(cameraPosition - vP), n = normalize(vN); ${F(0)} vec3 c = texture2D(tA, vU).rgb * light(); if (vP.z < -1.0) c += room(vP, reflect(-v, n), 5.0) * (0.012 + 0.3 * f0); gl_FragColor = vec4(c, uK); }`, { ...L('W'), ...inn, tA: { value: t }, uK: { value: 1 } }),
    globe: mat(`${LIT} ${ENV} uniform sampler2D tA; uniform float uTurn; void main(){ vec3 v = normalize(cameraPosition - vP), n = normalize(vN); ${F(0)} vec3 c = texture2D(tA, vec2(vU.x - uTurn, vU.y)).rgb * light(); c += room(vP, reflect(-v, n), 2.6) * (0.035 + 0.75 * f0); gl_FragColor = vec4(c, 1.0); }`, { ...L('E'), ...inn, uTurn: uTurn, tA: { value: tex('earth', { srgb: true, rep: true }) } }),
  };
  const mirror = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), uM = { tM: { value: mirror.texture }, uRes: { value: new T.Vector2(1, 1) }, uFlat: { value: 0 } };
  const REFL = `uniform sampler2D tM; uniform vec2 uRes; vec3 mir(vec2 off, float lod, float sx, float sy){ vec2 s = gl_FragCoord.xy / uRes + off; vec3 c = vec3(0.0); float w = 0.0, j = h21(gl_FragCoord.xy) - 0.5; for (int i = -2; i <= 2; i++) { float f = float(i) + j, g = exp(-f * f * 0.32); c += textureLod(tM, s + vec2(sx * f * 0.35, sy * f), lod).rgb * g; w += g; } return c / w; }`;
  const mFloor = mat(`${LIT} ${REFL} uniform sampler2D tA; void main(){ vec3 d = cameraPosition - vP; float D = length(d); vec3 v = d / D; vec3 a = texture2D(tA, vU).rgb; float g = dot(a, vec3(0.33)); float f = 0.04 + 0.96 * pow(1.0 - clamp(v.y, 0.0, 1.0), 5.0); float ro = 0.75 + 0.5 * g;
      vec3 m = mir(vec2((g - 0.4) * 0.006, 0.0), 2.6 * ro, 0.004, 0.017 * ro); gl_FragColor = vec4(a * light() + m * f * 0.62, 1.0); }`, { ...L('F'), ...uM, tA: { value: tex('floor', { srgb: true, rep: true }) } });
  const mGround = mat(`uniform sampler2D tL; uniform float kL; ${REFL} uniform sampler2D tA, tH; void main(){ vec3 d = cameraPosition - vP; float D = length(d); vec3 v = d / D; vec2 e = vec2(1.0 / 1024.0, 0.0);
      vec4 h = texture2D(tH, vU); vec2 g = vec2(texture2D(tH, vU + e.xy).r - texture2D(tH, vU - e.xy).r, texture2D(tH, vU + e.yx).r - texture2D(tH, vU - e.yx).r); float fade = smoothstep(22.0, 3.0, D);
      vec3 a = texture2D(tA, vU).rgb * vec3(0.62, 0.60, 0.58); vec2 q = vec2((vP.x + 14.0) / 31.6, (-vP.z + 15.8) / 14.76); vec3 l = dec(texture2D(tL, clamp(q, 0.004, 0.996)).rgb, kL);
      float ro = mix(0.34, 0.05, h.g); float f = 0.045 + 0.955 * pow(1.0 - clamp(v.y + g.y * 0.6 * fade, 0.0, 1.0), 5.0);
      vec3 m = mir(vec2(g.x * 0.05, g.y * 0.22) * fade, 0.6 + 7.0 * ro, 0.002 + 0.016 * ro, 0.004 + 0.085 * ro); gl_FragColor = vec4(a * l * (1.0 + g.y * 2.2 * fade) + m * f, 1.0); }`, { ...L('G'), ...uM, tA: { value: tex('flags', { srgb: true, rep: true }) }, tH: { value: tex('flagsn', { rep: true }) } });
  const uFront = { tF: { value: tex('front') } }; const uSky = { tS: { value: tex('sky') }, kS: { value: K.sky } }; uSky.tS.value.wrapS = T.RepeatWrapping;
  const mSky = mat('uniform sampler2D tS, tF; uniform float kS; void main(){ vec2 u = sph(normalize(vP - cameraPosition)), q = vec2((u.x - 0.5) * 360.0 / 160.0 + 0.5, (u.y - 0.5) * 180.0 / 70.0); vec3 a = textureLod(tS, u, 0.0).rgb; vec2 g = smoothstep(vec2(0.0), vec2(0.03), min(q, 1.0 - q)); a = mix(a, texture2D(tF, q).rgb, step(0.0, q.y) * g.x * smoothstep(0.0, 0.03, 1.0 - q.y)); if (cameraPosition.z < -0.1) a *= 0.45 + 0.55 * smoothstep(0.10, 0.40, normalize(vP - cameraPosition).y); gl_FragColor = vec4(dec(a, kS), 1.0); }', { ...uSky, ...uFront }, { depthWrite: false });
  const mGlass = mat(`${ENV} uniform sampler2D tS; uniform float kS; void main(){ vec3 v = normalize(cameraPosition - vP), n = vec3(0.0, 0.0, 1.0); float out_ = step(-0.1, cameraPosition.z); vec3 R = reflect(-v, n); float x = 1.0 - abs(v.z); float f = min(1.0, 1.7 * (0.04 + 0.96 * pow(x, 5.0)));
      vec3 e = out_ > 0.5 ? dec(textureLod(tS, sph(R), 0.0).rgb, kS) : room(vP, R, 0.0); gl_FragColor = vec4(e * f, 1.0 - (1.0 - f) * 0.92); }`, { ...inn, ...uSky }, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  const mBulb = mat('void main(){ gl_FragColor = vec4(vec3(1.0, 0.80, 0.60) * vC.r * 40.0, 1.0); }');
  const add = (g, m, ord = 0) => { const x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = ord; scene.add(x); return x; };
  const artT = o.works.map((n) => [n, tex('', { srgb: true, el: o.work(n) })]);
  const sky = add(new T.SphereGeometry(90, 48, 24).toNonIndexed(), mSky, -5); const no = sky.geometry.attributes.position.count; sky.geometry.setAttribute('uv1', sky.geometry.attributes.uv); sky.geometry.setAttribute('tint', new T.Float32BufferAttribute(new Float32Array(no * 4).fill(1), 4));
  const ground = add(quad([-40, -.07, 40], [44, -.07, 40], [44, -.07, 1.04], [-40, -.07, 1.04], [-40 / 4.6, -40 / 4.6, 44 / 4.6, -40 / 4.6, 44 / 4.6, -1.04 / 4.6, -40 / 4.6, -1.04 / 4.6]), mGround);
  const floor = add(quad([-10.8, 0, -.17], [14.4, 0, -.17], [14.4, 0, -7], [-10.8, 0, -7], [.17 / 4, -10.8 / 4, .17 / 4, 14.4 / 4, 7 / 4, 14.4 / 4, 7 / 4, -10.8 / 4], [0, 0, 1, 0, 1, 1, 0, 1]), mFloor);
  for (const [x0, y0, x1, y1, z] of H.head.panes) add(quad([x0, y0, -z], [x1, y0, -z], [x1, y1, -z], [x0, y1, -z]), mGlass, 5);
  { const P = [], I = [], C = []; for (const [k, ...ps] of H.head.emit) { const b = P.length / 3; ps.forEach((p) => { P.push(...p); C.push(k, 1, 1, 1); }); for (let i = 1; i < ps.length - 1; i++) I.push(b, b + i, b + i + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P, 3)); const z2 = new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2); g.setAttribute('uv', z2); g.setAttribute('uv1', z2); g.setAttribute('tint', new T.Float32BufferAttribute(C, 4)); g.setIndex(I); add(g, mBulb); }
  // the little thujas along the glass: photographs of themselves, standing upright
  const mTree = mat('uniform sampler2D tT; uniform float kT; void main(){ vec4 t = texture2D(tT, vU); if (t.a < 0.35) discard; gl_FragColor = vec4(dec(t.rgb, kT), 1.0); }', { tT: { value: tex('thuja', { mip: true }) }, kT: { value: K.thuja } });
  for (const [x, y, W, Hh, i, n] of K.trees) { const g = quad([x - W / 2, 0, -y], [x + W / 2, 0, -y], [x + W / 2, Hh, -y], [x - W / 2, Hh, -y], [i / n, 0, (i + 1) / n, 0, (i + 1) / n, 1, i / n, 1]); add(g, mTree); }
  let put = null; const FR = { x: 14.37 - .004, y: 2.35, z: 1.70, w: 1.15, h: 1.5 };
  const hang = (im) => { const a = im.naturalWidth / im.naturalHeight, k = Math.min(FR.w / a, FR.h) * .985, W = k * a, Z = 1; const y0 = FR.y + W / 2, y1 = FR.y - W / 2, u = (y) => .73 + (FR.y + FR.w / 2 - y) / FR.w * .25, q = (z) => .05 + (z - (FR.z - FR.h / 2)) / FR.h * .36, z0 = FR.z - k / 2, z1 = FR.z + k / 2;
    const t = new T.Texture(im); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; t.needsUpdate = true; if (put) scene.remove(put); const m = M.art(t); m.uniforms.tL = M.p.uniforms.tL; m.uniforms.kL = M.p.uniforms.kL; m.transparent = true; const g = quad([FR.x, z0, -y0], [FR.x, z0, -y1], [FR.x, z1, -y1], [FR.x, z1, -y0], undefined, [u(y0), q(z0), u(y1), q(z0), u(y1), q(z1), u(y0), q(z1)]); g.attributes.normal.array.set([-1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0]); put = add(g, m, 1);
    const t0 = performance.now(), tick = () => { m.uniforms.uK.value = still ? 1 : sm(0, 900, performance.now() - t0); dirty = true; if (m.uniforms.uK.value < 1 && !dead) requestAnimationFrame(tick); }; tick(); };
  // film: glow of the lamps, exposure, tone
  const main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: coarse ? 2 : 4 }), mips = [1, 2, 3, 4, 5].map(() => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }));
  const fsq = (fs, u) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'precision highp float; varying vec2 u; ' + fs });
  const pD = fsq('uniform sampler2D t; uniform vec2 px; uniform float cap; void main(){ vec3 c = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += min(texture2D(t, u + vec2(x, y) * px).rgb, cap) * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); gl_FragColor = vec4(c / 16.0, 1.0); }', { t: { value: null }, px: { value: new T.Vector2() }, cap: { value: 60 } });
  const pU = fsq('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(t, u + vec2(x, y) * px).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); gl_FragColor = vec4(c / 16.0, 1.0); }', { t: { value: null }, px: { value: new T.Vector2() } }); pU.blending = T.AdditiveBlending; pU.transparent = true;
  const pO = fsq(`uniform sampler2D t, b; uniform float uE, uB; uniform vec2 uLook; float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } ${AGX}
    void main(){ vec3 c = mix(texture2D(t, u).rgb, texture2D(b, u).rgb * 0.2, uB); vec2 m = u - 0.5; c *= exp2(uE) * (1.0 - 0.32 * smoothstep(0.10, 0.62, dot(m, m))); c = agx(c); c = pow(c, vec3(1.0 / 2.2)); c += (h21(gl_FragCoord.xy) - 0.5) * 0.012; gl_FragColor = vec4(c, 1.0); }`, { t: { value: main.texture }, b: { value: mips[0].texture }, uE: { value: 0 }, uB: { value: 0.045 }, uLook: { value: new T.Vector2(1.18, 1.04) } });
  const fs = new T.Scene(), fq = new T.Mesh(new T.PlaneGeometry(2, 2), pO), fc = new T.Camera(); fq.frustumCulled = false; fs.add(fq); const pass = (m, to) => { fq.material = m; r.setRenderTarget(to); r.render(fs, fc); };
  function size() { const W = canvas.clientWidth, Hh = canvas.clientHeight; if (!W || !Hh) return false; const k = W + 'x' + Hh + '@' + dpr; if (k === key) return true; key = k; w = W; h = Hh; r.setPixelRatio(dpr); r.setSize(W, Hh, false); const a = Math.max(2, W * dpr | 0), b = Math.max(2, Hh * dpr | 0); main.setSize(a, b); mirror.setSize(Math.max(2, a >> 1), Math.max(2, b >> 1)); mips.forEach((m, i) => m.setSize(Math.max(2, a >> (i + 1)), Math.max(2, b >> (i + 1)))); uM.uRes.value.set(a, b); dirty = true; return true; }
  const V = new T.Vector3(), cur = { s: 0, mx: 0, my: 0, tx: 0, ty: 0, init: false };
  function place(s, mx, my) { const q = pose(s), a = w / h, tall = a < 0.8; let half = 18 / 26 / 1.6; if (tall) half *= mix(1.42, 1.18, sm(0, 2, s)); cam.fov = 2 * Math.atan(half) * 180 / Math.PI; cam.aspect = a; if (tall) { const k_ = 0.62 * sm(1.7, 2.6, s) * (1 - sm(3.0, 3.7, s)); q.p[0] -= k_; q.t[0] -= k_ * 1.15; } const e_ = tall ? sm(4.4, 6, s) : 0; cam.position.set(q.p[0] - 2.5 * e_, q.p[2], -q.p[1]); V.set(q.t[0], q.t[2], -mix(q.t[1], 3.30, e_)); cam.lookAt(V); const inn_ = sm(1.6, 2.4, s); cam.rotateOnWorldAxis(cam.up, -mx * mix(0.012, 0.075, inn_)); cam.rotateX(-my * mix(0.006, 0.035, inn_)); pO.uniforms.uE.value = q.e; const o_ = sm(5.2, 5.9, s); if (o_ > 0) cam.setViewOffset(w, h, tall ? 0 : w * 0.178 * o_, tall ? h * 0.20 * o_ : 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
  function draw() {
    mcam.projectionMatrix.copy(cam.projectionMatrix); mcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse); const y0 = cam.position.z > 0.9 ? -0.07 : 0; const R = new T.Matrix4().makeScale(1, -1, 1); R.elements[13] = 2 * y0; mcam.matrixWorld.copy(R).multiply(cam.matrixWorld); mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert(); mcam.matrix.copy(mcam.matrixWorld);
    floor.visible = ground.visible = false; r.setRenderTarget(mirror); r.clear(); r.render(scene, mcam); floor.visible = ground.visible = true; ground.visible = cam.position.z > -6;
    r.setRenderTarget(main); r.clear(); r.render(scene, cam);
    let src = main; for (let i = 0; i < 5; i++) { pD.uniforms.t.value = src.texture; pD.uniforms.px.value.set(1 / src.width, 1 / src.height); pass(pD, mips[i]); src = mips[i]; }
    r.autoClear = false; for (let i = 4; i > 0; i--) { pU.uniforms.t.value = mips[i].texture; pU.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); pass(pU, mips[i - 1]); } r.autoClear = true; pass(pO, null);
  }
  const move = (e) => { const b = canvas.getBoundingClientRect(); cur.tx = clamp((e.clientX - b.left) / b.width) * 2 - 1; cur.ty = clamp((e.clientY - b.top) / b.height) * 2 - 1; }; if (!coarse && !still) (o.area || canvas).addEventListener('pointermove', move, { passive: true });
  // take the globe by hand: drag sideways to spin it, let go and it slows back to its own pace
  const area = o.area || canvas, onGlobe = (e) => { if (cur.s < 4.0) return false; const b = canvas.getBoundingClientRect(); if (e.clientY > b.bottom || e.clientY < b.top || e.target.closest?.('a,button,label,input,aside')) return false; cam.updateMatrixWorld(); V.copy(GLOBE.c).project(cam); const x = b.left + (V.x + 1) / 2 * b.width, y = b.top + (1 - V.y) / 2 * b.height; const d = cam.position.distanceTo(GLOBE.c), R = GLOBE.r / d / Math.tan(cam.fov * Math.PI / 360) * b.height / 2; GLOBE.px = R; return V.z < 1 && Math.hypot(e.clientX - x, e.clientY - y) < R * 1.08; };
  const down = (e) => { if (!onGlobe(e)) return; GLOBE.drag = { x: e.clientX, t: performance.now(), id: e.pointerId }; GLOBE.v = 0; if (e.pointerType === 'mouse') e.preventDefault(); area.style.cursor = 'grabbing'; };
  const drag = (e) => { const g = GLOBE.drag; if (!g) { if (e.pointerType === 'mouse') { const k = onGlobe(e); if (k !== GLOBE.hot) { GLOBE.hot = k; area.style.cursor = k ? 'grab' : ''; } } return; } const now = performance.now(), dx = (e.clientX - g.x) / GLOBE.px / (2 * Math.PI), dt = Math.max(0.008, (now - g.t) / 1000); uTurn.value += dx; GLOBE.v = mix(GLOBE.v, clamp(dx / dt, -1.6, 1.6), 0.5); g.x = e.clientX; g.t = now; dirty = true; };
  const up = () => { if (!GLOBE.drag) return; if (performance.now() - GLOBE.drag.t > 120) GLOBE.v = 0; GLOBE.drag = null; GLOBE.hot = false; area.style.cursor = ''; dirty = true; };
  area.addEventListener('pointerdown', down); area.addEventListener('pointermove', drag, { passive: true }); ['pointerup', 'pointercancel'].forEach((k) => addEventListener(k, up));
  let seen = true, raf = 0, last = performance.now(), slow = 0.016, cnt = 0; const io = new IntersectionObserver((e) => { seen = e[0].isIntersecting; dirty = true; }); io.observe(canvas); const rs = () => { dirty = true; }; addEventListener('resize', rs);
  const loop = (now) => { if (dead) return; raf = requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!seen || document.hidden || !size()) return;
    const goal = clamp(o.progress()) * TOTAL, k = still || !cur.init ? 1 : 1 - Math.exp(-dt * 4.2), m = still ? 1 : 1 - Math.exp(-dt * 3.2), ds = (goal - cur.s) * k, dx = (cur.tx - cur.mx) * m, dy = (cur.ty - cur.my) * m; const moving = Math.abs(goal - cur.s) > 4e-4 || Math.abs(dx) + Math.abs(dy) > 2e-4;
    let turning = false; if (cur.s > 3.3) { if (!GLOBE.drag) { GLOBE.v += (GLOBE.rest - GLOBE.v) * (1 - Math.exp(-dt * 0.9)); if (Math.abs(GLOBE.v) > 1e-4) { uTurn.value += GLOBE.v * dt; turning = true; } } if (uTurn.value > 1 || uTurn.value < 0) uTurn.value -= Math.floor(uTurn.value); }
    if (!moving && !dirty && !turning && cur.init) return; cur.s += ds; cur.mx += dx; cur.my += dy; cur.init = true; dirty = false; place(cur.s, cur.mx, cur.my); draw(); o.onStep?.(cur.s);
    if (moving && dt < 0.1) { slow = mix(slow, dt, 0.06); if (++cnt > 40 && slow > 0.030 && dpr > 0.75) { dpr = Math.max(0.75, dpr * 0.82); cnt = 0; slow = 0.016; } } };
  M.p = M.plain('P', [.72, .70, .67]);
  unpack(H).then((G) => { if (dead) return; add(G.T, M.wood('T')); add(G.C, M.wood('C')); add(G.M, M.flat); add(G.P, M.p); { const c = M.plain('U', [.050, .051, .058]); c.side = T.FrontSide; add(G.U, c); } add(G.E, M.globe); add(G.S, M.stone);
    for (const [n, t] of artT) { if (!G['W_' + n]) continue; const m = M.art(t); if (n === 'intro-3') m.uniforms.uUV.value.set(.13, .12, .73, .73); add(G['W_' + n], m); }
    return Promise.all(waits).then(() => { if (dead) return; ready = true; if (o.manual) return; last = performance.now(); raf = requestAnimationFrame(loop); }); }).catch((e) => { console.warn('S3D: the still picture stays', e); });
  return { put: hang, isReady: () => ready, turn: (v) => { uTurn.value = v; }, at: (s, mx = 0, my = 0, cp) => { size(); place(s, mx, my); if (cp) { cam.fov = cp.f; cam.aspect = w / h; cam.position.set(...cp.p); cam.lookAt(...cp.t); cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); pO.uniforms.uE.value = cp.e; } draw(); }, look: pO.uniforms.uLook.value,
    stop() { dead = true; cancelAnimationFrame(raf); io.disconnect(); removeEventListener('resize', rs); (o.area || canvas).removeEventListener('pointermove', move); area.removeEventListener('pointerdown', down); area.removeEventListener('pointermove', drag); ['pointerup', 'pointercancel'].forEach((k) => removeEventListener(k, up)); [main, mirror, ...mips].forEach((x) => x.dispose()); scene.traverse((x) => { x.geometry?.dispose(); x.material?.dispose?.(); }); r.dispose(); r.forceContextLoss(); } };
}
