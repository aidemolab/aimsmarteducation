// Scene module: Newton's second law with a dynamics trolley.
// All geometry and textures are procedural (no model or image files).
//
// The kit is modelled in real metres inside the "lab" group, which is scaled
// by S so the shell's camera limits suit it. Coordinates: the track runs along
// +X (the trolley moves towards +X), +Y is up, +Z points towards the default
// camera. The bench top is at y = 0.
//
// Physics comes only from newtons-second-law.model.js; readouts and the
// a = F ÷ m working from newtons-second-law.overlay.js.
//
// Start and Reset are the shell's Play and Restart buttons (labelled in the
// stages file). The scene adds two rules through the shell's page API:
// a run begins paused at t = 0, and Reset also stops the clock.
import {
  runState, dotPositions, extraMasses, RUN_LENGTH, DOT_INTERVAL, MAX_EXTRA_MASSES,
} from './newtons-second-law.model.js';
import { createOverlay } from './newtons-second-law.overlay.js';

const S = 4; // scene units per metre

// ---- Dimensions (metres, close to a real school kit) -------------------------
const TRACK_L = 1.2;           // track length (x from −0.6 to +0.6)
const TRACK_HALF_W = 0.075;
const TRACK_TOP = 0.022;       // running surface height
const GROOVE_Z = 0.05;         // wheel grooves, centred at z = ±GROOVE_Z
const GROOVE_HALF_W = 0.006;
const GROOVE_FLOOR = 0.017;

const BODY_L = 0.24;
const BODY_W = 0.08;
const BODY_H = 0.05;
const BODY_Y = 0.042;          // underside of the body
const WHEEL_R = 0.018;
const WHEEL_W = 0.010;
const WHEEL_X = 0.085;         // axles at x = ±WHEEL_X from the trolley centre
const AXLE_Y = GROOVE_FLOOR + WHEEL_R;
const PLUNGER_Y = BODY_Y + BODY_H / 2;
const PLUNGER_REACH = 0.17;    // plunger tip, ahead of the trolley centre
const TOP_Y = BODY_Y + BODY_H + 0.003; // top of the rubber pad, where masses sit

const MASS_R = 0.032;
const MASS_T = 0.013;
const MASS_SLOT_HALF_W = 0.006;
const PEG_X = [-0.055, 0.055];

const STOP_FACE = 0.562;       // inner face of each end stop's rubber pad (±x)
const END_X = STOP_FACE - PLUNGER_REACH;   // trolley centre when the plunger touches
const START_X = END_X - RUN_LENGTH;        // trolley centre at the start
const DOT_Z = -0.02;
const MAX_DOTS = 160;

const BENCH = { l: 2.4, d: 1.2, t: 0.04, z: 0.12 };

// ---- Colours ------------------------------------------------------------------
const DOT_COLOUR = 0x7fe3ff;
const FORCE_ARROW_COLOUR = 0xff8c1a;

// ---- Force arrow (illustrative, not to scale) ---------------------------------
// Length grows with the force but starts from a minimum, so it is easy to see
// at 1 N: 0.079 m at 1 N, 0.155 m at 5 N, 0.25 m at 10 N.
const ARROW_MIN_L = 0.06;
const ARROW_PER_N = 0.019;
const ARROW_SHAFT_R = 0.011;
const ARROW_HEAD_R = 0.025;
const ARROW_HEAD_L = 0.05;
const ARROW_TAIL_X = -BODY_L / 2 - 0.02; // tail, just behind the rear face (tip ≤ +0.11 m < plunger)
const ARROW_Y = 0.21;          // above the mass pegs (top at about 0.173 m)
const arrowLength = (F) => ARROW_MIN_L + ARROW_PER_N * F;
const HIGHLIGHT_COLOUR = 0xffb45e;

let ctx = null;
const parts = {};
const disposables = [];

function track(...items) {
  disposables.push(...items);
  return items[0];
}

// Deterministic pseudo-random numbers for the procedural textures.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

// ---- Procedural textures ----------------------------------------------------------
// Oak-like bench top: long grain lines with gentle waves, darker late-wood
// bands and short pore flecks, all along the canvas x (the bench length).
function woodTexture(THREE, renderer) {
  const [c, g] = canvas2d(2048, 1024);
  const r = rng(7);
  const base = g.createLinearGradient(0, 0, 0, 1024);
  base.addColorStop(0, '#a8743f');
  base.addColorStop(0.5, '#b8834b');
  base.addColorStop(1, '#a16d3a');
  g.fillStyle = base;
  g.fillRect(0, 0, 2048, 1024);
  // Broad colour bands (growth rings seen edge on).
  for (let i = 0; i < 46; i++) {
    const y = r() * 1024;
    const h = 6 + r() * 40;
    g.fillStyle = `rgba(${r() < 0.5 ? '92,54,24' : '196,146,92'},${0.06 + r() * 0.12})`;
    g.fillRect(0, y, 2048, h);
  }
  // Fine wavy grain lines.
  for (let i = 0; i < 520; i++) {
    const y0 = r() * 1024;
    const amp = 2 + r() * 10;
    const freq = (1 + r() * 3) * Math.PI * 2 / 2048;
    const ph = r() * 6.28;
    g.strokeStyle = `rgba(70,38,14,${0.05 + r() * 0.22})`;
    g.lineWidth = 0.6 + r() * 1.6;
    g.beginPath();
    for (let x = 0; x <= 2048; x += 32) {
      const y = y0 + amp * Math.sin(x * freq + ph) + 3 * Math.sin(x * freq * 3.7 + ph * 2);
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  // Pores: short dark dashes along the grain.
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(60,32,12,${0.1 + r() * 0.25})`;
    g.fillRect(r() * 2048, r() * 1024, 3 + r() * 9, 1);
  }
  const tex = track(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

// Brushed aluminium: fine streaks along the track length, used as a roughness map.
function brushedTexture(THREE) {
  const [c, g] = canvas2d(512, 64);
  const r = rng(11);
  g.fillStyle = 'rgb(150,150,150)';
  g.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 900; i++) {
    const v = 100 + Math.floor(r() * 110);
    g.fillStyle = `rgba(${v},${v},${v},0.5)`;
    g.fillRect(r() * 512, 0, 0.5 + r() * 1.5, 64);
  }
  const tex = track(new THREE.CanvasTexture(c));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 1);
  return tex;
}

// Ruler printed on the track: centimetre ticks, longer at 5 cm and 10 cm,
// numbers every 10 cm. Canvas x runs along the track; the bottom edge of the
// canvas is the front edge of the printed strip.
function rulerTexture(THREE, renderer) {
  const W = 4096;
  const H = 128;
  const [c, g] = canvas2d(W, H);
  const pxPerCm = W / (TRACK_L * 100);
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(18,22,30,0.92)';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.font = '700 40px "Source Sans 3", Arial, sans-serif';
  for (let cm = 0; cm <= TRACK_L * 100; cm++) {
    const x = Math.min(W - 2, Math.max(1, cm * pxPerCm));
    const len = cm % 10 === 0 ? 0.62 : cm % 5 === 0 ? 0.42 : 0.24;
    g.fillRect(x - (cm % 10 === 0 ? 1.5 : 1), H * (1 - len), cm % 10 === 0 ? 3 : 2, H * len);
    if (cm % 10 === 0 && cm > 0 && cm < TRACK_L * 100) g.fillText(String(cm), x, H * 0.31);
  }
  g.textAlign = 'left';
  g.font = '700 30px "Source Sans 3", Arial, sans-serif';
  g.fillText('cm', 12, H * 0.28);
  g.fillRect(0, H - 3, W, 3); // printed base line
  const tex = track(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

// ---- Materials ----------------------------------------------------------------------
function makeMaterials(THREE, renderer) {
  const wood = woodTexture(THREE, renderer);
  wood.repeat.set(1 / BENCH.l, 1 / BENCH.d);
  const m = {
    // Varnished oak bench.
    wood: new THREE.MeshPhysicalMaterial({ map: wood, roughness: 0.55, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.45 }),
    woodEdge: new THREE.MeshStandardMaterial({ color: 0x6e4422, roughness: 0.7 }),
    // Brushed aluminium track: metallic, with streaked roughness along its length.
    aluminium: new THREE.MeshStandardMaterial({ color: 0xd3d9e1, metalness: 0.72, roughness: 0.46, roughnessMap: brushedTexture(THREE) }),
    ruler: new THREE.MeshStandardMaterial({
      map: rulerTexture(THREE, renderer), transparent: true, roughness: 0.6, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }),
    anodised: new THREE.MeshStandardMaterial({ color: 0x3e444d, metalness: 0.6, roughness: 0.5 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x17191d, metalness: 0, roughness: 0.9 }),
    // Painted trolley body with a clear lacquer coat.
    body: new THREE.MeshPhysicalMaterial({ color: 0xb3262a, metalness: 0.0, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.22 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x1f2228, metalness: 0, roughness: 0.62 }),
    tyre: new THREE.MeshStandardMaterial({ color: 0x24272d, metalness: 0, roughness: 0.55 }),
    spoke: new THREE.MeshStandardMaterial({ color: 0xd4d8de, metalness: 0.2, roughness: 0.45 }),
    // Steel parts (axles, pegs, plunger), tuned like the motor's shaft.
    steel: new THREE.MeshStandardMaterial({ color: 0xc3cad3, metalness: 1.0, roughness: 0.22 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe6eaef, metalness: 1.0, roughness: 0.12 }),
    spring: new THREE.MeshStandardMaterial({ color: 0xb8c0ca, metalness: 1.0, roughness: 0.25 }),
    // Brass slotted masses: warm yellow metal, a little rougher than the steel.
    brass: new THREE.MeshStandardMaterial({ color: 0xd2a650, metalness: 0.95, roughness: 0.3 }),
    button: new THREE.MeshPhysicalMaterial({ color: 0xd8dde4, metalness: 0.0, roughness: 0.3, clearcoat: 0.6 }),
  };
  track(...Object.values(m));
  return m;
}

// ---- Geometry helpers -----------------------------------------------------------------
// Box with rounded corners (radius r in plan) and bevelled top and bottom edges
// (bevel b). Plan is w (x) by d (z), height h, sitting on y = 0, centred in x and z.
function roundedBox(THREE, w, h, d, r, b, curveSegments = 6) {
  const s = new THREE.Shape();
  const x0 = -w / 2 + b;
  const y0 = -d / 2 + b;
  const x1 = w / 2 - b;
  const y1 = d / 2 - b;
  const rr = Math.max(0.0001, Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2));
  s.moveTo(x0 + rr, y0);
  s.lineTo(x1 - rr, y0);
  s.absarc(x1 - rr, y0 + rr, rr, -Math.PI / 2, 0, false);
  s.lineTo(x1, y1 - rr);
  s.absarc(x1 - rr, y1 - rr, rr, 0, Math.PI / 2, false);
  s.lineTo(x0 + rr, y1);
  s.absarc(x0 + rr, y1 - rr, rr, Math.PI / 2, Math.PI, false);
  s.lineTo(x0, y0 + rr);
  s.absarc(x0 + rr, y0 + rr, rr, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.0001, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments,
  });
  g.rotateX(-Math.PI / 2); // extrusion (+Z) → +Y
  g.translate(0, b, 0);
  return track(g);
}

// Cylinder along the local X axis, from x0 to x1.
function cylX(THREE, r, x0, x1, segs = 20) {
  const g = track(new THREE.CylinderGeometry(r, r, x1 - x0, segs));
  g.rotateZ(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, 0);
  return g;
}

// Cylinder along the local Z axis, from z0 to z1.
function cylZ(THREE, r, z0, z1, segs = 20) {
  const g = track(new THREE.CylinderGeometry(r, r, z1 - z0, segs));
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, (z0 + z1) / 2);
  return g;
}

function mesh(geo, mat, { cast = true, receive = true, name } = {}) {
  const o = new THREE_REF.Mesh(geo, mat);
  o.castShadow = cast;
  o.receiveShadow = receive;
  if (name) o.name = name;
  return o;
}
let THREE_REF = null;

// ---- Bench ------------------------------------------------------------------------------
function buildBench(THREE, m) {
  const group = new THREE.Group();
  group.name = 'bench';
  const top = mesh(roundedBox(THREE, BENCH.l, BENCH.t, BENCH.d, 0.02, 0.006), m.wood, { cast: false, name: 'bench-top' });
  top.position.set(0, -BENCH.t, BENCH.z);
  // Apron under the front edge, so the bench reads as furniture, not a slab.
  const apron = mesh(track(new THREE.BoxGeometry(BENCH.l - 0.12, 0.09, 0.025)), m.woodEdge, { cast: false, name: 'bench-apron' });
  apron.position.set(0, -BENCH.t - 0.045, BENCH.z + BENCH.d / 2 - 0.05);
  group.add(top, apron);
  return { group, top };
}

// ---- Track --------------------------------------------------------------------------------
function trackProfile(THREE) {
  // Cross-section (z, y), anticlockwise. Two wheel grooves and raised side lips.
  const W = TRACK_HALF_W;
  const T = TRACK_TOP;
  const gz0 = GROOVE_Z - GROOVE_HALF_W;
  const gz1 = GROOVE_Z + GROOVE_HALF_W;
  const pts = [
    [-W, 0], [W, 0], [W, T + 0.004], [W - 0.003, T + 0.007], [W - 0.008, T + 0.007], [W - 0.01, T + 0.004], [W - 0.012, T],
    [gz1, T], [gz1, GROOVE_FLOOR], [gz0, GROOVE_FLOOR], [gz0, T],
    [-gz0, T], [-gz0, GROOVE_FLOOR], [-gz1, GROOVE_FLOOR], [-gz1, T],
    [-W + 0.012, T], [-W + 0.01, T + 0.004], [-W + 0.008, T + 0.007], [-W + 0.003, T + 0.007], [-W, T + 0.004],
  ];
  return new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
}

function buildTrack(THREE, m) {
  const group = new THREE.Group();
  group.name = 'track';
  // No bevel: a bevel would grow the profile and lift the running surface
  // above the printed ruler and the dots.
  const g = track(new THREE.ExtrudeGeometry(trackProfile(THREE), { depth: TRACK_L, bevelEnabled: false }));
  g.rotateY(Math.PI / 2); // extrusion (+Z) → +X
  g.translate(-TRACK_L / 2, 0, 0);
  const rail = mesh(g, m.aluminium, { name: 'track-extrusion' });

  // Printed ruler on the front half of the running surface.
  const rulerW = 0.03;
  const rg = track(new THREE.PlaneGeometry(TRACK_L - 0.004, rulerW));
  rg.rotateX(-Math.PI / 2);
  const ruler = mesh(rg, m.ruler, { cast: false, name: 'ruler' });
  ruler.position.set(0, TRACK_TOP + 0.0002, GROOVE_Z - GROOVE_HALF_W - 0.004 - rulerW / 2);

  // End stops: an anodised block clamped over each end, with a rubber buffer.
  const stops = [1, -1].map((side) => {
    const s = new THREE.Group();
    s.name = side > 0 ? 'end-stop-far' : 'end-stop-near';
    const block = mesh(roundedBox(THREE, 0.03, 0.07, 0.17, 0.004, 0.003), m.anodised);
    block.position.set(0, 0.012, 0);
    const clampGeo = roundedBox(THREE, 0.03, 0.018, 0.012, 0.002, 0.0015);
    const clamps = [-1, 1].map((zs) => {
      const c = mesh(clampGeo, m.anodised);
      c.position.set(0, -0.006, zs * (TRACK_HALF_W + 0.006));
      return c;
    });
    const screw = mesh(cylX(THREE, 0.004, -0.017, 0.017, 16), m.chrome);
    screw.position.set(0, 0.07, 0.06);
    const pad = mesh(cylX(THREE, 0.012, 0, 0.008, 24), m.rubber);
    pad.position.set(-side * 0.015 - (side > 0 ? 0.008 : 0), PLUNGER_Y, 0);
    s.add(block, ...clamps, screw, pad);
    s.position.x = side * (STOP_FACE + 0.008 + 0.015);
    return s;
  });

  group.add(rail, ruler, ...stops);
  return { group, rail, ruler, stops };
}

// ---- Trolley ------------------------------------------------------------------------------
class HelixCurve {
  constructor(THREE, radius, length, turns) {
    this.curve = new THREE.Curve();
    this.curve.getPoint = (t, target = new THREE.Vector3()) => {
      const a = t * turns * Math.PI * 2;
      return target.set(t * length, radius * Math.cos(a), radius * Math.sin(a));
    };
  }
}

function buildWheel(THREE, m, outward) {
  const wheel = new THREE.Group();
  // Tyre: lathe profile (radius, width), axis turned to Z.
  const prof = [
    [0.0055, -WHEEL_W / 2], [0.0155, -WHEEL_W / 2], [WHEEL_R, -WHEEL_W / 2 + 0.0015], [WHEEL_R, WHEEL_W / 2 - 0.0015],
    [0.0155, WHEEL_W / 2], [0.0055, WHEEL_W / 2],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const tg = track(new THREE.LatheGeometry(prof, 40));
  tg.rotateX(Math.PI / 2);
  wheel.add(mesh(tg, m.tyre));
  // Chrome hub and four moulded spokes on the outer face (they show the spin).
  wheel.add(mesh(cylZ(THREE, 0.0065, -WHEEL_W / 2 - 0.0005, WHEEL_W / 2 + 0.0015, 24), m.chrome));
  const spokeGeo = track(new THREE.BoxGeometry(0.0085, 0.0028, 0.0012));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const sp = mesh(spokeGeo, m.spoke, { cast: false });
    sp.position.set(Math.cos(a) * 0.0108, Math.sin(a) * 0.0108, WHEEL_W / 2 + 0.0003);
    sp.rotation.z = a;
    wheel.add(sp);
  }
  // One hub bolt off-centre, so a turning wheel is easy to see even when small.
  const bolt = mesh(cylZ(THREE, 0.0016, WHEEL_W / 2, WHEEL_W / 2 + 0.0025, 12), m.steel, { cast: false });
  bolt.position.set(0.0038, 0, 0);
  wheel.add(bolt);
  wheel.scale.z = outward; // mirror so the spokes face outwards on both sides
  return wheel;
}

function buildTrolley(THREE, m) {
  const group = new THREE.Group();
  group.name = 'trolley';

  // Body: rounded corners in plan, bevelled edges top and bottom.
  const body = mesh(roundedBox(THREE, BODY_L, BODY_H, BODY_W, 0.014, 0.005, 8), m.body, { name: 'trolley-body' });
  body.position.y = BODY_Y;
  // Black rubber top pad and a darker side band.
  const pad = mesh(roundedBox(THREE, BODY_L - 0.03, 0.004, BODY_W - 0.016, 0.008, 0.0012), m.plastic, { name: 'trolley-top-pad' });
  pad.position.y = BODY_Y + BODY_H - 0.001;
  const bandGeo = roundedBox(THREE, BODY_L - 0.02, 0.012, 0.004, 0.0015, 0.001);
  const bands = [-1, 1].map((zs) => {
    const b = mesh(bandGeo, m.plastic);
    b.position.set(0, BODY_Y + 0.006, zs * (BODY_W / 2 + 0.0005));
    return b;
  });

  // Axles, axle brackets and wheels.
  const wheels = [];
  const axles = [];
  const brackGeo = roundedBox(THREE, 0.014, 0.016, 0.006, 0.002, 0.001);
  for (const x of [-WHEEL_X, WHEEL_X]) {
    const axle = mesh(cylZ(THREE, 0.0022, -GROOVE_Z - 0.004, GROOVE_Z + 0.004, 14), m.steel, { name: 'axle' });
    axle.position.set(x, AXLE_Y, 0);
    axles.push(axle);
    group.add(axle);
    for (const zs of [-1, 1]) {
      const br = mesh(brackGeo, m.steel);
      br.position.set(x, AXLE_Y - 0.004, zs * (BODY_W / 2 + 0.002));
      group.add(br);
      const w = buildWheel(THREE, m, zs);
      w.position.set(x, AXLE_Y, zs * GROOVE_Z);
      w.name = `wheel-${x > 0 ? 'front' : 'back'}-${zs > 0 ? 'near' : 'far'}`;
      wheels.push(w);
      group.add(w);
    }
  }

  // Spring plunger at the front: bush, rod, coil spring and end cap.
  const plunger = new THREE.Group();
  plunger.name = 'spring-plunger';
  const fx = BODY_L / 2;
  const bush = mesh(cylX(THREE, 0.0078, fx - 0.004, fx + 0.008, 24), m.plastic);
  const rod = mesh(cylX(THREE, 0.0028, fx + 0.008, PLUNGER_REACH - 0.004, 16), m.steel);
  const helix = new HelixCurve(THREE, 0.0062, 0.03, 7).curve;
  const spring = mesh(track(new THREE.TubeGeometry(helix, 160, 0.0011, 6, false)), m.spring);
  spring.position.x = fx + 0.008;
  const cap = mesh(cylX(THREE, 0.009, PLUNGER_REACH - 0.0045, PLUNGER_REACH, 28), m.chrome);
  plunger.add(bush, rod, spring, cap);
  plunger.position.y = PLUNGER_Y;
  // Release button for the plunger, on top at the front.
  const button = mesh(track(new THREE.CylinderGeometry(0.0055, 0.006, 0.006, 24)), m.button);
  button.position.set(fx - 0.012, BODY_Y + BODY_H + 0.003, 0);

  // Rear eye (for a string or a ticker tape).
  const eye = mesh(track(new THREE.TorusGeometry(0.0055, 0.0013, 8, 24)), m.steel);
  eye.position.set(-BODY_L / 2 - 0.006, PLUNGER_Y, 0);

  // Mass pegs (two, so the masses stack in two neat columns).
  const pegGeo = track(new THREE.CylinderGeometry(0.0042, 0.0042, 0.078, 16));
  const knobGeo = track(new THREE.SphereGeometry(0.0052, 16, 10));
  const pegs = PEG_X.map((x) => {
    const p = new THREE.Group();
    const rodMesh = mesh(pegGeo, m.steel);
    rodMesh.position.y = 0.039;
    const knob = mesh(knobGeo, m.chrome);
    knob.position.y = 0.078;
    p.add(rodMesh, knob);
    p.position.set(x, TOP_Y, 0);
    return p;
  });

  group.add(body, pad, ...bands, plunger, button, eye, ...pegs);
  return { group, body, wheels, axles, plunger, pegs };
}

// ---- Slotted masses ----------------------------------------------------------------------
// A brass disc with a slot from the rim to the centre (so it can slide onto a peg).
function slottedMassGeometry(THREE) {
  const R = MASS_R;
  const h = MASS_SLOT_HALF_W;
  const a = Math.asin(h / R);
  const s = new THREE.Shape();
  s.absarc(0, 0, R, a, Math.PI * 2 - a, false);
  s.lineTo(0, -h);
  s.absarc(0, 0, h, -Math.PI / 2, -Math.PI * 1.5, true);
  s.lineTo(R * Math.cos(a), h);
  const b = 0.0012;
  const g = track(new THREE.ExtrudeGeometry(s, {
    depth: MASS_T - 2 * b - 0.0004, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelSegments: 3, curveSegments: 40,
  }));
  g.rotateX(-Math.PI / 2);
  g.translate(0, b, 0);
  return g;
}

// Slot direction for the i-th mass: staggered either side of the camera direction.
function slotAngle(i) {
  return -Math.PI / 2 + (i % 2 ? 0.45 : -0.35) + (Math.floor(i / 2) % 2 ? 0.25 : 0);
}

function buildMasses(THREE, m) {
  const geo = slottedMassGeometry(THREE);
  const onTrolley = new THREE.InstancedMesh(geo, m.brass, MAX_EXTRA_MASSES);
  onTrolley.name = 'slotted-masses';
  onTrolley.castShadow = onTrolley.receiveShadow = true;
  const mat4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < MAX_EXTRA_MASSES; i++) {
    const peg = i % 2;
    const level = Math.floor(i / 2);
    q.setFromAxisAngle(up, slotAngle(i));
    mat4.compose(new THREE.Vector3(PEG_X[peg], TOP_Y + level * MASS_T, 0), q, one);
    onTrolley.setMatrixAt(i, mat4);
  }
  onTrolley.count = 0;

  // Spare masses waiting on the bench, near the start of the track.
  const spare = new THREE.InstancedMesh(geo, m.brass, 3);
  spare.name = 'spare-masses';
  spare.castShadow = spare.receiveShadow = true;
  for (let i = 0; i < 3; i++) {
    q.setFromAxisAngle(up, slotAngle(i) + 0.6);
    mat4.compose(new THREE.Vector3(0, i * MASS_T, 0), q, one);
    spare.setMatrixAt(i, mat4);
  }
  spare.position.set(0.22, 0, 0.2);
  return { onTrolley, spare };
}

// ---- Effects: force arrow and dots ----------------------------------------------------------
function basicMat(THREE, colour, opacity = 1) {
  return track(new THREE.MeshBasicMaterial({ color: colour, transparent: opacity < 1, opacity, toneMapped: false }));
}

function buildEffects(THREE) {
  // Force arrow on the trolley: a thick arrow above it, starting just behind its
  // rear and pointing the way the force acts (+x). It sits above the mass pegs
  // and the tallest stack of masses, and its tip never passes the plunger, so it
  // stays clear of the end stops.
  // Local origin = the tip; the arrow extends back along −x.
  const arrow = new THREE.Group();
  arrow.name = 'force-arrow';
  const am = track(new THREE.MeshStandardMaterial({
    color: FORCE_ARROW_COLOUR, emissive: FORCE_ARROW_COLOUR, emissiveIntensity: 0.35,
    roughness: 0.45, metalness: 0,
  }));
  const shaft = new THREE.Mesh(cylX(THREE, ARROW_SHAFT_R, -1, 0, 20), am); // unit length, scaled in x
  const headGeo = track(new THREE.ConeGeometry(ARROW_HEAD_R, ARROW_HEAD_L, 28));
  headGeo.rotateZ(-Math.PI / 2);
  headGeo.translate(-ARROW_HEAD_L / 2, 0, 0); // tip at the local origin
  const head = new THREE.Mesh(headGeo, am);
  arrow.add(shaft, head);
  arrow.position.set(ARROW_TAIL_X, ARROW_Y, 0);
  const tail = new THREE.Object3D(); // label anchor, just ahead of the tip (the label sits past the arrow)
  tail.name = 'anchor-force';
  arrow.add(tail);

  // Dots dropped on the track, one every DOT_INTERVAL seconds.
  const dotGeo = track(new THREE.CircleGeometry(0.0055, 24));
  dotGeo.rotateX(-Math.PI / 2);
  const dots = new THREE.InstancedMesh(dotGeo, basicMat(THREE, DOT_COLOUR), MAX_DOTS);
  dots.name = 'dots';
  dots.count = 0;
  dots.frustumCulled = false;
  const ringGeo = track(new THREE.RingGeometry(0.0055, 0.0075, 24));
  ringGeo.rotateX(-Math.PI / 2);
  const rings = new THREE.InstancedMesh(ringGeo, basicMat(THREE, 0x0b1424, 0.8), MAX_DOTS);
  rings.count = 0;
  rings.frustumCulled = false;
  const dotLabel = new THREE.Group();
  const dotAnchor = new THREE.Object3D();
  dotAnchor.name = 'anchor-dots';
  dotLabel.add(dotAnchor);

  return {
    arrow, shaft, head, tail, dots, rings, dotLabel, dotAnchor,
    setForce(F) {
      arrow.visible = F > 0;
      if (!(F > 0)) return;
      const len = arrowLength(F);
      arrow.position.x = ARROW_TAIL_X + len; // tail fixed, tip moves forward
      shaft.position.x = -ARROW_HEAD_L;
      shaft.scale.x = Math.max(0.001, len - ARROW_HEAD_L);
      tail.position.set(0.012, 0, 0);
    },
  };
}

// ---- Lighting (the motor's studio rig, aimed along the track) ------------------------------
function buildLights(THREE, quality) {
  const group = new THREE.Group();
  group.name = 'lights';
  const key = new THREE.DirectionalLight(0xfff2e2, 2.4);
  key.position.set(3, 7, 6);
  key.target.position.set(-0.5, 0, 0);
  key.castShadow = quality > 0;
  key.shadow.mapSize.set(quality > 1 ? 2048 : 1024, quality > 1 ? 2048 : 1024);
  key.shadow.camera.left = -5.5; key.shadow.camera.right = 5.5;
  key.shadow.camera.top = 3.2; key.shadow.camera.bottom = -3.2;
  key.shadow.camera.near = 2; key.shadow.camera.far = 20;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  const rim = new THREE.DirectionalLight(0xa9c6ff, 1.1);
  rim.position.set(-5, 3, -5);
  const fill = new THREE.DirectionalLight(0xe6ecf5, 0.45);
  fill.position.set(-4, 2, 6);
  const hemi = new THREE.HemisphereLight(0xdfe6f0, 0x0a1020, 0.25);
  group.add(key, key.target, rim, fill, hemi);
  return { group, key };
}

function anchorAt(THREE, parent, name, x, y, z, normal) {
  const o = new THREE.Object3D();
  o.name = `anchor-${name}`;
  o.position.set(x, y, z);
  if (normal) o.userData.normal = normal;
  parent.add(o);
  return o;
}

// ---- Scene state --------------------------------------------------------------------------
let stageIndex = 0;
let stageData = null;
let overlay = null;
let api = null;              // shell API, once the shell is ready
const sliders = { force: 5, mass: 1 };
let showDots = true;
let showForce = true;
let highlightClock = 0;      // real seconds in stage 1, for the component highlights
let captionShown = null;
let shownMasses = -1;

// Force and mass in use: a stage can fix either one (its "lab" values in the
// stages file); otherwise the slider value is used.
function inputs() {
  const lab = stageData?.lab || {};
  return {
    force: typeof lab.force === 'number' ? lab.force : sliders.force,
    mass: typeof lab.mass === 'number' ? lab.mass : sliders.mass,
  };
}

function frame(t) {
  const { force, mass } = inputs();
  return { force, mass, extra: extraMasses(mass), run: runState(force, mass, t) };
}

// Back to the start, clock stopped (used by Reset, stage changes and new values).
function resetRun() {
  if (!api) return;
  api.sim.playing = false;
  api.sim.t = 0;
  api.controlsUi?.syncPlay();
}

// ---- Part labels: no overlaps, nothing off the edge ----------------------------------
// Part labels (the kit in stage 1, the masses on the trolley in stage 3) show only
// while the trolley waits at the start, so they never travel with it (see update()).
// While they show, this runs after the shell has placed the labels each frame and
// picks a spot for each one (right or left of its point, above or below, raised one
// or two rows with a leader line) so it stays inside the 3D view and clear of the
// other labels and the overlay panels. It fits in as many labels as it can, earlier
// ones in PART_LABEL_ORDER first; a label with no clear spot from the current camera
// angle is left out. The layout is worked out again only when a label's point, the
// view size or the obstacles move. The shell leaves these classes alone for labels
// without userData.labelAutoFlip.
const PART_LABEL_ORDER = ['trolley', 'wheels', 'plunger', 'masses', 'track', 'ruler', 'endStop', 'spareMasses'];
// Spots, nearest first: [flip-x, flip-y, rows raised]. Raised labels get a leader line (CSS).
const LABEL_SPOTS = [0, 1, 2].flatMap((lift) => [[false, false, lift], [true, false, lift], [false, true, lift], [true, true, lift]]);
const LABEL_MARGIN = 4;          // px kept clear of the view's edges and between labels
const LABEL_SEARCH_LIMIT = 20000; // search steps per layout, so a layout never stalls a frame
const labelSizes = new Map();
let labelLayout = { key: '', spots: new Map() };

// Best set of spots: most labels shown, then earlier labels and nearer spots preferred.
function chooseLabelSpots(items, clash) {
  const weight = (i, j) => 1000 - 10 * i - j;
  const maxLeft = items.map((_, i) => items.slice(i).reduce((s, _, k) => s + weight(i + k, 0), 0));
  let best = { score: -1, picks: [] };
  const picks = [];
  const placed = [];
  let steps = 0;
  (function search(i, score) {
    if (++steps > LABEL_SEARCH_LIMIT) return;
    if (i === items.length) { if (score > best.score) best = { score, picks: picks.slice() }; return; }
    if (score + maxLeft[i] <= best.score) return;
    items[i].options.forEach((opt, j) => {
      if (placed.some((r) => clash(opt.rect, r))) return;
      picks.push(opt.spot); placed.push(opt.rect);
      search(i + 1, score + weight(i, j));
      picks.pop(); placed.pop();
    });
    picks.push(null);
    search(i + 1, score);
    picks.pop();
  })(0, 0);
  return best.picks;
}

function placePartLabels(viewport) {
  const layer = viewport.querySelector('.aim-labels:not(.aim-labels-fixed)');
  if (!layer || layer.hidden) return;
  const nodes = PART_LABEL_ORDER
    .map((key) => layer.querySelector(`.aim-label[data-key="${key}"]`))
    .filter((node) => node && !node.hidden);
  if (!nodes.length) return;

  const box = viewport.getBoundingClientRect();
  const m = LABEL_MARGIN;
  const inView = (r) => r.l >= m && r.t >= m && r.r <= box.width - m && r.b <= box.height - m;
  const clash = (a, b) => a.l < b.r + m && b.l < a.r + m && a.t < b.b + m && b.t < a.b + m;
  const local = (el) => {
    const r = el.getBoundingClientRect();
    return { l: r.left - box.left, t: r.top - box.top, r: r.right - box.left, b: r.bottom - box.top };
  };
  // Obstacles: overlay panels and the notice, plus labels this step does not move (the force and dots labels).
  const obstacles = [...viewport.querySelectorAll('.aim-overlay > *, .aim-notice, .aim-badges > li, .aim-labels .aim-label:not([hidden]) span')]
    .filter((el) => !nodes.includes(el.parentElement) && el.offsetWidth > 0 && el.offsetHeight > 0)
    .map(local);

  const items = nodes.map((node) => {
    const pill = node.firstElementChild;
    const text = pill.textContent;
    let size = labelSizes.get(node.dataset.key);
    if (!size || size.text !== text) {
      size = { text, w: pill.offsetWidth, h: pill.offsetHeight };
      labelSizes.set(node.dataset.key, size);
    }
    const [, x, y] = /translate\(([-\d.e]+)px,\s*([-\d.e]+)px\)/.exec(node.style.transform) || [];
    return { node, size, px: Number(x), py: Number(y) };
  }).filter((it) => Number.isFinite(it.px) && Number.isFinite(it.py));

  const r1 = (v) => Math.round(v);
  const key = [r1(box.width), r1(box.height),
    ...items.map((it) => `${it.node.dataset.key}:${r1(it.px)},${r1(it.py)},${it.size.w}`),
    ...obstacles.map((o) => `${r1(o.l)},${r1(o.t)},${r1(o.r)},${r1(o.b)}`)].join('|');

  if (key !== labelLayout.key) {
    for (const it of items) {
      // Pill offsets from the point, as in the CSS: 10px across and 6px up or down (shell),
      // or raised 28px a row with no sideways offset (nsl-lift-*, this topic's CSS).
      const rectFor = ([fx, fy, lift]) => {
        const dx = lift ? 0 : 10;
        const dy = 6 + 28 * lift;
        const l = fx ? it.px - dx - it.size.w : it.px + dx;
        const t = fy ? it.py + dy : it.py - dy - it.size.h;
        return { l, t, r: l + it.size.w, b: t + it.size.h };
      };
      it.options = LABEL_SPOTS.map((spot) => ({ spot, rect: rectFor(spot) }))
        .filter((o) => inView(o.rect) && !obstacles.some((ob) => clash(o.rect, ob)));
    }
    const picks = chooseLabelSpots(items, clash);
    labelLayout = { key, spots: new Map(items.map((it, i) => [it.node, picks[i] ?? null])) };
  }

  for (const it of items) {
    const spot = labelLayout.spots.get(it.node);
    if (!spot) { it.node.hidden = true; continue; }
    it.node.classList.toggle('aim-label-flip-x', spot[0]);
    it.node.classList.toggle('aim-label-flip-y', spot[1]);
    it.node.classList.toggle('nsl-lift-1', spot[2] === 1);
    it.node.classList.toggle('nsl-lift-2', spot[2] === 2);
  }
}

function connectShell(root) {
  root.addEventListener('aim-ready', (e) => {
    api = e.detail;
    const viewport = root.querySelector('.aim-viewport');
    if (viewport) api.addHook('post', () => placePartLabels(viewport));
    resetRun(); // the shell starts its clock running; a run waits for Start
    // Reset: the shell sets t = 0; also stop, so the trolley waits at the start.
    root.querySelector('[data-control="restart"]')?.addEventListener('click', () => resetRun());
    // Start after a finished run: begin a new run from the start.
    root.querySelector('[data-control="play"]')?.addEventListener('click', () => {
      if (api.sim.playing && frame(api.sim.t).run.finished) api.sim.t = 0;
    });
  }, { once: true });
}

function highlightGroups(m) {
  return {
    trolley: [m.body, m.plastic, m.button],
    wheels: [m.tyre, m.spoke, m.chrome],
    plunger: [m.spring, m.steel],
    track: [m.aluminium, m.anodised],
    masses: [m.brass],
  };
}

// ---- Scene interface -------------------------------------------------------------------
export default {
  id: 'newtons-second-law',

  init(context) {
    ctx = context;
    const { THREE, root, quality, scene, renderer } = context;
    THREE_REF = THREE;
    scene.environmentIntensity = 0.55;
    // Close-up views of the trolley need the camera nearer than the shell's default limit.
    context.controls.minDistance = 0.9;
    context.controls.maxDistance = 14;
    const m = makeMaterials(THREE, renderer);
    parts.materials = m;

    const lights = buildLights(THREE, quality);
    const bench = buildBench(THREE, m);
    const trackParts = buildTrack(THREE, m);
    const trolley = buildTrolley(THREE, m);
    const masses = buildMasses(THREE, m);
    const effects = buildEffects(THREE);
    trolley.group.add(masses.onTrolley, effects.arrow);

    const lab = new THREE.Group();
    lab.name = 'lab';
    lab.scale.setScalar(S);
    lab.add(bench.group, trackParts.group, trolley.group, masses.spare, effects.dots, effects.rings, effects.dotLabel);
    root.add(lights.group, lab);

    Object.assign(parts, { lights, bench, track: trackParts, trolley, masses, effects, lab });
    parts.highlight = highlightGroups(m);
    for (const mat of Object.values(m)) if (mat.emissive) mat.userData.baseEmissive = mat.emissive.getHex();

    overlay = context.overlay ? createOverlay(context.overlay) : null;
    const appRoot = context.overlay?.closest('.aim-app');
    if (appRoot) connectShell(appRoot);

    // Label anchors (normal: outward direction, hides a label facing away).
    const tg = trolley.group;
    const massTop = anchorAt(THREE, tg, 'masses', PEG_X[1] + MASS_R * 0.7, TOP_Y + 0.02, MASS_R * 0.7);
    const forceAnchor = effects.tail;
    forceAnchor.userData.labelAlways = true;
    forceAnchor.userData.labelAutoFlip = true;
    forceAnchor.userData.labelClass = 'nsl-label-force';
    effects.dotAnchor.userData.labelAutoFlip = true;
    const labelAnchors = {
      trolley: anchorAt(THREE, tg, 'trolley', -0.07, BODY_Y + BODY_H, BODY_W / 2, [0, 0.5, 1]),
      plunger: anchorAt(THREE, trolley.plunger, 'plunger', PLUNGER_REACH, 0.004, 0.006),
      wheels: anchorAt(THREE, tg, 'wheels', WHEEL_X, AXLE_Y - 0.004, GROOVE_Z + WHEEL_W / 2, [0, 0, 1]),
      masses: massTop,
      spareMasses: anchorAt(THREE, masses.spare, 'spare-masses', 0.02, 3 * MASS_T, 0.02),
      track: anchorAt(THREE, trackParts.group, 'track', 0.3, TRACK_TOP + 0.007, TRACK_HALF_W - 0.004, [0, 0.3, 1]),
      ruler: anchorAt(THREE, trackParts.group, 'ruler', -0.1, TRACK_TOP, 0.03, [0, 1, 0]),
      endStop: anchorAt(THREE, trackParts.stops[0], 'end-stop', 0, 0.082, 0.05),
      force: forceAnchor,
      dots: effects.dotAnchor,
    };
    parts.labelAnchors = labelAnchors;

    // Kit labels belong to stage 1; the masses-on-the-trolley label to stage 3 (Load it).
    parts.kitAnchors = ['trolley', 'plunger', 'wheels', 'spareMasses', 'track', 'ruler', 'endStop'].map((k) => labelAnchors[k]);

    // Views in scene units (metres × S). The trolley starts at x ≈ −1.6.
    // Portrait screens get a view looking more along the track, so all of it fits.
    const view = (p, t) => ({ position: p, target: t });
    const vpEl = context.overlay?.parentElement;
    const portrait = vpEl && vpEl.clientWidth < vpEl.clientHeight;
    return {
      defaultView: portrait ? view([-4.4, 3.2, 2.3], [0.15, -0.3, 0]) : view([-3.3, 2.6, 4.7], [-0.35, 0.15, 0]),
      labelAnchors,
      // Guided tour: the trolley close up → plunger → wheels in the grooves →
      // masses → ruler and dots → along the track from the far end → overview.
      cameraTour: [
        { position: [-0.7, 1.0, 1.6], target: [-1.6, 0.3, 0], move: 2.5, hold: 2.5 },
        { position: [-0.25, 0.55, 0.95], target: [-1.0, 0.27, 0], move: 2.5, hold: 2.5 },
        { position: [-1.15, 0.22, 1.15], target: [-1.3, 0.15, 0.15], move: 2.5, hold: 2.5 },
        { position: [-2.15, 1.3, 0.95], target: [-1.63, 0.5, 0], move: 2.5, hold: 2.5 },
        { position: [0.3, 1.4, 1.3], target: [-0.5, 0.09, 0], move: 2.5, hold: 2.5 },
        { position: [3.7, 1.3, 1.7], target: [0, 0.1, 0], move: 3.0, hold: 2.0 },
        portrait ? { position: [-4.4, 3.2, 2.3], target: [0.15, -0.3, 0], move: 3.0, hold: 0.5 }
          : { position: [-3.3, 2.6, 4.7], target: [-0.35, 0.15, 0], move: 3.0, hold: 0.5 },
      ],
    };
  },

  update(t, state) {
    const { force, mass, extra, run } = frame(t);
    const { trolley, masses, effects, materials: m } = parts;

    // Trolley position and wheel spin (rolling without slipping: angle = x ÷ r).
    trolley.group.position.x = START_X + run.x;
    const spin = -run.x / WHEEL_R;
    for (const w of trolley.wheels) w.rotation.z = spin;

    // Slotted masses on the trolley.
    if (extra !== shownMasses) {
      masses.onTrolley.count = extra;
      shownMasses = extra;
    }
    // Part labels only while the trolley waits at the start (before Start, after Reset).
    const atStart = !(run.x > 0);
    parts.labelAnchors.masses.visible = extra > 0 && stageIndex === 2 && atStart;
    for (const a of parts.kitAnchors) a.visible = stageIndex === 0 && atStart;
    parts.labelAnchors.masses.position.y = TOP_Y + Math.ceil(extra / 2) * MASS_T + 0.004;

    // Force arrow (illustrative length) and its label, in every stage.
    effects.setForce(showForce ? force : 0);
    effects.tail.userData.label = `F = ${force.toFixed(1)} N`;

    // Dots: one every DOT_INTERVAL s at the trolley's rear position at that time.
    const xs = showDots ? dotPositions(run.a, run.tRun) : [];
    const n = Math.min(xs.length, MAX_DOTS);
    if (n !== effects.dots.count || state?.playing) {
      const mat4 = effects._m || (effects._m = new THREE_REF.Matrix4());
      const x0 = START_X - BODY_L / 2;
      for (let i = 0; i < n; i++) {
        mat4.makeTranslation(x0 + xs[i], TRACK_TOP + 0.0004, DOT_Z);
        effects.dots.setMatrixAt(i, mat4);
        effects.rings.setMatrixAt(i, mat4);
      }
      effects.dots.count = effects.rings.count = n;
      effects.dots.instanceMatrix.needsUpdate = effects.rings.instanceMatrix.needsUpdate = true;
    }
    // The dots label sits on the third dot once the gaps can be seen.
    effects.dotLabel.visible = n >= 4 && stageIndex > 0;
    if (n >= 4) effects.dotAnchor.position.set(START_X - BODY_L / 2 + xs[2], TRACK_TOP, DOT_Z);

    // Stage 1: pulse each part in turn, with a caption (real time, not run time).
    for (const mat of Object.values(m)) if (mat.emissive) mat.emissiveIntensity = 0;
    const list = stageData?.highlights;
    if (list?.length) {
      highlightClock += state?.uiDt || 0;
      const idx = Math.floor(highlightClock / 2.5) % list.length;
      const pulse = 0.16 + 0.2 * (0.5 - 0.5 * Math.cos((2 * Math.PI * highlightClock) / 1.25));
      for (const mat of parts.highlight[list[idx].part] || []) {
        mat.emissive.setHex(HIGHLIGHT_COLOUR);
        mat.emissiveIntensity = pulse;
      }
      if (captionShown !== list[idx].caption) {
        captionShown = list[idx].caption;
        overlay?.setCaption(captionShown);
      }
    }

    // The run ends at the end stop: stop the clock there.
    if (run.finished && state?.playing && api) {
      api.sim.playing = false;
      api.controlsUi?.syncPlay();
    }

    let statusKey = 'ready';
    if (!(run.a > 0)) statusKey = 'noForce';
    else if (run.finished) statusKey = 'finished';
    else if (state?.playing) statusKey = 'running';
    else if (t > 0) statusKey = 'paused';
    overlay?.update({ force, mass, extra, run, statusKey });
  },

  setStage(n, stage, data) {
    stageIndex = n;
    stageData = stage || null;
    highlightClock = 0;
    captionShown = null;
    if (overlay) {
      overlay.setText(data?.ui);
      overlay.setCaption('');
    }
    resetRun();
  },

  setOption(name, value) {
    if (name === 'force' || name === 'mass') {
      const before = inputs();
      sliders[name] = Number(value);
      const after = inputs();
      // A new force or mass starts a fresh run from rest.
      if (before.force !== after.force || before.mass !== after.mass) resetRun();
    }
    if (name === 'dots') showDots = !!value;
    if (name === 'forceArrow') showForce = !!value;
    if (name === 'quality' && parts.lights) parts.lights.key.castShadow = value > 0;
  },

  // Values for automated tests, read from the rendered objects where possible.
  debugState(t) {
    const { force, mass, extra, run } = frame(t);
    const { trolley, masses, effects } = parts;
    const lastDot = effects.dots.count > 0 ? (() => {
      const mm = new THREE_REF.Matrix4();
      effects.dots.getMatrixAt(effects.dots.count - 1, mm);
      return mm.elements[12] - (START_X - BODY_L / 2);
    })() : null;
    return {
      stage: stageIndex,
      t,
      force,
      mass,
      a: run.a,
      tRun: run.tRun,
      tEnd: run.tEnd,
      x: run.x,
      v: run.v,
      finished: run.finished,
      trolleyX: trolley.group.position.x - START_X, // metres travelled, from the 3D object
      wheelAngle: trolley.wheels[0].rotation.z,
      wheelRadius: WHEEL_R,
      extraMasses: extra,
      massesShown: masses.onTrolley.count,
      dots: effects.dots.count,
      lastDotX: lastDot,
      dotInterval: DOT_INTERVAL,
      runLength: RUN_LENGTH,
      forceArrowVisible: effects.arrow.visible,
      playing: api ? api.sim.playing : null,
    };
  },

  dispose() {
    for (const d of disposables) d.dispose?.();
    disposables.length = 0;
    ctx?.overlay?.replaceChildren();
    ctx?.root.clear();
    ctx = null;
  },
};
