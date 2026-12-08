// GCSE Biology heart explainer (AQA 8461 4.2.2): scene module for the AIM explainer
// shell (assets/explainer-shell). Topic files only: the shell is unchanged.
//
// A beating, procedural heart viewed from the front. The cross-section cuts it along
// the coronal plane (z = 0) to show the four chambers, the thicker left ventricle wall
// and the valves. Blood flow particles move in time with the beat: blue through the
// right side to the lungs, red through the left side to the body. "What if?" switches
// show a leaky valve, a blocked coronary artery (with a stent) and a pacemaker fault
// (with an artificial pacemaker). The trace activity lives in heart.trace.js, the
// readout panel in heart.readout.js and the label layout in heart.labels.js.
//
// Illustrative model: the beat, the flow speed and the colours are a teaching
// simplification, not a simulation of real blood flow.
import {
  OUTLINE, SPOTS, VALVES, LUNG_CENTRES, PLAQUE_AT,
  makeSurface, buildOuterGeometry, cavityOutlines, buildCapGeometry, buildPocketGeometry,
  VESSEL_PATHS, VESSEL_RADIUS, VESSEL_BLOOD, buildVesselGeometry, curveOf, coronaryCurve, territoryWeights, buildLungCluster,
} from './heart.model.js';
import { createReadout } from './heart.readout.js';
import { createLabelLayout } from './heart.labels.js';
import { createTrace } from './heart.trace.js';

const COL = {
  muscle: 0xa8434d, cut: 0xb95a64, cavity: 0x5c1c27, cavityDeoxy: 0x283a74, cavityOxy: 0x74222e,
  deoxy: 0x3c62cc, oxy: 0xc8323c, dotDeoxy: 0x5b95ff, dotOxy: 0xff5a5f, valve: 0xf3dfb4,
  coronary: 0xd8343e, plaque: 0xf2d27a, stent: 0xc9d3df, lung: 0xe7a3ac, node: 0xffd166, device: 0xb9c3cf, lowOxygen: [0.42, 0.36, 0.5],
};
// Fractions of one beat: atria squeeze, then ventricles squeeze, then the heart relaxes.
const ATRIA_END = 0.14;
const VENT_END = 0.52;
// Pacemaker fault: a fixed, repeating pattern of uneven beat lengths (deterministic).
const IRREGULAR = [1.0, 0.55, 1.6, 0.7, 2.1, 0.6, 1.15, 0.5, 1.4, 0.85];
const PARTICLES_PER_PATH = 46;
const FLOW_BEATS = 4; // beats for a particle to travel a whole path

let ctx = null;
let THREE = null;
const P = {};          // scene parts
const opt = {
  heartRate: 70, dissect: false, flow: false, labels: true,
  leakyValve: false, blockedArtery: false, stent: false, pacemakerFault: false, artificialPacemaker: false,
};
const beat = { lastT: 0, phase: 0, index: 0, flowPos: 0, leakPos: 0, cut: 3, cutTarget: 3, lungs: 0, lungsTarget: 0, ischaemia: 0 };
let stageIndex = 0;
let stageData = null;
let readout = null;
let labelLayout = null;
let trace = null;
let api = null;
let focus = null; // last what-if switched on, decides the view in stage 4

// ---------------------------------------------------------------- build

function beatMaterial(m) {
  // Atria squeeze above the valve plane, ventricles below; shared by every heart surface.
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uAtr = P.uniforms.uAtr;
    shader.uniforms.uVent = P.uniforms.uVent;
    shader.vertexShader = 'uniform float uAtr;\nuniform float uVent;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float wA = smoothstep(0.05, 0.5, position.y);
      float k = uAtr * wA + uVent * (1.0 - wA);
      vec3 c = mix(vec3(0.25, -0.5, -0.1), vec3(0.0, 0.75, -0.1), wA);
      transformed -= (transformed - c) * (0.06 * k);`);
  };
  m.customProgramCacheKey = () => 'heart-beat';
  return m;
}

function makeMaterials() {
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 3);
  P.cutPlane = plane;
  P.uniforms = { uAtr: { value: 0 }, uVent: { value: 0 } };
  const clip = [plane];
  const m = {
    muscle: beatMaterial(new THREE.MeshPhysicalMaterial({
      color: COL.muscle, vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.32,
      sheen: 0.35, sheenColor: new THREE.Color(0xffb3b8), clippingPlanes: clip,
    })),
    cut: beatMaterial(new THREE.MeshStandardMaterial({ color: COL.cut, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -1, clippingPlanes: clip })),
    cavityR: beatMaterial(new THREE.MeshStandardMaterial({ color: COL.cavity, roughness: 0.6, side: THREE.BackSide, clippingPlanes: clip })),
    cavityL: beatMaterial(new THREE.MeshStandardMaterial({ color: COL.cavity, roughness: 0.6, side: THREE.BackSide, clippingPlanes: clip })),
    deoxy: new THREE.MeshPhysicalMaterial({ color: COL.deoxy, roughness: 0.38, clearcoat: 0.4, side: THREE.DoubleSide, clippingPlanes: clip }),
    oxy: new THREE.MeshPhysicalMaterial({ color: COL.oxy, roughness: 0.38, clearcoat: 0.4, side: THREE.DoubleSide, clippingPlanes: clip }),
    coronary: beatMaterial(new THREE.MeshPhysicalMaterial({ color: COL.coronary, roughness: 0.35, clearcoat: 0.5, clippingPlanes: clip })),
    valve: new THREE.MeshStandardMaterial({ color: COL.valve, roughness: 0.55, side: THREE.DoubleSide }),
    plaque: new THREE.MeshStandardMaterial({ color: COL.plaque, roughness: 0.8, clippingPlanes: clip }),
    stent: new THREE.MeshStandardMaterial({ color: COL.stent, metalness: 0.9, roughness: 0.3, wireframe: true, clippingPlanes: clip }),
    lung: new THREE.MeshPhysicalMaterial({ color: COL.lung, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color(0xffd1d6), transparent: true, opacity: 0 }),
    node: new THREE.MeshStandardMaterial({ color: COL.node, emissive: COL.node, emissiveIntensity: 0.2, roughness: 0.4 }),
    device: new THREE.MeshStandardMaterial({ color: COL.device, metalness: 0.75, roughness: 0.3 }),
    lead: new THREE.MeshStandardMaterial({ color: 0xe9edf2, roughness: 0.5 }),
    // The trace cell is drawn on top, so it stays visible behind the heart and inside vessels.
    cell: new THREE.MeshStandardMaterial({ color: COL.dotDeoxy, emissive: COL.dotDeoxy, emissiveIntensity: 0.9, roughness: 0.3, depthTest: false }),
    pick: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    highlight: new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.22, depthWrite: false }),
  };
  return m;
}

function buildLights(quality) {
  const g = new THREE.Group();
  const key = new THREE.DirectionalLight(0xfff4ea, 2.1);
  key.position.set(3.5, 5, 6);
  const fill = new THREE.DirectionalLight(0xbfd2ff, 0.7);
  fill.position.set(-5, 1.5, 3);
  const rim = new THREE.DirectionalLight(0xffc7c7, 1.0);
  rim.position.set(-1, 3, -6);
  g.add(key, fill, rim, new THREE.HemisphereLight(0xdfe8ff, 0x2a1418, quality > 0 ? 0.55 : 0.75));
  return g;
}

function anchor(name, pos) {
  const o = new THREE.Object3D();
  o.name = `label-${name}`;
  o.position.set(...pos);
  P.heart.add(o);
  return o;
}

function buildHeart(m) {
  const heart = new THREE.Group();
  heart.name = 'heart';
  P.heart = heart;
  const surf = makeSurface(THREE);
  P.surf = surf;
  const cav = cavityOutlines();

  // Body: outer surface, cut face and the two cavity pockets.
  const outerGeom = buildOuterGeometry(THREE, surf);
  P.outer = new THREE.Mesh(outerGeom, m.muscle);
  P.territory = territoryWeights(THREE, outerGeom);
  P.cap = new THREE.Mesh(buildCapGeometry(THREE, surf, cav), m.cut);
  P.pocketR = new THREE.Mesh(buildPocketGeometry(THREE, cav.right, 0.36), m.cavityR);
  P.pocketL = new THREE.Mesh(buildPocketGeometry(THREE, cav.left, 0.36), m.cavityL);
  const body = new THREE.Group();
  body.name = 'heart-body';
  body.add(P.outer, P.cap, P.pocketR, P.pocketL);
  heart.add(body);
  P.body = body;

  // Vessels, coloured by the blood they carry (blue deoxygenated, red oxygenated).
  P.vessels = {};
  P.curves = Object.fromEntries(Object.keys(VESSEL_PATHS).map((k) => [k, curveOf(THREE, VESSEL_PATHS[k])]));
  const vessels = new THREE.Group();
  vessels.name = 'vessels';
  for (const key of Object.keys(VESSEL_PATHS)) {
    const mesh = new THREE.Mesh(buildVesselGeometry(THREE, key), VESSEL_BLOOD[key] === 'oxy' ? m.oxy : m.deoxy);
    mesh.name = key;
    vessels.add(mesh);
    P.vessels[key] = mesh;
  }
  heart.add(vessels);
  P.vesselGroup = vessels;

  // Coronary arteries on the surface of the heart.
  const coronary = new THREE.Group();
  coronary.name = 'coronary-arteries';
  for (const key of ['right', 'leftDescending', 'leftCircumflex', 'branch']) {
    const r = key === 'branch' ? 0.032 : 0.045;
    coronary.add(new THREE.Mesh(new THREE.TubeGeometry(coronaryCurve(THREE, surf, key), 60, r, 10, false), m.coronary));
  }
  heart.add(coronary);
  P.coronary = coronary;
  // Fatty material inside the artery, and a stent (a mesh tube) that holds it open.
  const pz = surf.frontZ(...PLAQUE_AT) + 0.05;
  const plaque = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 12), m.plaque);
  plaque.position.set(PLAQUE_AT[0], PLAQUE_AT[1], pz);
  plaque.scale.set(1, 1.5, 1);
  const stent = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 12, 4, true), m.stent);
  stent.position.copy(plaque.position);
  stent.rotation.z = -0.25;
  plaque.name = 'fatty-material';
  stent.name = 'stent';
  heart.add(plaque, stent);
  P.plaque = plaque;
  P.stent = stent;

  // Valves (not named in the spec): two flaps per valve, hinged at the opening's edges.
  P.valves = {};
  const flapGeom = (len) => new THREE.BoxGeometry(len, 0.035, 0.32).translate(len / 2, 0, 0);
  for (const [key, v] of Object.entries(VALVES)) {
    const len = Math.abs(v.b[0] - v.a[0]) / 2 + 0.01;
    const flaps = [v.a, v.b].map((h, i) => {
      const pivot = new THREE.Group();
      pivot.name = 'valve';
      pivot.position.set(h[0], h[1], -0.17);
      pivot.rotation.z = i === 0 ? 0 : Math.PI; // flaps point to the middle
      pivot.add(new THREE.Mesh(flapGeom(len), m.valve));
      heart.add(pivot);
      return pivot;
    });
    P.valves[key] = { flaps, dir: v.opens === 'down' ? -1 : 1, open: 0 };
  }

  // Natural pacemaker: a group of cells in the wall of the right atrium.
  const node = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 12), m.node);
  node.position.set(-0.92, 1.05, surf.frontZ(-0.92, 1.05) - 0.02);
  node.name = 'pacemaker-cells';
  heart.add(node);
  P.node = node;
  // Artificial pacemaker: a small device with a lead into the right atrium (illustrative position).
  const device = new THREE.Group();
  device.name = 'artificial-pacemaker';
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.14), m.device);
  box.position.set(-2.15, 2.55, 0.35);
  const leadCurve = curveOf(THREE, [[-1.86, 2.48, 0.32], [-1.3, 2.62, 0.1], [-0.96, 2.4, -0.15], [-0.93, 1.6, -0.1], [-0.92, 1.0, -0.12]]);
  const lead = new THREE.Mesh(new THREE.TubeGeometry(leadCurve, 40, 0.025, 8, false), m.lead);
  P.leadCurve = leadCurve;
  device.add(box, lead);
  heart.add(device);
  P.device = device;
  P.deviceBox = box;

  // Lungs: alveoli clusters at the ends of the pulmonary arteries and veins.
  const lungs = new THREE.Group();
  lungs.name = 'lungs';
  lungs.add(buildLungCluster(THREE, m.lung, LUNG_CENTRES.right, false), buildLungCluster(THREE, m.lung, LUNG_CENTRES.left, true));
  heart.add(lungs);
  P.lungs = lungs;

  buildFlow(m);
  buildCell(m);
  buildAnchors();
  return heart;
}

// Blood flow paths (heart-local): through the right side to the lungs, and from the
// lungs through the left side to the body.
const FLOW_PATHS = {
  rightSup: [[-0.96, 2.45, -0.15], [-0.92, 1.4, -0.1], [-0.92, 0.72, -0.18], [-0.84, 0.2, -0.18], [-0.78, -0.35, -0.18],
    [-0.62, -0.72, -0.18], [-0.32, -0.3, -0.18], [-0.27, 0.6, -0.1], [-0.27, 1.42, 0.16], [-0.18, 1.82, 0.12], [-0.1, 2.05, -0.45],
    [-0.8, 2.02, -0.52], [-1.6, 1.92, -0.56], [-2.4, 1.6, -0.6]],
  rightInf: [[-0.95, -2.0, -0.92], [-1.0, -0.8, -0.98], [-1.0, 0.2, -0.82], [-0.95, 0.5, -0.3], [-0.84, 0.2, -0.18], [-0.78, -0.35, -0.18],
    [-0.62, -0.72, -0.18], [-0.32, -0.3, -0.18], [-0.27, 0.6, -0.1], [-0.27, 1.42, 0.16], [-0.18, 1.82, 0.12], [-0.1, 2.05, -0.45],
    [0.42, 2.02, -0.72], [0.95, 1.98, -0.74], [1.6, 1.92, -0.68], [2.4, 1.55, -0.62]],
  leftA: [[2.4, 1.2, -0.68], [2.3, 1.02, -0.72], [1.65, 0.96, -0.76], [1.05, 0.82, -0.55], [0.92, 0.7, -0.18], [0.8, 0.25, -0.18],
    [0.74, -0.35, -0.18], [0.6, -0.78, -0.18], [0.34, -0.32, -0.18], [0.22, 0.6, -0.1], [0.22, 1.6, -0.05], [0.3, 2.1, -0.15],
    [0.7, 2.42, -0.45], [1.15, 2.3, -0.8], [1.32, 1.8, -1.05], [1.32, 0.8, -1.22], [1.22, -1.7, -1.25]],
  leftB: [[-2.4, 1.2, -0.85], [-2.3, 0.6, -0.9], [-1.4, 0.6, -0.98], [-0.2, 0.62, -0.95], [0.66, 0.66, -0.55], [0.86, 0.6, -0.18],
    [0.8, 0.25, -0.18], [0.74, -0.35, -0.18], [0.6, -0.78, -0.18], [0.34, -0.32, -0.18], [0.22, 0.6, -0.1], [0.22, 1.6, -0.05],
    [0.3, 2.1, -0.15], [0.7, 2.42, -0.45], [1.15, 2.3, -0.8], [1.32, 1.8, -1.05], [1.32, 0.8, -1.22], [1.22, -1.7, -1.25]],
};
// Backflow through a leaky left valve: from the left ventricle up into the left atrium.
const LEAK_PATH = [[0.74, -0.3, -0.12], [0.8, 0.25, -0.12], [0.86, 0.72, -0.12]];

function buildFlow(m) {
  const dot = new THREE.SphereGeometry(0.048, 10, 8);
  P.flow = [];
  const group = new THREE.Group();
  group.name = 'blood-flow';
  for (const [key, pts] of Object.entries(FLOW_PATHS)) {
    const curve = curveOf(THREE, pts);
    const blood = key.startsWith('right') ? COL.dotDeoxy : COL.dotOxy;
    const mesh = new THREE.InstancedMesh(dot, new THREE.MeshStandardMaterial({ color: blood, emissive: blood, emissiveIntensity: 0.35, roughness: 0.35 }), PARTICLES_PER_PATH);
    mesh.frustumCulled = false;
    group.add(mesh);
    P.flow.push({ key, curve, mesh });
  }
  const leakMesh = new THREE.InstancedMesh(dot, new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xff5a5f, emissiveIntensity: 0.6 }), 8);
  leakMesh.frustumCulled = false;
  group.add(leakMesh);
  P.leak = { curve: curveOf(THREE, LEAK_PATH), mesh: leakMesh };
  P.heart.add(group);
  P.flowGroup = group;
}

function buildCell(m) {
  const cell = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), m.cell);
  cell.renderOrder = 10;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.9 }));
  ring.renderOrder = 11;
  cell.add(ring);
  cell.visible = false;
  P.heart.add(cell);
  P.cell = cell;
}

function buildAnchors() {
  const s = P.surf;
  const onSurface = ([x, y]) => [x, y, s.frontZ(x, y) + 0.02];
  P.anchors = {
    rightAtrium: anchor('rightAtrium', onSurface(SPOTS.rightAtrium.surface)),
    rightVentricle: anchor('rightVentricle', onSurface(SPOTS.rightVentricle.surface)),
    leftAtrium: anchor('leftAtrium', onSurface(SPOTS.leftAtrium.surface)),
    leftVentricle: anchor('leftVentricle', onSurface(SPOTS.leftVentricle.surface)),
    aorta: anchor('aorta', [0.72, 2.6, -0.42]),
    venaCava: anchor('venaCava', [-0.96, 2.42, -0.15]),
    pulmonaryArtery: anchor('pulmonaryArtery', [-1.25, 2.12, -0.52]),
    pulmonaryVein: anchor('pulmonaryVein', [1.9, 1.08, -0.72]),
    coronary: anchor('coronary', [0.2, -0.45, s.frontZ(0.2, -0.45) + 0.06]),
    valve: anchor('valve', [-0.83, 0.21, 0.02]),
    lungs: anchor('lungs', [-2.75, 1.85, -0.55]),
    pacemakerCells: anchor('pacemakerCells', [-0.92, 1.12, s.frontZ(-0.92, 1.05) + 0.06]),
    artificialPacemaker: anchor('artificialPacemaker', [-2.15, 2.78, 0.4]),
    plaque: anchor('plaque', [PLAQUE_AT[0], PLAQUE_AT[1] + 0.06, s.frontZ(...PLAQUE_AT) + 0.12]),
    stent: anchor('stent', [PLAQUE_AT[0], PLAQUE_AT[1] + 0.1, s.frontZ(...PLAQUE_AT) + 0.12]),
  };
  // The part each label names, for the label layout and the overlap tests.
  P.labelParts = {
    rightAtrium: [P.body], rightVentricle: [P.body], leftAtrium: [P.body], leftVentricle: [P.body],
    aorta: [P.vessels.aorta], venaCava: [P.vessels.venaCavaSup, P.vessels.venaCavaInf],
    pulmonaryArtery: [P.vessels.pulmonaryTrunk, P.vessels.pulmonaryRight, P.vessels.pulmonaryLeft],
    pulmonaryVein: [P.vessels.pvLeftUpper, P.vessels.pvLeftLower, P.vessels.pvRightUpper, P.vessels.pvRightLower],
    coronary: [P.coronary], valve: Object.values(P.valves).flatMap((v) => v.flaps), lungs: [P.lungs],
    pacemakerCells: [P.node], artificialPacemaker: [P.device], plaque: [P.plaque], stent: [P.stent],
  };
}

// ---------------------------------------------------------------- heartbeat

// Advances the beat from the change in simulation time (so Restart and Animation
// speed work), with uneven beat lengths while the pacemaker is faulty.
function advanceBeat(t) {
  let dt = t - beat.lastT;
  beat.lastT = t;
  if (dt < 0) { // restarted
    beat.phase = 0; beat.index = 0; beat.flowPos = 0; beat.leakPos = 0;
    dt = 0;
  }
  dt = Math.min(dt, 120); // a jump in time (e.g. stepping in tests) still counts every beat
  const irregular = opt.pacemakerFault && !opt.artificialPacemaker;
  let remaining = dt * (opt.heartRate / 60);
  while (remaining > 0) {
    const len = irregular ? IRREGULAR[beat.index % IRREGULAR.length] : 1;
    const step = Math.min(remaining / len, 1 - beat.phase);
    const before = beat.phase;
    beat.phase += step;
    remaining -= step * len;
    // Flow advances with the beat, mostly while the ventricles squeeze.
    beat.flowPos += flowAdvance(before, beat.phase) / FLOW_BEATS;
    beat.leakPos += step;
    if (beat.phase >= 1 - 1e-9) { beat.phase = 0; beat.index++; }
  }
}

// Integral of the pumping profile over [a, b] (one beat integrates to 1).
function flowAdvance(a, b) {
  const F = (x) => {
    // 0.35 of the travel while relaxed or atria squeeze, 0.65 while the ventricles squeeze.
    const vs = Math.min(Math.max(x - ATRIA_END, 0), VENT_END - ATRIA_END);
    const rest = x - vs;
    return 0.65 * (vs / (VENT_END - ATRIA_END)) + 0.35 * (rest / (1 - (VENT_END - ATRIA_END)));
  };
  return F(b) - F(a);
}

function phaseInfo(phase) {
  if (phase < ATRIA_END) return { step: 'atria', atr: Math.sin(Math.PI * phase / ATRIA_END), vent: 0 };
  if (phase < VENT_END) return { step: 'ventricles', atr: 0, vent: Math.sin(Math.PI * (phase - ATRIA_END) / (VENT_END - ATRIA_END)) };
  return { step: 'relax', atr: 0, vent: 0 };
}

// Valve opening 0 (shut) .. 1 (open) for each valve at a phase of the beat.
function valveOpenings(phase) {
  const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  // Valves between atria and ventricles: shut while the ventricles squeeze.
  const av = phase < ATRIA_END ? 1 : phase < ATRIA_END + 0.04 ? 1 - ramp(phase, ATRIA_END, ATRIA_END + 0.04)
    : phase < VENT_END + 0.03 ? 0 : ramp(phase, VENT_END + 0.03, VENT_END + 0.09);
  // Valves at the start of the arteries: open only while blood is pumped out.
  const out = phase < ATRIA_END + 0.04 ? 0 : phase < VENT_END - 0.04 ? ramp(phase, ATRIA_END + 0.04, ATRIA_END + 0.08)
    : 1 - ramp(phase, VENT_END - 0.04, VENT_END);
  return { rightAV: av, leftAV: av, pulmonary: out, aortic: out };
}

// ---------------------------------------------------------------- per-frame updates

const tmpM = () => new THREE.Matrix4();
let _m4 = null;
let _v3 = null;

function placeParticles(flowing, info) {
  for (const f of P.flow) {
    for (let i = 0; i < PARTICLES_PER_PATH; i++) {
      let u = (i / PARTICLES_PER_PATH + beat.flowPos) % 1;
      if (u < 0) u += 1;
      f.curve.getPointAt(u, _v3);
      // Fade in and out at the ends of each path (the lungs and the body).
      const s = flowing ? Math.min(1, u / 0.04, (1 - u) / 0.04) : 0;
      _m4.makeScale(s, s, s).setPosition(_v3);
      f.mesh.setMatrixAt(i, _m4);
    }
    f.mesh.instanceMatrix.needsUpdate = true;
  }
  // Leaky valve: while the left ventricle squeezes, some blood goes back into the atrium.
  const leaking = flowing && opt.leakyValve;
  const n = P.leak.mesh.count;
  for (let i = 0; i < n; i++) {
    let u = 0;
    let s = 0;
    if (leaking && info.step === 'ventricles') {
      const p = (beat.phase - ATRIA_END) / (VENT_END - ATRIA_END);
      u = Math.min(1, Math.max(0, p * 1.4 - i * 0.05));
      s = u > 0 && u < 1 ? 1 : 0;
    }
    P.leak.curve.getPointAt(u, _v3);
    _m4.makeScale(s, s, s).setPosition(_v3);
    P.leak.mesh.setMatrixAt(i, _m4);
  }
  P.leak.mesh.instanceMatrix.needsUpdate = true;
}

function updateValves(openings) {
  for (const [key, v] of Object.entries(P.valves)) {
    let o = openings[key];
    // A leaky valve does not shut fully.
    if (key === 'leftAV' && opt.leakyValve) o = Math.max(o, 0.35);
    v.open = o;
    const ang = v.dir * o * 1.2;
    v.flaps[0].rotation.z = ang;
    v.flaps[1].rotation.z = Math.PI - ang;
  }
}

// Low oxygen: the region supplied by the blocked artery dims (vertex colours).
function updateIschaemia(uiDt) {
  const target = opt.blockedArtery && !opt.stent ? 1 : 0;
  const prev = beat.ischaemia;
  beat.ischaemia += Math.sign(target - beat.ischaemia) * Math.min(Math.abs(target - beat.ischaemia), uiDt * 1.5);
  if (Math.abs(prev - beat.ischaemia) < 1e-4 && P.ischaemiaApplied === beat.ischaemia) return;
  P.ischaemiaApplied = beat.ischaemia;
  const col = P.outer.geometry.attributes.color;
  const [lr, lg, lb] = COL.lowOxygen;
  for (let i = 0; i < col.count; i++) {
    const w = P.territory[i] * beat.ischaemia;
    col.setXYZ(i, 1 + (lr - 1) * w, 1 + (lg - 1) * w, 1 + (lb - 1) * w);
  }
  col.needsUpdate = true;
}

function approach(cur, target, rate, dt) {
  return cur + (target - cur) * (1 - Math.exp(-rate * dt));
}

// ---------------------------------------------------------------- stage and options

function applyLab() {
  const lab = stageData?.lab || {};
  const whatIf = lab.whatIf;
  let dissect = opt.dissect;
  let flow = opt.flow;
  if (whatIf && focus) {
    // The latest "What if?" switch picks the view that shows it best.
    if (focus === 'leakyValve') { dissect = true; flow = true; }
    if (focus === 'blockedArtery' || focus === 'stent' || focus === 'pacemakerFault' || focus === 'artificialPacemaker') { dissect = false; }
  }
  beat.cutTarget = dissect || flow || lab.trace ? 0 : 3;
  beat.lungsTarget = flow || lab.trace ? 1 : 0;
  P.flowGroup.visible = flow && !lab.trace;
  const cavityTint = flow ? [COL.cavityDeoxy, COL.cavityOxy] : [COL.cavity, COL.cavity];
  P.pocketR.material.color.setHex(cavityTint[0]);
  P.pocketL.material.color.setHex(cavityTint[1]);
  P.flowOn = flow && !lab.trace;
  P.viewDissect = beat.cutTarget === 0;
}

function syncToggle(name, value) {
  if (opt[name] === value) return;
  opt[name] = value;
  api?.controlsUi?.setValue(name, value);
}

// ---------------------------------------------------------------- shell interface

function connectShell(root) {
  root.addEventListener('aim-ready', (e) => {
    api = e.detail;
    const viewport = root.querySelector('.aim-viewport');
    labelLayout = createLabelLayout({ THREE, api, viewport, parts: P.labelParts, heart: P.heart, modelParts: () => modelParts(), priority: () => labelPriority() });
    api.addHook('post', () => labelLayout.update());
    trace?.connect(api);
    applyLab();
  });
}

// Which labels matter most in this stage (kept first when space is short).
const WHATIF_ORDER = ['pacemakerCells', 'artificialPacemaker', 'plaque', 'stent', 'coronary', 'valve', 'rightAtrium', 'leftAtrium',
  'rightVentricle', 'leftVentricle', 'venaCava', 'aorta', 'pulmonaryArtery', 'pulmonaryVein', 'lungs'];
const FLOW_ORDER = ['rightAtrium', 'leftAtrium', 'rightVentricle', 'leftVentricle', 'lungs', 'venaCava', 'aorta', 'pulmonaryArtery',
  'pulmonaryVein', 'valve', 'coronary'];
function labelPriority() {
  const lab = stageData?.lab || {};
  if (lab.whatIf) return WHATIF_ORDER;
  if (lab.flow || opt.flow) return FLOW_ORDER;
  return null;
}

// Everything on screen that labels must keep clear of.
// Solid parts are boxes; vessels are curves with a radius (see heart.labels.js).
function modelParts() {
  const out = [{ obj: P.body }];
  for (const key of Object.keys(VESSEL_PATHS)) out.push({ curve: P.curves[key], radius: VESSEL_RADIUS[key], space: P.heart });
  if (P.lungs.visible && P.lungsOpacity > 0.05) for (const c of P.lungs.children) out.push({ obj: c });
  if (P.device.visible) out.push({ obj: P.deviceBox }, { curve: P.leadCurve, radius: 0.03, space: P.heart });
  return out;
}

export default {
  id: 'heart',

  init(context) {
    ctx = context;
    THREE = context.THREE;
    _m4 = tmpM();
    _v3 = new THREE.Vector3();
    context.scene.environmentIntensity = 0.5;
    context.controls.minDistance = 5;
    context.controls.maxDistance = 20;
    const m = makeMaterials();
    P.materials = m;
    context.root.add(buildLights(context.quality));
    const heart = buildHeart(m);
    heart.position.set(0, -0.2, 0);
    context.root.add(heart);

    readout = context.panel ? createReadout(context.panel.querySelector('[data-heart-readout]')) : null;
    const appRoot = context.overlay?.closest('.aim-app');
    trace = context.panel ? createTrace({
      THREE, host: context.panel.querySelector('[data-heart-trace]'), canvasHost: context.overlay?.closest('.aim-viewport'), overlay: context.overlay,
      camera: context.camera, heart, parts: P, materials: m,
    }) : null;
    if (appRoot) connectShell(appRoot);

    const portrait = (context.overlay?.closest('.aim-viewport')?.clientWidth || 1) < (context.overlay?.closest('.aim-viewport')?.clientHeight || 1);
    return {
      defaultView: { position: [0, 0.4, 11.6], target: [0, 0.25, 0] },
      labelAnchors: P.anchors,
      portrait,
    };
  },

  update(t, state) {
    const uiDt = Math.min(state.uiDt || 0, 0.1);
    advanceBeat(t);
    const info = phaseInfo(beat.phase);
    P.uniforms.uAtr.value = info.atr;
    P.uniforms.uVent.value = info.vent;
    updateValves(valveOpenings(beat.phase));

    // Cross-section: the cut plane slides in from the front (UI time).
    beat.cut = approach(beat.cut, beat.cutTarget, 5, uiDt || 1);
    if (Math.abs(beat.cut - beat.cutTarget) < 0.002) beat.cut = beat.cutTarget;
    P.cutPlane.constant = beat.cut;
    const cutOpen = beat.cut < 0.6;
    P.lungsOpacity = approach(P.lungsOpacity ?? 0, beat.lungsTarget, 5, uiDt || 1);
    P.materials.lung.opacity = P.lungsOpacity;
    P.lungs.visible = P.lungsOpacity > 0.01;
    P.materials.lung.depthWrite = P.lungsOpacity > 0.95;

    // What if? parts.
    const whatIf = !!stageData?.lab?.whatIf;
    P.plaque.visible = whatIf && opt.blockedArtery;
    P.plaque.scale.set(opt.stent ? 0.45 : 1, opt.stent ? 0.7 : 1.5, opt.stent ? 0.45 : 1);
    P.stent.visible = whatIf && opt.blockedArtery && opt.stent;
    P.device.visible = whatIf && opt.artificialPacemaker;
    P.node.visible = whatIf;
    // The pacemaker cells glow at the start of each beat (dimmer when faulty).
    const glow = Math.max(0, 1 - beat.phase / 0.12);
    const faulty = opt.pacemakerFault && !opt.artificialPacemaker;
    P.materials.node.emissiveIntensity = 0.15 + glow * (faulty ? 0.6 : 1.6);
    P.materials.device.emissive?.setHex(opt.artificialPacemaker && glow > 0.2 ? 0x335577 : 0x000000);
    updateIschaemia(uiDt || 0);

    placeParticles(P.flowOn, info);
    trace?.update(uiDt || 0, beat);

    // Label anchors: chambers on the surface when closed, inside the cut when open.
    const a = P.anchors;
    for (const k of ['rightAtrium', 'rightVentricle', 'leftAtrium', 'leftVentricle']) {
      const s = cutOpen ? SPOTS[k].cut : [...SPOTS[k].surface, P.surf.frontZ(...SPOTS[k].surface) + 0.02];
      a[k].position.set(...s);
    }
    const tracing = !!stageData?.lab?.trace;
    const settled = Math.abs(beat.cut - beat.cutTarget) < 0.01;
    for (const k of ['rightAtrium', 'rightVentricle', 'leftAtrium', 'leftVentricle', 'aorta', 'venaCava', 'pulmonaryArtery', 'pulmonaryVein']) a[k].visible = !tracing && settled;
    a.coronary.visible = !tracing && settled && !cutOpen && !(whatIf && opt.pacemakerFault && focus?.startsWith('pace'));
    a.valve.visible = !tracing && settled && cutOpen;
    a.lungs.visible = !tracing && P.lungsOpacity > 0.9;
    a.pacemakerCells.visible = whatIf && settled && !cutOpen;
    a.artificialPacemaker.visible = whatIf && opt.artificialPacemaker && settled;
    a.plaque.visible = whatIf && opt.blockedArtery && !opt.stent && settled && !cutOpen;
    a.stent.visible = whatIf && opt.blockedArtery && opt.stent && settled && !cutOpen;

    readout?.update({
      bpm: opt.heartRate, step: info.step, irregular: faulty, stage: stageIndex, lab: stageData?.lab || {},
      leaky: whatIf && opt.leakyValve, blocked: whatIf && opt.blockedArtery, stent: whatIf && opt.stent,
      fault: whatIf && opt.pacemakerFault, artificial: whatIf && opt.artificialPacemaker, focus,
    });
  },

  setStage(n, stage, data) {
    stageIndex = n;
    stageData = stage;
    readout?.setText(data.ui || {});
    trace?.setText(data.trace || {});
    const lab = stage.lab || {};
    focus = null;
    // Each stage starts from its own view; the toggles still work within it.
    syncToggle('dissect', !!lab.dissect);
    syncToggle('flow', !!lab.flow);
    if (!lab.whatIf) for (const k of ['leakyValve', 'blockedArtery', 'stent', 'pacemakerFault', 'artificialPacemaker']) syncToggle(k, false);
    if (lab.trace) trace?.start(); else trace?.stop();
    // Wider framing when the lungs are shown.
    const view = lab.flow || lab.trace ? { position: [0, 0.55, 14.2], target: [0, 0.4, 0] } : { position: [0, 0.4, 11.6], target: [0, 0.25, 0] };
    // First stage on load: start there (no camera move); later stages fly to their view.
    if (!api) ctx.view.setDefault(view, true);
    else { ctx.view.setDefault(view, false); ctx.view.flyTo(view, 0.9); }
    if (api) applyLab();
  },

  setOption(name, value) {
    if (name === 'quality') return;
    const was = opt[name];
    opt[name] = value;
    if (['leakyValve', 'blockedArtery', 'stent', 'pacemakerFault', 'artificialPacemaker'].includes(name)) {
      if (value) focus = name;
      else if (focus === name) focus = null;
      // A stent only makes sense with a blocked artery; the artificial pacemaker fixes a fault.
      if (name === 'stent' && value && !opt.blockedArtery) syncToggle('blockedArtery', true);
      if (name === 'artificialPacemaker' && value && !opt.pacemakerFault) syncToggle('pacemakerFault', true);
      if (name === 'blockedArtery' && !value) syncToggle('stent', false);
      if (name === 'pacemakerFault' && !value) syncToggle('artificialPacemaker', false);
    }
    // Blood flow is shown in the cut-open heart.
    if (name === 'flow' && value && !opt.dissect) syncToggle('dissect', true);
    if (name === 'dissect' && !value && opt.flow) syncToggle('flow', false);
    if (was !== value && api) applyLab();
  },

  debugState(t) {
    const info = phaseInfo(beat.phase);
    return {
      t, stage: stageIndex, phase: beat.phase, beatIndex: beat.index, step: info.step, bpm: opt.heartRate,
      options: { ...opt }, focus, cut: beat.cut, cutTarget: beat.cutTarget, lungs: P.lungsOpacity,
      flowVisible: P.flowGroup.visible, flowPos: beat.flowPos, ischaemia: beat.ischaemia,
      valves: Object.fromEntries(Object.entries(P.valves).map(([k, v]) => [k, Number(v.open.toFixed(3))])),
      leakShown: P.leak.mesh.count && opt.leakyValve && P.flowOn,
      trace: trace?.state() ?? null,
      labels: labelLayout?.state() ?? null,
    };
  },

  dispose() {},
};

