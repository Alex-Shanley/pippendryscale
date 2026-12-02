// Scroll-driven porcelain vessel for #series.
// One "star" lathe vessel morphs between five series profiles as you scroll; its
// textures, roughness, clearcoat and iridescence blend with it, and the section
// background lerps through the series colours in step. Loaded lazily by main.js.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MOBILE = matchMedia('(max-width:767px)').matches;
const TEX_W = MOBILE ? 1024 : 2048, TEX_H = TEX_W / 2;
const SEGMENTS = 128;

// ---------------------------------------------------------------- profiles
// Every profile has the same point layout so the vessels can morph vertex-for-vertex:
// BASE points across the foot, OUTER up the wall, LIP over a rounded rim, INNER back down.
const BASE = 6, OUTER = 50, LIP = 12, INNER = 28;
const N = BASE + OUTER + LIP + INNER;            // 96 profile points
const WALL = 0.026;                              // porcelain wall thickness
export const V_OUTER_END = (BASE + OUTER - 1) / (N - 1);
const vForHeight = h => (BASE + h * (OUTER - 1)) / (N - 1);   // outer-wall height (0..1) → texture v
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function profile({ H, foot, r, closed = false }) {
  const pts = [];
  // foot: flat disc from the axis out to the foot ring
  for (let i = 0; i < BASE; i++) pts.push(new THREE.Vector2(0.0005 + foot * (i / (BASE - 1)) * 0.96, 0));
  // outer wall: radius r(h) at height h*H, with a small fillet at the foot
  for (let i = 0; i < OUTER; i++) {
    const h = i / (OUTER - 1);
    const fillet = foot * 0.04 * (1 - smooth(0, 0.06, h));
    pts.push(new THREE.Vector2(Math.max(closed ? 0.0005 : 0.01, r(h) + fillet), h * H));
  }
  const top = pts[pts.length - 1];
  if (!closed) {
    // rounded lip: half circle from the outer rim to the inner rim
    const cx = top.x - WALL / 2, rad = WALL / 2;
    for (let i = 1; i <= LIP; i++) {
      const a = (i / LIP) * Math.PI;
      pts.push(new THREE.Vector2(cx + Math.cos(a) * rad, top.y + Math.sin(a) * rad * 0.9));
    }
    // inner wall back down to a floor at the base thickness, then to the axis
    for (let i = 0; i < INNER; i++) {
      const t = i / (INNER - 1), h = 1 - t * 0.97;
      const y = Math.max(0.05, h * H);
      const x = i === INNER - 1 ? 0.0005 : Math.max(0.0005, r(h) - WALL) * (t > 0.92 ? (1 - t) / 0.08 : 1);
      pts.push(new THREE.Vector2(x, y));
    }
  } else {
    // closed stone: lip collapses into the top pole, inner wall retraces just inside the shell
    for (let i = 1; i <= LIP; i++) pts.push(new THREE.Vector2(0.0005 + i * 0.0004, top.y - i * 0.0015));
    for (let i = 0; i < INNER; i++) {
      const h = 1 - (i + 1) / INNER;
      pts.push(new THREE.Vector2(Math.max(0.0005, r(h) * 0.95), Math.max(0.02, h * H * 0.97 + 0.01)));
    }
  }
  return pts;
}

const SERIES = [
  { // 01 Breakaway — tall flared bowl
    name: 'breakaway', bg: '#b5473c',
    shape: { H: 0.98, foot: 0.14, r: h => 0.14 + 0.34 * (0.55 * h + 0.45 * (1 - Math.pow(1 - h, 2.2))) },
    mat: { roughness: 0.34, clearcoat: 0.8, sheen: 0.15, transmission: 0.05, iridescence: 0, bumpScale: 1.2 },
  },
  { // 02 Tanami Traces — tall tulip, pointed foot (the hero piece)
    name: 'tanami', bg: '#8e1620',
    shape: { H: 1.12, foot: 0.06, r: h => 0.06 + 0.37 * (1 - Math.pow(1 - h, 2.3)) - 0.035 * smooth(0.78, 1, h) },
    mat: { roughness: 0.3, clearcoat: 0.9, sheen: 0.2, transmission: 0.06, iridescence: 0, bumpScale: 4.5 },
  },
  { // 03 Kimberley — wide open bowl
    name: 'kimberley', bg: '#33766a',
    shape: { H: 0.5, foot: 0.13, r: h => 0.13 + 0.56 * Math.pow(h, 0.62) },
    mat: { roughness: 0.24, clearcoat: 1, sheen: 0.1, transmission: 0.06, iridescence: 0, bumpScale: 1 },
  },
  { // 04 Pakistan — closed ovoid stone, matte
    name: 'pakistan', bg: '#e3c08f',
    shape: { H: 0.64, foot: 0.06, closed: true, r: h => 0.45 * Math.pow(Math.sin(Math.PI * Math.min(1, h * 0.985 + 0.015)), 0.5) },
    mat: { roughness: 0.72, clearcoat: 0, sheen: 0.12, transmission: 0, iridescence: 0, bumpScale: 0.8 },
  },
  { // 05 Lustre — tall narrow vessel, iridescent charcoal
    name: 'lustre', bg: '#5e4258',
    shape: { H: 1.22, foot: 0.09, r: h => 0.09 + 0.17 * Math.sin(Math.PI * (h * 0.82 + 0.04)) + 0.03 * smooth(0.85, 1, h) },
    mat: { roughness: 0.16, clearcoat: 1, sheen: 0, transmission: 0, iridescence: 1, bumpScale: 0.9 },
  },
];
// Studio practice: a centred lump of clay (closed, so "opening" it pulls the inner wall out) that is
// thrown up into the Tanami form, incised, then glazed.
const LUMP = { H: 0.42, foot: 0.3, closed: true, r: h => 0.34 * Math.pow(1 - Math.pow(h, 3), 0.5) + 0.02 };
const CLAY_MAT = { roughness: 0.55, clearcoat: 0.12, sheen: 0.3, transmission: 0.08, iridescence: 0, bumpScale: 1.6 };
const SHAPES = [...SERIES.map(s => s.shape), LUMP];
const MATS = [...SERIES.map(s => s.mat), CLAY_MAT];
const TANAMI = 1, CLAY = 5;
const MAX_H = Math.max(...SERIES.map(s => s.shape.H));
const MAX_R = SHAPES.map(sh => { let m = 0; for (let k = 0; k <= 40; k++) m = Math.max(m, sh.r(k / 40)); return m + WALL; });

// ---------------------------------------------------------------- textures
// Canvas x runs around the vessel (u); canvas y runs along the profile (v), flipped:
// canvas row 0 is the inner floor, the bottom rows are the foot.
const yForV = v => (1 - v) * TEX_H;
const yForH = h => yForV(vForHeight(h));
const rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
function noise1(seed, oct = 4) { // smooth periodic 1D noise around the vessel, x in 0..1
  const ph = Array.from({ length: oct }, () => rand() * Math.PI * 2);
  return x => { let v = 0, a = 1, n = 0; for (let o = 0; o < oct; o++) { v += a * Math.sin(x * Math.PI * 2 * (o * 2 + 1 + (seed % 3)) + ph[o]); n += a; a *= 0.5; } return v / n; };
}
function canvas() { const c = document.createElement('canvas'); c.width = TEX_W; c.height = TEX_H; return [c, c.getContext('2d')]; }
function grey(ctx, g = 128) { ctx.fillStyle = `rgb(${g},${g},${g})`; ctx.fillRect(0, 0, TEX_W, TEX_H); }

// faint low-frequency throwing rings, shared by every bump map
function throwingRings(ctx, strength = 14) {
  for (let y = 0; y < TEX_H; y++) {
    const v = 1 - y / TEX_H;
    const g = 128 + strength * Math.sin(v * Math.PI * 2 * 26 + Math.sin(v * 9) * 1.5) + strength * 0.5 * Math.sin(v * Math.PI * 2 * 61);
    ctx.fillStyle = `rgb(${g | 0},${g | 0},${g | 0})`; ctx.fillRect(0, y, TEX_W, 1);
  }
}
function interior(ctx, top, bottom) { // paint lip + inner wall
  const g = ctx.createLinearGradient(0, 0, 0, yForV(V_OUTER_END));
  g.addColorStop(0, bottom); g.addColorStop(1, top);
  ctx.fillStyle = g; ctx.fillRect(0, 0, TEX_W, yForV(V_OUTER_END) + 2);
}
function wobblyLine(ctx, y, amp, n, width) {
  ctx.beginPath();
  for (let x = 0; x <= TEX_W; x += 8) { const t = x / TEX_W; ctx.lineTo(x, y + amp * n(t) + (rand() - 0.5) * width * 0.6); }
  ctx.stroke();
}

function paintBreakaway() {
  const [c, ctx] = canvas(), [b, bctx] = canvas();
  throwingRings(bctx);
  ctx.fillStyle = '#2b2a2c'; ctx.fillRect(0, 0, TEX_W, TEX_H);
  const bands = ['#2b2a2c', '#efe9df', '#c9332a', '#e8742e', '#efe9df', '#2b2a2c', '#d43b2e', '#f08a3a', '#e9e2d6', '#c43026', '#2b2a2c', '#efe9df'];
  // paint from the top band down: each fills from its uneven top edge to the foot
  ctx.fillStyle = bands[0]; ctx.fillRect(0, 0, TEX_W, TEX_H);
  // uneven strata: random band thicknesses, top band reaches the rim
  const widths = bands.map(() => 0.4 + rand() * 1.4), total = widths.reduce((a, b) => a + b, 0);
  const edges = []; let acc = 0;
  for (let i = 0; i < bands.length; i++) { edges.push(i === 0 ? 1.05 : 1 - acc / total); acc += widths[i]; }
  bands.slice().reverse().forEach((col, i) => {
    const n0 = noise1(i * 5 + 2), hTop = Math.max(0.02, edges[i] + (rand() - 0.5) * 0.04);
    // escarpment edge: smooth periodic wander + occasional hard steps, wrapped seamlessly at u=0/1
    const edge = []; let jump = 0;
    for (let x = 0; x <= TEX_W; x += 6) { if (rand() < 0.01) jump = (rand() - 0.5) * 0.05; edge.push(n0(x / TEX_W) * 0.04 + jump); }
    const tail = Math.floor(edge.length * 0.08);
    for (let k = 0; k < tail; k++) { const j = edge.length - tail + k, w = smooth(0, 1, (k + 1) / tail); edge[j] = edge[j] * (1 - w) + edge[0] * w; }
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, TEX_H + 4);
    edge.forEach((e, k) => ctx.lineTo(k * 6, yForH(Math.min(1, hTop + e)) + (k && k < edge.length - 1 ? (rand() - 0.5) * 2.5 : 0)));
    ctx.lineTo(TEX_W, TEX_H + 4); ctx.closePath(); ctx.fill();
  });
  // fine speckle
  for (let i = 0; i < 9000; i++) { ctx.fillStyle = `rgba(30,25,20,${rand() * 0.12})`; ctx.fillRect(rand() * TEX_W, yForV(V_OUTER_END) + rand() * (TEX_H - yForV(V_OUTER_END)), 1.5, 1.5); }
  interior(ctx, '#e9e2d6', '#d8cfc2');
  return [c, b];
}

function paintTanami() {
  const [c, ctx] = canvas(), [b, bctx] = canvas();
  throwingRings(bctx, 8);
  // ground: charcoal foot → coral/orange → deep red rim
  const g = ctx.createLinearGradient(0, yForH(0), 0, yForH(1));
  g.addColorStop(0, '#3a2c30'); g.addColorStop(0.18, '#7d3b3a'); g.addColorStop(0.42, '#e0704c');
  g.addColorStop(0.62, '#d9473a'); g.addColorStop(1, '#a8121f');
  ctx.fillStyle = g; ctx.fillRect(0, yForV(V_OUTER_END), TEX_W, TEX_H - yForV(V_OUTER_END));
  // dense hand-wobbly incised hairlines: pale in colour, grooves in the bump map
  const y0 = yForH(0.02), y1 = yForH(0.995), lines = MOBILE ? 130 : 210;
  for (let i = 0; i < lines; i++) {
    const y = y0 + (y1 - y0) * (i / lines) + (rand() - 0.5) * 2;
    const n = noise1(i, 3), amp = 1.5 + rand() * 3.5, w = (MOBILE ? 0.55 : 0.85) * (0.7 + rand() * 0.7);
    ctx.strokeStyle = `rgba(250,232,216,${0.16 + rand() * 0.26})`; ctx.lineWidth = w; wobblyLine(ctx, y, amp, n, w);
    bctx.strokeStyle = 'rgba(20,20,20,.85)'; bctx.lineWidth = w * 1.6; wobblyLine(bctx, y, amp, n, w);
  }
  interior(ctx, '#b5121f', '#8e0f19');
  return [c, b];
}

function paintKimberley() {
  const [c, ctx] = canvas(), [b, bctx] = canvas();
  throwingRings(bctx, 10);
  const g = ctx.createLinearGradient(0, yForH(0), 0, yForH(1));
  g.addColorStop(0, '#1f6f66'); g.addColorStop(0.35, '#3a9a8c'); g.addColorStop(0.62, '#b9c25a'); g.addColorStop(1, '#f2cc4a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, TEX_W, TEX_H);
  // soft layered washes
  ctx.filter = `blur(${MOBILE ? 10 : 22}px)`;
  const washes = ['rgba(47,143,134,.55)', 'rgba(201,195,90,.5)', 'rgba(240,201,74,.45)', 'rgba(30,110,104,.4)', 'rgba(170,200,110,.4)'];
  for (let i = 0; i < 26; i++) {
    const n = noise1(i + 40), h = 0.05 + rand() * 0.9, th = 0.04 + rand() * 0.1;
    ctx.fillStyle = washes[i % washes.length]; ctx.beginPath(); ctx.moveTo(0, yForH(h));
    for (let x = 0; x <= TEX_W; x += 16) ctx.lineTo(x, yForH(h + n(x / TEX_W) * 0.05));
    for (let x = TEX_W; x >= 0; x -= 16) ctx.lineTo(x, yForH(h - th + n(x / TEX_W + 0.3) * 0.05));
    ctx.closePath(); ctx.fill();
  }
  ctx.filter = 'none';
  interior(ctx, '#e8c84e', '#3d9a8c');
  return [c, b];
}

function paintPakistan() {
  const [c, ctx] = canvas(), [b, bctx] = canvas();
  throwingRings(bctx, 5);
  ctx.fillStyle = '#dc9f74'; ctx.fillRect(0, 0, TEX_W, TEX_H);
  ctx.filter = `blur(${MOBILE ? 18 : 40}px)`;
  const cols = ['rgba(228,190,90,.85)', 'rgba(214,130,132,.8)', 'rgba(232,170,118,.75)', 'rgba(220,150,148,.7)'];
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = cols[i % cols.length]; ctx.beginPath();
    ctx.ellipse(rand() * TEX_W, yForH(rand()), TEX_W * (0.04 + rand() * 0.1), TEX_H * (0.05 + rand() * 0.1), 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.filter = 'none';
  for (let i = 0; i < 26000; i++) { const a = rand() * 0.1; ctx.fillStyle = `rgba(${rand() < 0.5 ? '120,90,70' : '255,255,255'},${a})`; ctx.fillRect(rand() * TEX_W, rand() * TEX_H, 1.6, 1.6); }
  // dusted, slightly pitted surface
  for (let i = 0; i < 14000; i++) { const g = 110 + rand() * 40; bctx.fillStyle = `rgba(${g},${g},${g},.5)`; bctx.fillRect(rand() * TEX_W, rand() * TEX_H, 2, 2); }
  return [c, b];
}

function paintLustre() {
  const [c, ctx] = canvas(), [b, bctx] = canvas();
  throwingRings(bctx, 6);
  const g = ctx.createLinearGradient(0, yForH(0), 0, yForH(1));
  g.addColorStop(0, '#16151a'); g.addColorStop(0.5, '#201d26'); g.addColorStop(1, '#2a2131');
  ctx.fillStyle = g; ctx.fillRect(0, yForV(V_OUTER_END), TEX_W, TEX_H - yForV(V_OUTER_END));
  // faint violet and rainbow drifts under the iridescent glaze
  ctx.filter = `blur(${MOBILE ? 12 : 26}px)`;
  ['rgba(120,80,160,.35)', 'rgba(70,110,150,.25)', 'rgba(150,70,110,.25)'].forEach((col, i) => {
    const n = noise1(i + 70); ctx.fillStyle = col; ctx.beginPath(); const h = 0.3 + i * 0.22;
    ctx.moveTo(0, yForH(h)); for (let x = 0; x <= TEX_W; x += 16) ctx.lineTo(x, yForH(h + n(x / TEX_W) * 0.06));
    for (let x = TEX_W; x >= 0; x -= 16) ctx.lineTo(x, yForH(h - 0.12)); ctx.closePath(); ctx.fill();
  });
  ctx.filter = 'none';
  // sparse fine incised lines
  for (let i = 0; i < (MOBILE ? 50 : 90); i++) {
    const y = yForH(0.05 + 0.9 * i / 90), n = noise1(i + 90, 3);
    ctx.strokeStyle = 'rgba(200,190,220,.18)'; ctx.lineWidth = 0.8; wobblyLine(ctx, y, 2, n, 1);
    bctx.strokeStyle = 'rgba(30,30,30,.6)'; bctx.lineWidth = 1.2; wobblyLine(bctx, y, 2, n, 1);
  }
  interior(ctx, '#a3141f', '#5c0b12');
  return [c, b];
}
// raw porcelain: warm off-white, faint slip streaks, strong throwing rings
function paintClay() {
  const [c, ctx] = canvas(), [b, bctx] = canvas();
  throwingRings(bctx, 22);
  ctx.fillStyle = '#ebe5db'; ctx.fillRect(0, 0, TEX_W, TEX_H);
  for (let y = 0; y < TEX_H; y += 3) { const v = 1 - y / TEX_H, a = 0.05 + 0.05 * Math.sin(v * 160); ctx.fillStyle = `rgba(170,150,130,${a.toFixed(3)})`; ctx.fillRect(0, y, TEX_W, 1); }
  for (let i = 0; i < 6000; i++) { ctx.fillStyle = `rgba(120,100,85,${rand() * 0.08})`; ctx.fillRect(rand() * TEX_W, rand() * TEX_H, 2, 2); }
  return [c, b];
}
const PAINTERS = [paintBreakaway, paintTanami, paintKimberley, paintPakistan, paintLustre, paintClay];

// Lustre film thickness varies around and up the vessel, so the rainbow shifts as it turns
// (a symmetric vessel spinning in place would otherwise show the same view angles forever).
function paintFilm() {
  const w = 512, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'), img = ctx.createImageData(w, h), n1 = noise1(101, 3), n2 = noise1(202, 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h, g = 0.5 + 0.32 * n1(u + v * 0.35) + 0.18 * Math.sin((v * 3 + n2(u)) * Math.PI * 2);
    const k = (y * w + x) * 4, val = Math.max(0, Math.min(255, g * 255));
    img.data[k] = img.data[k + 1] = img.data[k + 2] = val; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); return c;
}

function texture(c, srgb) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- scene
export function start({ series, screens, onBg, practice = null, onPractice = () => {} }) {
  const canvasEl = document.createElement('canvas');
  canvasEl.className = 'series-gl'; canvasEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvasEl);

  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;   // lights are physically based by default since r155
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const TILT = THREE.MathUtils.degToRad(9);          // camera slightly above, looking down 9°
  const DIST = 9;
  camera.position.set(0, Math.sin(TILT) * DIST, Math.cos(TILT) * DIST);
  camera.lookAt(0, 0, 0);

  // lights: warm key upper right, cool rim from behind left, low fill
  const key = new THREE.DirectionalLight(0xffe0c2, 2.6); key.position.set(4, 5, 3);
  const rim = new THREE.DirectionalLight(0xc9dcff, 3.2); rim.position.set(-4, 2.5, -4.5);
  const fill = new THREE.HemisphereLight(0xfff4ea, 0x3a3230, 0.35);
  scene.add(key, rim, fill);

  // geometry: one lathe per series, positions + analytic normals stored once
  const geos = SHAPES.map(sh => new THREE.LatheGeometry(profile(sh), SEGMENTS));
  const targets = geos.map(g => {
    const n = g.attributes.normal.array;
    for (let i = 0; i < n.length; i += 3) if (!(n[i] ** 2 + n[i + 1] ** 2 + n[i + 2] ** 2 > 1e-8) || Number.isNaN(n[i])) { n[i] = 0; n[i + 1] = 1; n[i + 2] = 0; }
    return { pos: g.attributes.position.array.slice(), nor: n.slice() };
  });
  const geo = geos[0].clone();
  geo.attributes.position.setUsage(THREE.DynamicDrawUsage);
  geo.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  geos.forEach(g => g.dispose());

  // textures (colour sRGB, bump linear)
  const maps = PAINTERS.map(p => { const [c, b] = p(); return { map: texture(c, true), bump: texture(b, false) }; });
  maps.forEach(m => { m.map.anisotropy = m.bump.anisotropy = renderer.capabilities.getMaxAnisotropy(); });

  const mat = new THREE.MeshPhysicalMaterial({
    map: maps[0].map, bumpMap: maps[0].bump, bumpScale: 1,
    roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12, sheen: 0.15, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xfff1e6),
    transmission: 0.05, thickness: 0.25, attenuationColor: new THREE.Color(0xffd6b8), attenuationDistance: 0.6, ior: 1.5,
    iridescence: 0, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 800], iridescenceThicknessMap: texture(paintFilm(), false),
    side: THREE.DoubleSide,
  });
  // blend each series' colour and bump maps in the shader, so textures morph with the shape
  const uni = { mapB: { value: maps[1].map }, bumpB: { value: maps[1].bump }, uMix: { value: 0 },
    uPractice: { value: 0 }, uIncise: { value: 0 }, uGlaze: { value: 0 }, uV0: { value: vForHeight(0) }, uV1: { value: V_OUTER_END } };
  const MIX = 'mix( texture2D( bumpMap, $1 ), texture2D( bumpB, $1 ), bumpMixAt( $1 ) )';
  const HEAD = `uniform sampler2D mapB;
uniform sampler2D bumpB;
uniform float uMix, uPractice, uIncise, uGlaze, uV0, uV1;
// practice: B (incised lines / glaze) is revealed below an edge that climbs the outer wall, then the inside
float revealAt( float v, float k ) { float e = mix( uV0 - 0.03, 1.03, k ); return 1.0 - smoothstep( e - 0.012, e + 0.012, v ); }
float mapMixAt( vec2 uv ) { return uPractice > 0.5 ? revealAt( uv.y, uGlaze ) : uMix; }
float bumpMixAt( vec2 uv ) { return uPractice > 0.5 ? revealAt( uv.y, uIncise ) : uMix; }
`;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uni);
    sh.fragmentShader = HEAD + sh.fragmentShader
      .replace('#include <bumpmap_pars_fragment>', THREE.ShaderChunk.bumpmap_pars_fragment.replace(/texture2D\(\s*bumpMap,\s*([^)]*?)\s*\)/g, MIX))
      .replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'mix( texture2D( map, vMapUv ), texture2D( mapB, vMapUv ), mapMixAt( vMapUv ) )'));
  };

  const vessel = new THREE.Mesh(geo, mat);
  // soft contact shadow: baked radial gradient on a plane under the foot
  const sc = document.createElement('canvas'); sc.width = sc.height = 256;
  const sctx = sc.getContext('2d'), rg = sctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  rg.addColorStop(0, 'rgba(0,0,0,.42)'); rg.addColorStop(0.45, 'rgba(0,0,0,.18)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = rg; sctx.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; shadow.renderOrder = -1;

  const spin = new THREE.Group(); spin.add(vessel);
  const stage = new THREE.Group(); stage.add(spin, shadow);
  scene.add(stage);

  // ---------------------------------------------------------------- state
  const cols = SERIES.map(s => new THREE.Color(s.bg));
  const pageBg = new THREE.Color('#f4f1ec');
  const pos = geo.attributes.position.array, nor = geo.attributes.normal.array;
  let lastA = -1, lastB = -1, lastT = -1;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; }, { passive: true });

  function morph(a, b, t, matT = t) {
    if (!(a === lastA && b === lastB && Math.abs(t - lastT) < 1e-4)) {
      const A = targets[a], B = targets[b], it = 1 - t;
      for (let i = 0; i < pos.length; i++) { pos[i] = A.pos[i] * it + B.pos[i] * t; nor[i] = A.nor[i] * it + B.nor[i] * t; }
      geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
      if (a !== lastA || b !== lastB) { mat.map = maps[a].map; mat.bumpMap = maps[a].bump; uni.mapB.value = maps[b].map; uni.bumpB.value = maps[b].bump; }
      lastA = a; lastB = b; lastT = t;
    }
    uni.uMix.value = t;
    const ma = MATS[a], mb = MATS[b], L = (k) => ma[k] * (1 - matT) + mb[k] * matT;
    mat.roughness = L('roughness'); mat.clearcoat = L('clearcoat'); mat.sheen = L('sheen');
    mat.transmission = L('transmission'); mat.iridescence = L('iridescence'); mat.bumpScale = L('bumpScale') * (MOBILE ? 0.6 : 1);
  }

  // Scroll model: hold each vessel while its screen is centred, morph in the gap between screens.
  // The vessel's screen position follows the .piece box of the screens it sits between,
  // so it always lands in the slot opposite the text.
  const tmp = new THREE.Vector3(), dir = new THREE.Vector3();
  function frameState() {
    const vh = innerHeight, mid = vh / 2;
    const rects = screens.map(s => s.getBoundingClientRect());
    const boxes = screens.map(s => s.querySelector('.piece').getBoundingClientRect());
    const centers = rects.map(r => r.top + r.height / 2);
    let i = 0; while (i < centers.length - 2 && centers[i + 1] <= mid) i++;
    const raw = (mid - centers[i]) / (centers[i + 1] - centers[i]);
    const t = smooth(0.22, 0.78, raw);
    // before the first screen / after the last, stay on the end vessel
    const tt = Math.min(1, Math.max(0, t));
    // canvas fades in as the first screen arrives and out as the last one leaves
    const fadeIn = Math.min(1, Math.max(0, (vh * 0.85 - rects[0].top) / (vh * 0.4)));
    const fadeOut = Math.min(1, Math.max(0, (rects[rects.length - 1].bottom - vh * 0.3) / (vh * 0.35)));
    // background: from the page colour into Breakaway, then series to series
    const headT = Math.min(1, Math.max(0, (vh * 0.85 - rects[0].top) / (vh * 0.6)));
    return { i, t: tt, opacity: Math.min(fadeIn, fadeOut), boxes, headT };
  }

  function place(state) {
    const { i, t, boxes } = state, A = boxes[i], B = boxes[i + 1];
    // desktop: slide between the alternating slots. Mobile: slots are stacked above their text,
    // so the vessel stays in its slot and cross-fades to the next one instead of sliding over text.
    const pt = MOBILE ? (t < 0.5 ? 0 : 1) : t;
    const cx = A.left + A.width / 2 + ((B.left + B.width / 2) - (A.left + A.width / 2)) * pt;
    const cy = A.top + A.height / 2 + ((B.top + B.height / 2) - (A.top + A.height / 2)) * pt;
    const bh = A.height + (B.height - A.height) * pt;
    const bw = A.width + (B.width - A.width) * pt;
    placeAt(cx, cy, bw, bh, i, i + 1, t);
  }
  function placeAt(cx, cy, bw, bh, i, j, t) {
    // ray from the camera through the box centre, vessel placed at a fixed depth along it
    tmp.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1, 0.5).unproject(camera);
    dir.copy(tmp).sub(camera.position).normalize();
    const D = DIST;
    stage.position.copy(camera.position).addScaledVector(dir, D);
    const worldPerPx = 2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / innerHeight;
    // fit the slot's height (tall forms) and its width (wide bowls / stones)
    const R = MAX_R[i] * (1 - t) + MAX_R[j] * t;
    const scale = Math.min((bh * 0.94 * worldPerPx) / MAX_H, (bw * 0.9 * worldPerPx) / (2 * R));
    stage.scale.setScalar(scale);
    const hNow = SHAPES[i].H * (1 - t) + SHAPES[j].H * t;
    spin.position.y = 0; stage.position.y -= (hNow / 2) * scale;   // centre the vessel on the box
    const rA = SHAPES[i].r(0.5), rB = SHAPES[j].r(0.5);
    const rr = Math.max(0.35, (rA * (1 - t) + rB * t)) * 2.6;
    shadow.scale.set(rr, rr, 1);
    // projected screen box of the vessel (for layout checks; exposed on window.__series3d)
    let l = 1e9, r2 = -1e9, tp = 1e9, bt = -1e9;
    stage.updateMatrixWorld(true);
    for (const [x, y, z] of [[-R, 0, -R], [R, 0, -R], [-R, 0, R], [R, 0, R], [-R, hNow, -R], [R, hNow, -R], [-R, hNow, R], [R, hNow, R]]) {
      tmp.set(x, y, z).applyMatrix4(stage.matrixWorld).project(camera);
      const sx = (tmp.x + 1) / 2 * innerWidth, sy = (1 - tmp.y) / 2 * innerHeight;
      l = Math.min(l, sx); r2 = Math.max(r2, sx); tp = Math.min(tp, sy); bt = Math.max(bt, sy);
    }
    perf.box = { left: l, right: r2, top: tp, bottom: bt };
  }

  // ---------------------------------------------------------------- loop
  let visible = false, running = false, last = performance.now(), raf = 0;
  const perf = { frames: 0, total: 0, worst: 0, samples: [] };
  window.__series3d = perf;
  const perfLog = /[?&#]perf\b/.test(location.href);

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  function tick(now) {
    raf = 0; if (!running) return;
    now = performance.now(); const frameMs = now - last; const dt = Math.min(0.05, frameMs / 1000); last = now;
    let op, spinSpeed = 0.18;
    const pr = practice && practice.getBoundingClientRect();
    if (pr && pr.top < innerHeight && pr.bottom > 0) {
      // ---- studio practice: throw (lump → tulip), incise (lines climb), glaze (colour climbs)
      const vh = innerHeight, p = Math.min(1, Math.max(0, -pr.top / Math.max(1, pr.height - vh)));
      const thrown = smooth(0.03, 0.3, p), incise = smooth(0.36, 0.62, p), glaze = smooth(0.68, 0.95, p);
      const slot = practice.querySelector('.practice-slot').getBoundingClientRect();
      op = Math.min(1, Math.max(0, (Math.min(slot.bottom, vh) - Math.max(slot.top, 0)) / slot.height * 1.6));
      uni.uPractice.value = 1; uni.uIncise.value = incise; uni.uGlaze.value = glaze;
      morph(CLAY, TANAMI, thrown, glaze);
      mat.bumpScale = (MATS[CLAY].bumpScale + (MATS[TANAMI].bumpScale - MATS[CLAY].bumpScale) * incise) * (MOBILE ? 0.6 : 1);  // lines read as carved as soon as they're cut
      if (op > 0.001) placeAt(slot.left + slot.width / 2, slot.top + slot.height / 2, slot.width, slot.height, CLAY, TANAMI, thrown);
      spinSpeed = 0.18 + 3.2 * (1 - smooth(0.24, 0.34, p));          // the wheel spins while throwing
      onPractice(p);
    } else {
      // ---- series: hold each vessel on its screen, morph between screens
      const s = frameState();
      // page background + text tone follow the same progress as the vessel
      const bg = s.headT < 1 ? pageBg.clone().lerp(cols[0], s.headT) : cols[s.i].clone().lerp(cols[s.i + 1], s.t);
      onBg(bg);
      op = s.opacity * (MOBILE ? smooth(0, 0.32, Math.abs(s.t - 0.5)) : 1);
      uni.uPractice.value = 0;
      if (op > 0.001) { morph(s.i, s.i + 1, s.t); place(s); }
    }
    canvasEl.style.opacity = op.toFixed(3);
    if (op > 0.001) {
      mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;
      spin.rotation.y += dt * spinSpeed;                              // idle spin (fast on the wheel)
      spin.rotation.y = spin.rotation.y % (Math.PI * 2);
      vessel.rotation.y = scrollY * 0.0022;                           // rotation tied to scroll
      stage.rotation.x = mouse.y * 0.12; stage.rotation.z = -mouse.x * 0.08;  // small mouse parallax
      const t0 = performance.now();
      renderer.render(scene, camera);
      const ft = performance.now() - t0; perf.frames++; perf.total += frameMs; perf.worst = Math.max(perf.worst, frameMs); perf.render = (perf.render || []).concat(ft).slice(-240);
      perf.samples.push(frameMs); if (perf.samples.length > 240) perf.samples.shift();
      if (perfLog && perf.frames % 120 === 0) console.info(`[series3d] avg frame ${(perf.samples.reduce((a, b) => a + b, 0) / perf.samples.length).toFixed(1)} ms, render ${ft.toFixed(1)} ms`);
    }
    raf = requestAnimationFrame(tick);
  }
  function setRunning(on) {
    on = on && !document.hidden;
    if (on === running) return; running = on;
    if (on) { last = performance.now(); raf = raf || requestAnimationFrame(tick); }
    else { if (raf) { cancelAnimationFrame(raf); raf = 0; } canvasEl.style.opacity = '0'; }
  }
  // only render while #series or the practice scene is near the viewport, and never in a hidden tab
  const zones = [series, practice].filter(Boolean), near = new Map();
  const io = new IntersectionObserver(es => { es.forEach(e => near.set(e.target, e.isIntersecting)); visible = [...near.values()].some(Boolean); setRunning(visible); }, { rootMargin: '20% 0px' });
  zones.forEach(z => io.observe(z));
  document.addEventListener('visibilitychange', () => setRunning(visible));
  // first frame right away so a reload mid-section is correct
  visible = zones.some(z => { const r = z.getBoundingClientRect(); return r.top < innerHeight * 1.2 && r.bottom > -innerHeight * 0.2; });
  setRunning(visible);
  return { renderer, canvas: canvasEl };
}
