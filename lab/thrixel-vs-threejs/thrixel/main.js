// Newton's second law: a cart on a frictionless track.
// The motion is computed exactly from x = ½at², v = at with a = F ÷ m,
// driven by one simulation-time variable (no randomness).
import * as THREE from 'three';
import { loadGLB } from './glb.js';

const $ = (id) => document.getElementById(id);
const ui = {
  viewport: $('viewport'), loading: $('loading'), error: $('error'), endnote: $('endnote'),
  force: $('force'), mass: $('mass'), forceOut: $('forceOut'), massOut: $('massOut'), massHint: $('massHint'),
  calc: $('calc'), accel: $('accel'), start: $('start'), reset: $('reset'), slow: $('slow'),
  tOut: $('tOut'), vOut: $('vOut'), xOut: $('xOut'),
};

const CART_MASS = 0.5;          // kg, the empty cart
const DISC_MASS = 0.5;          // kg, each slotted mass
const DOT_INTERVAL = 0.1;       // s, ticker-tape dots
const MAX_DOTS = 400;

const sim = {
  F: 4, m: 1, a: 4,
  t: 0, x: 0, v: 0,
  travel: 2.4,                  // m, set once the track is measured
  state: 'ready',               // ready | running | finished
  nextDot: 0,
};
window.__sim = sim;             // read-only hook for automated tests

function fail(msg) {
  ui.loading.hidden = true;
  ui.error.hidden = false;
  ui.error.textContent = msg;
}

// ---------- renderer ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  fail('Sorry, this simulation needs WebGL, which is not available in this browser. ' +
       'The formula still holds: acceleration = force ÷ mass.');
  throw e;
}
const coarse = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
ui.viewport.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1530);
scene.fog = new THREE.Fog(0x0b1530, 5, 12);
const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 50);

// Soft studio reflections from a tiny procedural room (no downloaded HDRI).
{
  const pm = new THREE.PMREMGenerator(renderer);
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x1a2850);
  const panel = (w, h, pos, intensity) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(intensity, intensity, intensity * 1.05), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); room.add(m);
  };
  panel(6, 2, [0, 5, 0], 6);
  panel(4, 3, [-5, 2, 2], 2.5);
  panel(4, 3, [5, 2, -2], 1.8);
  panel(10, 3, [0, 1, -6], 0.6);
  scene.environment = pm.fromScene(room, 0.04).texture;
  pm.dispose();
}

scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x2a1d10, 0.5));
const key = new THREE.DirectionalLight(0xfff1e0, 2.4);
key.position.set(-1.5, 4, 2.5);
key.castShadow = true;
key.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 1.2, bottom: -1.2, near: 0.5, far: 10 });
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.01;
scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0x7fb0ff, 1.0);
rim.position.set(2, 1.5, -3);
scene.add(rim);

// ---------- lab bench (procedural) ----------
function woodTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, 512, 512);
  // Deterministic grain lines (no Math.random).
  for (let i = 0; i < 140; i++) {
    const y = (i * 37.3) % 512, a = 0.04 + ((i * 7) % 10) / 120;
    g.strokeStyle = i % 3 ? `rgba(40,24,12,${a})` : `rgba(160,110,70,${a})`;
    g.lineWidth = 1 + (i % 4);
    g.beginPath();
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x / 60 + i) * 4);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  t.anisotropy = 8;
  return t;
}
const bench = new THREE.Mesh(new THREE.BoxGeometry(5, 0.06, 1.4),
  new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55, metalness: 0 }));
bench.position.y = -0.03;
bench.receiveShadow = true;
scene.add(bench);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x0e1834, roughness: 1 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -0.9;
scene.add(floor);

// ---------- helpers ----------
function box3(obj) { obj.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj); }

// Put a model's footprint centre at (0, ?, 0) with its lowest point at y = 0.
function ground(obj) {
  const b = box3(obj), c = b.getCenter(new THREE.Vector3());
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b.min.y;
}

// Surface height under (x, z) by casting a ray straight down.
const ray = new THREE.Raycaster();
function surfaceY(obj, x, z) {
  ray.set(new THREE.Vector3(x, 10, z), new THREE.Vector3(0, -1, 0));
  const hit = ray.intersectObject(obj, true)[0];
  return hit ? hit.point.y : null;
}

// ---------- load the Thrixel models ----------
let track, cartRig, cartModel, wheels = [], wheelRadius = 0.02, discTemplate, discH = 0.015, pegTop = new THREE.Vector3();
const massStack = new THREE.Group();
const arrow = new THREE.Group();
let trackTop = 0, startX = 0, trackHalf = 1.6, trackZMax = 0.19;

async function build() {
  const [trackObj, cartObj, discObj] = await Promise.all([
    loadGLB('assets/track.glb'), loadGLB('assets/cart.glb'), loadGLB('assets/mass.glb'),
  ]);

  // Track: long axis along X.
  track = new THREE.Group(); track.add(trackObj);
  let tb = box3(track), ts = tb.getSize(new THREE.Vector3());
  if (ts.z > ts.x) { trackObj.rotation.y = Math.PI / 2; }
  ground(track);
  scene.add(track);
  tb = box3(track); ts = tb.getSize(new THREE.Vector3());
  trackHalf = tb.max.x; trackZMax = tb.max.z;
  trackTop = surfaceY(track, 0, 0) ?? tb.max.y;

  // Cart: Thrixel models face +Z; turn it to face +X (direction of travel).
  cartModel = new THREE.Group(); cartModel.add(cartObj);
  cartModel.rotation.y = Math.PI / 2;
  ground(cartModel);
  cartRig = new THREE.Group(); cartRig.add(cartModel);
  scene.add(cartRig);
  const cb = box3(cartRig), cs = cb.getSize(new THREE.Vector3());

  for (const name of ['FL', 'FR', 'RL', 'RR']) {
    const w = cartObj.getObjectByName(name);
    if (w) wheels.push(w); else console.warn(`cart.glb has no ${name} wheel node`);
  }
  if (wheels.length) {
    const wb = box3(wheels[0]).getSize(new THREE.Vector3());
    wheelRadius = Math.max(wb.y / 2, 0.005);
  }

  // Travel: from the start end stop to the far end stop, keeping clear of both.
  const halfLen = ts.x / 2;
  const margin = Math.max(0.12, ts.x * 0.05);
  startX = -halfLen + margin + cs.x / 2;
  sim.travel = (halfLen - margin - cs.x / 2) - startX;

  // Peg: stack slotted masses on it if the model has one, else on the deck centre.
  let peg = null;
  cartObj.traverse((o) => { if (!peg && /peg|post|rod/i.test(o.name)) peg = o; });
  cartRig.position.set(startX, trackTop, 0);
  cartRig.updateMatrixWorld(true);
  if (peg) {
    const pb = box3(peg);
    pegTop.set(pb.getCenter(new THREE.Vector3()).x, 0, pb.getCenter(new THREE.Vector3()).z);
  } else {
    pegTop.copy(box3(cartRig).getCenter(new THREE.Vector3()));
  }
  pegTop.sub(cartRig.position);
  const deckY = (surfaceY(cartRig, pegTop.x + cartRig.position.x + 0.03, cartRig.position.z) ?? cb.max.y) - cartRig.position.y;
  pegTop.y = deckY;

  // Slotted mass template.
  discTemplate = new THREE.Group(); discTemplate.add(discObj);
  let db = box3(discTemplate), dsz = db.getSize(new THREE.Vector3());
  // Lay the disc flat if it arrived standing on its edge.
  if (dsz.y > Math.min(dsz.x, dsz.z) * 1.2) {
    discObj.rotation[dsz.x < dsz.z ? 'z' : 'x'] = Math.PI / 2;
  }
  ground(discTemplate);
  discH = box3(discTemplate).getSize(new THREE.Vector3()).y;
  // Wrap so each clone can be positioned without losing the centring offset.
  const centred = discTemplate; discTemplate = new THREE.Group(); discTemplate.add(centred);
  massStack.position.copy(pegTop);
  cartRig.add(massStack);

  // Force arrow: a push applied at the back of the cart, along +X.
  const arrowMat = new THREE.MeshStandardMaterial({ color: 0xff9a3c, emissive: 0xff7a10, emissiveIntensity: 0.6, roughness: 0.4 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 16), arrowMat);
  shaft.rotation.z = -Math.PI / 2; shaft.name = 'shaft';
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 20), arrowMat);
  head.rotation.z = -Math.PI / 2; head.name = 'head';
  arrow.add(shaft, head);
  arrow.userData.rear = cb.min.x - 0.01;   // cb was measured with the rig at the origin
  arrow.position.set(arrow.userData.rear, pegTop.y + 10 * discH + 0.03, 0);
  arrow.add(forceLabel);
  cartRig.add(arrow);

  buildDots();
  applyInputs();
  resetRun();
  ui.loading.hidden = true;
}

// Force label sprite above the arrow.
const labelCanvas = document.createElement('canvas'); labelCanvas.width = 256; labelCanvas.height = 96;
const labelTex = new THREE.CanvasTexture(labelCanvas); labelTex.colorSpace = THREE.SRGBColorSpace;
const forceLabel = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, depthTest: false, transparent: true }));
forceLabel.scale.set(0.16, 0.06, 1);
forceLabel.renderOrder = 10;
function drawLabel(text) {
  const g = labelCanvas.getContext('2d');
  g.clearRect(0, 0, 256, 96);
  g.fillStyle = 'rgba(11,21,48,0.85)';
  g.beginPath(); g.roundRect(8, 12, 240, 72, 18); g.fill();
  g.fillStyle = '#ff9a3c'; g.font = 'bold 44px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 50);
  labelTex.needsUpdate = true;
}

function updateArrow() {
  const len = 0.04 + (sim.F / 10) * 0.32;          // not to scale
  const shaft = arrow.getObjectByName('shaft'), head = arrow.getObjectByName('head');
  arrow.visible = sim.F > 0;
  // Drawn above the cart (clear of the end stop), tail at the back, pointing forwards.
  shaft.scale.y = Math.max(len - 0.05, 0.001); shaft.position.x = (len - 0.05) / 2;
  head.position.x = len - 0.025;
  forceLabel.position.set(len / 2, 0.05, 0);
  drawLabel(`F = ${sim.F.toFixed(1)} N`);
  arrow.position.x = arrow.userData.rear;
}

function updateMassStack() {
  const n = Math.round((sim.m - CART_MASS) / DISC_MASS);
  while (massStack.children.length < n) massStack.add(discTemplate.clone(true));
  massStack.children.forEach((d, i) => {
    d.visible = i < n;
    d.position.set(0, i * discH, 0);
    d.rotation.y = i * 0.7;   // fixed, slight twist so the slots do not line up
  });
  arrow.position.y = pegTop.y + n * discH + 0.045;   // just above the load
}

// ---------- ticker-tape dots ----------
let dots, dotCount = 0;
function buildDots() {
  dots = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.006, 0.002, 12),
    new THREE.MeshStandardMaterial({ color: 0x0d1a3a, roughness: 0.6 }), MAX_DOTS);
  dots.count = 0;
  scene.add(dots);
}
const tmpM = new THREE.Matrix4();
function dropDot(x) {
  if (dotCount >= MAX_DOTS) return;
  const zSide = trackZMax - 0.035;             // along the side strip of the track
  tmpM.makeTranslation(x, trackTop + 0.002, Math.min(zSide, 0.09));
  dots.setMatrixAt(dotCount++, tmpM);
  dots.count = dotCount;
  dots.instanceMatrix.needsUpdate = true;
}

// ---------- UI ----------
function applyInputs() {
  sim.F = parseFloat(ui.force.value);
  sim.m = parseFloat(ui.mass.value);
  sim.a = sim.F / sim.m;
  const n = Math.round((sim.m - CART_MASS) / DISC_MASS);
  ui.forceOut.textContent = `${sim.F.toFixed(1)} N`;
  ui.massOut.textContent = `${sim.m.toFixed(1)} kg`;
  ui.massHint.textContent = n === 0 ? 'Empty cart, 0.5 kg'
    : `Cart 0.5 kg + ${n} slotted mass${n > 1 ? 'es' : ''} of 0.5 kg`;
  ui.calc.textContent = `a = F ÷ m = ${sim.F.toFixed(1)} ÷ ${sim.m.toFixed(1)}`;
  ui.accel.textContent = `${sim.a.toFixed(2)} m/s²`;
  $('hudA').textContent = `a = ${sim.a.toFixed(2)} m/s²`;
  if (cartRig) { updateArrow(); updateMassStack(); }
}

function resetRun() {
  sim.t = 0; sim.x = 0; sim.v = 0; sim.nextDot = 0; sim.state = 'ready';
  dotCount = 0; if (dots) dots.count = 0;
  ui.endnote.textContent = '';
  setLocked(false);
  ui.start.textContent = 'Start';
  updateReadouts();
  placeCart();
}

function setLocked(locked) {
  ui.force.disabled = ui.mass.disabled = locked;
  ui.start.disabled = locked;
}

function startRun() {
  if (sim.state === 'finished') resetRun();
  applyInputs();
  if (sim.a === 0) {
    ui.endnote.textContent = 'No resultant force, so no acceleration: the cart stays at rest. Increase the force.';
    return;
  }
  sim.state = 'running';
  ui.endnote.textContent = '';
  setLocked(true);
  ui.start.textContent = 'Running…';
}

function finishRun() {
  sim.state = 'finished';
  setLocked(false);
  ui.force.disabled = ui.mass.disabled = true;   // keep the result on screen until Reset
  ui.start.textContent = 'Run again';
  ui.endnote.textContent = `Reached the end of the track after ${sim.t.toFixed(2)} s, at ${sim.v.toFixed(2)} m/s.`;
}

function updateReadouts() {
  ui.tOut.textContent = `${sim.t.toFixed(2)} s`;
  ui.vOut.textContent = `${sim.v.toFixed(2)} m/s`;
  ui.xOut.textContent = `${sim.x.toFixed(2)} m`;
  $('hudA').textContent = `a = ${sim.a.toFixed(2)} m/s²`;
  $('hudV').textContent = `v = ${sim.v.toFixed(2)} m/s`;
  $('hudT').textContent = `t = ${sim.t.toFixed(2)} s`;
}

ui.force.addEventListener('input', applyInputs);
ui.mass.addEventListener('input', applyInputs);
ui.start.addEventListener('click', startRun);
ui.reset.addEventListener('click', () => { resetRun(); ui.force.disabled = ui.mass.disabled = false; });

// Keyboard shortcuts (when focus is not already on a control that uses the key).
function nudge(input, delta) {
  if (input.disabled) return;
  input.value = String(THREE.MathUtils.clamp(parseFloat(input.value) + delta, +input.min, +input.max));
  applyInputs();
}
window.addEventListener('keydown', (e) => {
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'BUTTON' || e.repeat) return;
  switch (e.code) {
    case 'Space': case 'Enter': e.preventDefault(); if (!ui.start.disabled) startRun(); break;
    case 'KeyR': ui.reset.click(); break;
    case 'ArrowRight': e.preventDefault(); nudge(ui.force, 0.5); break;
    case 'ArrowLeft': e.preventDefault(); nudge(ui.force, -0.5); break;
    case 'ArrowUp': e.preventDefault(); nudge(ui.mass, 0.5); break;
    case 'ArrowDown': e.preventDefault(); nudge(ui.mass, -0.5); break;
  }
});

// Drag the 3D view to look around (mouse or finger).
const view = { yaw: 0, pitch: 20 };
let dragFrom = null;
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => { dragFrom = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!dragFrom) return;
  view.yaw = THREE.MathUtils.clamp(dragFrom.yaw - (e.clientX - dragFrom.x) * 0.25, -55, 55);
  view.pitch = THREE.MathUtils.clamp(dragFrom.pitch + (e.clientY - dragFrom.y) * 0.2, 6, 60);
});
const endDrag = () => { dragFrom = null; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// ---------- simulation ----------
let wheelAngle = 0;
function step(dt) {
  if (sim.state !== 'running') return;
  sim.t += dt;
  const tEnd = Math.sqrt(2 * sim.travel / sim.a);
  // Drop dots at exact 0.1 s marks (positions computed analytically).
  while (sim.nextDot <= Math.min(sim.t, tEnd) + 1e-9) {
    dropDot(startX + 0.5 * sim.a * sim.nextDot * sim.nextDot);
    sim.nextDot += DOT_INTERVAL;
  }
  if (sim.t >= tEnd) {
    sim.t = tEnd; sim.x = sim.travel; sim.v = sim.a * tEnd;
    finishRun();
  } else {
    sim.x = 0.5 * sim.a * sim.t * sim.t;
    sim.v = sim.a * sim.t;
  }
  updateReadouts();
}

function placeCart() {
  if (!cartRig) return;
  cartRig.position.x = startX + sim.x;
  wheelAngle = sim.x / wheelRadius;
  for (const w of wheels) w.rotation.x = wheelAngle;
}

// ---------- camera ----------
const camTarget = new THREE.Vector3();
let camX = null;
function updateCamera(dt) {
  const aspect = camera.aspect;
  const visibleWidth = aspect < 1 ? 1.0 : aspect < 1.4 ? 1.2 : 1.5;   // metres across the view
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const dist = (visibleWidth / 2) / Math.tan(hFov / 2);
  const cartX = cartRig ? cartRig.position.x : 0;
  // Follow the cart, but never look past the ends of the track.
  const half = track ? trackHalf - visibleWidth * 0.4 : 0;
  // Lead the cart by a little of its speed so a fast cart stays in frame.
  const lead = Math.min(sim.v * 0.08, visibleWidth * 0.2);
  const want = THREE.MathUtils.clamp(cartX + visibleWidth * 0.08 + lead, -half, half);
  camX = camX === null ? want : camX + (want - camX) * Math.min(1, dt * 10);
  camTarget.set(camX, trackTop + 0.06, 0);
  const elev = THREE.MathUtils.degToRad(view.pitch);
  const yaw = THREE.MathUtils.degToRad(view.yaw) - 0.18;
  const flat = dist * Math.cos(elev);
  camera.position.set(camX + flat * Math.sin(yaw), camTarget.y + dist * Math.sin(elev), flat * Math.cos(yaw));
  camera.lookAt(camTarget);
  key.position.set(camX - 1.5, 4, 2.5);
  key.target.position.set(camX, 0, 0);
}

function resize() {
  const r = ui.viewport.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / Math.max(1, r.height);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(ui.viewport);
resize();

// ---------- loop ----------
let last = null, lastInfo = null;
window.__renderInfo = () => lastInfo;     // for automated tests
function frame(now) {
  const real = last === null ? 0 : Math.min((now - last) / 1000, 0.05);
  last = now;
  step(real * (ui.slow.checked ? 0.25 : 1));
  placeCart();
  updateCamera(real || 1 / 60);
  renderer.render(scene, camera);
  lastInfo = { drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  requestAnimationFrame(frame);
}

build().then(() => requestAnimationFrame(frame)).catch((e) => {
  console.error(e);
  fail(`Sorry, the 3D models could not be loaded (${e.message}). The formula still holds: a = F ÷ m.`);
});
