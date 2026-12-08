// "Trace the journey": the learner moves a blood cell from the vena cava to the aorta
// by choosing the next structure, either by clicking it in the 3D view or with the
// buttons (keyboard). A wrong choice gives a hint (no penalty); a right choice moves
// the cell on, and it turns from blue to red at the lungs. At the end: the full route
// and the number of hints used. Text comes from heart.stages.json ("trace").

const ROUTE = ['venaCava', 'rightAtrium', 'rightVentricle', 'pulmonaryArtery', 'lungs', 'pulmonaryVein', 'leftAtrium', 'leftVentricle', 'aorta'];
// Buttons in a fixed mixed order (not the route order).
const CHOICES = ['aorta', 'leftVentricle', 'pulmonaryVein', 'rightAtrium', 'lungs', 'leftAtrium', 'pulmonaryArtery', 'rightVentricle', 'venaCava'];

// Where the cell stops, and the path between stops (heart-local).
const LEGS = [
  [[-0.96, 2.15, -0.15], [-0.93, 1.4, -0.1], [-0.92, 0.7, -0.2]],
  [[-0.92, 0.7, -0.2], [-0.84, 0.18, -0.2], [-0.72, -0.45, -0.2]],
  [[-0.72, -0.45, -0.2], [-0.42, -0.58, -0.2], [-0.29, -0.1, -0.2], [-0.27, 0.6, -0.1], [-0.27, 1.42, 0.16]],
  [[-0.27, 1.42, 0.16], [-0.18, 1.82, 0.12], [-0.1, 2.05, -0.45], [-0.8, 2.02, -0.52], [-1.6, 1.92, -0.56], [-2.5, 1.5, -0.62]],
  [[-2.5, 1.5, -0.62], [-2.35, 0.85, -0.86], [-1.4, 0.6, -0.98]],
  [[-1.4, 0.6, -0.98], [-0.2, 0.62, -0.95], [0.66, 0.66, -0.55], [0.9, 0.72, -0.2]],
  [[0.9, 0.72, -0.2], [0.8, 0.22, -0.2], [0.68, -0.45, -0.2]],
  [[0.68, -0.45, -0.2], [0.45, -0.62, -0.2], [0.3, -0.1, -0.2], [0.22, 0.6, -0.1], [0.22, 1.6, -0.05], [0.4, 2.3, -0.25]],
];
// Click targets for each structure (centre, radius).
const TARGETS = {
  venaCava: [[-0.96, 2.05, -0.15, 0.3], [-0.98, -1.4, -0.95, 0.3]],
  rightAtrium: [[-0.9, 0.7, -0.2, 0.38]],
  rightVentricle: [[-0.72, -0.45, -0.2, 0.42]],
  pulmonaryArtery: [[-0.27, 1.45, 0.12, 0.28], [-1.15, 2.0, -0.54, 0.26], [1.15, 1.96, -0.72, 0.24]],
  lungs: [[-2.62, 1.45, -0.62, 0.55], [2.62, 1.38, -0.66, 0.55]],
  pulmonaryVein: [[-1.6, 0.85, -0.97, 0.3], [1.7, 0.78, -0.75, 0.3]],
  leftAtrium: [[0.9, 0.72, -0.2, 0.38]],
  leftVentricle: [[0.68, -0.45, -0.2, 0.45]],
  aorta: [[0.42, 2.35, -0.3, 0.3], [1.32, 1.1, -1.15, 0.28]],
};
const MOVE_SECONDS = 1.1;

function el(tag, attrs, parent, text) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  parent?.append(n);
  return n;
}

export function createTrace({ THREE, host, canvasHost, overlay, camera, heart, parts, materials }) {
  if (!host) return null;
  let text = {};
  let active = false;
  let step = 0;        // index in ROUTE of where the cell is now
  let hints = 0;
  let wrongTries = [];
  let move = null;     // { leg, u }
  let api = null;
  const legCurves = LEGS.map((pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'));
  const blue = new THREE.Color(0x5b95ff);
  const red = new THREE.Color(0xff5a5f);

  // Invisible click targets, plus a soft highlight for hover and feedback.
  const pickGroup = new THREE.Group();
  pickGroup.name = 'trace-targets';
  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const pickMeshes = [];
  for (const [key, list] of Object.entries(TARGETS)) {
    for (const [x, y, z, r] of list) {
      const m = new THREE.Mesh(sphere, materials.pick);
      m.position.set(x, y, z);
      m.scale.setScalar(r);
      m.userData.stop = key;
      pickGroup.add(m);
      pickMeshes.push(m);
    }
  }
  pickGroup.visible = false;
  heart.add(pickGroup);
  const glowMat = materials.highlight;
  const glow = new THREE.Group();
  heart.add(glow);
  const glowMeshes = new Map();
  for (const [key, list] of Object.entries(TARGETS)) {
    const g = new THREE.Group();
    for (const [x, y, z, r] of list) {
      const m = new THREE.Mesh(sphere, glowMat);
      m.position.set(x, y, z);
      m.scale.setScalar(r * 0.95);
      g.add(m);
    }
    g.visible = false;
    glow.add(g);
    glowMeshes.set(key, g);
  }

  // ---- panel UI
  host.replaceChildren();
  host.hidden = true;
  const title = el('h2', { class: 'heart-trace-title' }, host);
  const intro = el('p', { class: 'heart-trace-intro' }, host);
  const status = el('p', { class: 'heart-trace-status', role: 'status', 'aria-live': 'polite' }, host);
  const feedback = el('p', { class: 'heart-trace-feedback', 'aria-live': 'assertive' }, host);
  feedback.hidden = true;
  const choicesWrap = el('div', { class: 'heart-trace-choices', role: 'group' }, host);
  const choiceLabel = el('p', { class: 'heart-trace-choice-label', id: 'heart-trace-choice-label' }, choicesWrap);
  choicesWrap.setAttribute('aria-labelledby', 'heart-trace-choice-label');
  const buttons = new Map();
  const grid = el('div', { class: 'heart-trace-grid' }, choicesWrap);
  for (const key of CHOICES) {
    const b = el('button', { type: 'button', class: 'aim-btn heart-trace-choice', 'data-stop': key }, grid);
    b.addEventListener('click', () => choose(key));
    buttons.set(key, b);
  }
  const progressTitle = el('p', { class: 'heart-trace-progress-title' }, host);
  const progress = el('ol', { class: 'heart-trace-progress' }, host);
  const summary = el('section', { class: 'heart-trace-summary', 'aria-live': 'polite' }, host);
  summary.hidden = true;
  const again = el('button', { type: 'button', class: 'aim-btn aim-btn-primary heart-trace-again' }, host);
  again.hidden = true;
  again.addEventListener('click', () => reset());
  const hover = el('div', { class: 'heart-trace-hover', 'aria-hidden': 'true' }, canvasHost);
  hover.hidden = true;
  // The same status and hint inside the 3D view, so a learner tapping the model on a
  // phone sees the feedback without scrolling (the panel above is the live region).
  const caption = el('div', { class: 'heart-trace-caption', 'aria-hidden': 'true' }, overlay || null);
  caption.hidden = true;
  const syncCaption = () => {
    caption.textContent = feedback.hidden ? status.textContent : feedback.textContent;
    caption.classList.toggle('is-hint', !feedback.hidden);
    caption.hidden = !active || !caption.textContent;
  };
  new MutationObserver(syncCaption).observe(host, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });

  const name = (key) => text.names?.[key] || key;
  const fill = (s, vars) => (s || '').replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

  function renderText() {
    title.textContent = text.title || '';
    intro.textContent = text.intro || '';
    choiceLabel.textContent = text.choicesLabel || '';
    progressTitle.textContent = text.progressTitle || '';
    again.textContent = text.again || '';
    for (const [key, b] of buttons) b.textContent = name(key);
  }

  function renderProgress() {
    progress.replaceChildren(...ROUTE.slice(0, step + 1).map((k, i) => {
      const li = el('li', { class: i === step ? 'is-here' : '' }, null, name(k));
      if (k === 'lungs') li.classList.add('is-lungs');
      return li;
    }));
  }

  function reset() {
    step = 0;
    hints = 0;
    wrongTries = [];
    move = null;
    feedback.hidden = true;
    summary.hidden = true;
    again.hidden = true;
    choicesWrap.hidden = false;
    for (const b of buttons.values()) { b.disabled = false; b.classList.remove('is-wrong'); }
    parts.cell.position.copy(legCurves[0].getPointAt(0));
    materials.cell.color.copy(blue);
    materials.cell.emissive.copy(blue);
    status.textContent = fill(text.start, { here: name(ROUTE[0]) });
    renderProgress();
  }

  function finish() {
    choicesWrap.hidden = true;
    feedback.hidden = true;
    status.textContent = text.done || '';
    summary.replaceChildren();
    el('h3', {}, summary, text.summaryTitle || '');
    el('p', { class: 'heart-trace-route' }, summary, ROUTE.map(name).join(' → '));
    el('p', { class: 'heart-trace-colours' }, summary, text.colourNote || '');
    el('p', { class: 'heart-trace-hints' }, summary, fill(hints === 1 ? text.hintsUsedOne : text.hintsUsed, { n: String(hints) }));
    summary.hidden = false;
    again.hidden = false;
    again.focus({ preventScroll: true });
  }

  function choose(key) {
    if (!active || move || step >= ROUTE.length - 1) return;
    const next = ROUTE[step + 1];
    if (key === next) {
      feedback.hidden = true;
      for (const b of buttons.values()) b.classList.remove('is-wrong');
      move = { leg: step, u: 0 };
      flash(key);
      status.textContent = fill(text.moving, { to: name(next) });
      return;
    }
    hints++;
    wrongTries.push(`${ROUTE[step]}>${key}`);
    buttons.get(key)?.classList.add('is-wrong');
    const specific = text.wrong?.[`${next}:${key}`];
    feedback.textContent = `${fill(text.notYet, { choice: name(key) })} ${specific || text.hints?.[next] || ''}`.trim();
    feedback.hidden = false;
  }

  function arrive() {
    step++;
    move = null;
    for (const b of buttons.values()) b.classList.remove('is-wrong');
    const here = ROUTE[step];
    if (here === 'lungs') {
      materials.cell.color.copy(red);
      materials.cell.emissive.copy(red);
    }
    renderProgress();
    if (step >= ROUTE.length - 1) { finish(); return; }
    status.textContent = `${text.arrived?.[here] || ''} ${fill(text.ask, { here: name(here) })}`.trim();
  }

  let flashUntil = 0;
  function flash(key) {
    for (const [k, g] of glowMeshes) g.visible = k === key;
    flashUntil = performance.now() + 900;
  }

  // ---- 3D picking (a click, not the end of a drag)
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downAt = null;
  let lastPick = null; // for tests
  function pickAt(e) {
    const canvas = canvasHost.querySelector('canvas');
    if (!canvas) return null;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    pickGroup.visible = true;
    const hit = ray.intersectObjects(pickMeshes, false)[0];
    pickGroup.visible = false;
    return hit ? hit.object.userData.stop : null;
  }
  canvasHost.addEventListener('pointerdown', (e) => { if (active) downAt = [e.clientX, e.clientY]; });
  canvasHost.addEventListener('pointerup', (e) => {
    if (!active || !downAt) { lastPick = { reason: active ? 'no pointerdown' : 'inactive' }; return; }
    const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
    downAt = null;
    if (moved > 6 || e.target.closest('button, a, .aim-overlay')) return;
    const stop = pickAt(e);
    lastPick = { x: e.clientX, y: e.clientY, stop, moved };
    if (stop) choose(stop);
  });
  canvasHost.addEventListener('pointermove', (e) => {
    if (!active || e.pointerType === 'touch' || e.buttons) { hover.hidden = true; return; }
    const stop = pickAt(e);
    if (!stop) { hover.hidden = true; canvasHost.style.cursor = ''; return; }
    const r = canvasHost.getBoundingClientRect();
    hover.textContent = name(stop);
    hover.style.transform = `translate(${Math.round(e.clientX - r.left + 14)}px, ${Math.round(e.clientY - r.top + 12)}px)`;
    hover.hidden = false;
    canvasHost.style.cursor = 'pointer';
  });
  canvasHost.addEventListener('pointerleave', () => { hover.hidden = true; });

  return {
    connect(shellApi) { api = shellApi; },
    setText(t) { text = t || {}; renderText(); if (active) reset(); },
    start() {
      active = true;
      host.hidden = false;
      parts.cell.visible = true;
      reset();
    },
    stop() {
      active = false;
      host.hidden = true;
      parts.cell.visible = false;
      hover.hidden = true;
      caption.hidden = true;
      for (const g of glowMeshes.values()) g.visible = false;
    },
    update(uiDt) {
      if (!active) return;
      if (move) {
        move.u = Math.min(1, move.u + uiDt / MOVE_SECONDS);
        const e = move.u < 0.5 ? 2 * move.u * move.u : 1 - 2 * (1 - move.u) * (1 - move.u);
        parts.cell.position.copy(legCurves[move.leg].getPointAt(e));
        if (move.u >= 1) arrive();
      }
      if (flashUntil && performance.now() > flashUntil) { for (const g of glowMeshes.values()) g.visible = false; flashUntil = 0; }
      // A gentle pulse so the cell is easy to find.
      parts.cell.scale.setScalar(1 + 0.12 * Math.sin(performance.now() / 260));
    },
    // For tests: choose a stop as if clicked, and read the state.
    choose,
    finishMove() { if (move) { move.u = 1; parts.cell.position.copy(legCurves[move.leg].getPointAt(1)); arrive(); } },
    targetsFor(key) { return (TARGETS[key] || []).map(([x, y, z]) => heart.localToWorld(new THREE.Vector3(x, y, z)).toArray()); },
    state() {
      return {
        active, step, at: ROUTE[step], hints, wrongTries: wrongTries.slice(), moving: !!move,
        finished: active && step >= ROUTE.length - 1, cellColour: `#${materials.cell.color.getHexString()}`,
        feedback: feedback.hidden ? '' : feedback.textContent, status: status.textContent,
        summary: summary.hidden ? '' : summary.textContent, lastPick,
      };
    },
  };
}

export { ROUTE };
