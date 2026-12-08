// Labels for the heart explainer: no label overlaps another label, covers the part it
// names, covers an overlay panel or runs off the view, on any screen size.
//
// Same approach as the comparison page fix (PR #11): the shell pins each label to its
// 3D point every frame; this runs after it and moves each label's text to a clear spot.
// Here the clear spots are outside the whole model on screen (so no label can cover
// any part), with a thin leader line from the label to its point:
//   - columns to the left and right of the model on wide views,
//   - bands above and below it on tall views (phones),
// whichever fits more labels. Labels in a column keep the top-to-bottom order of their
// points, so leader lines do not cross. A label with no clear spot is left out.
// Labels show only at rest: they hide while the camera moves (dragging, zooming, the
// view changing between stages) and come back when it stops.

const ORDER = ['rightAtrium', 'leftAtrium', 'rightVentricle', 'leftVentricle', 'venaCava', 'aorta', 'pulmonaryArtery',
  'pulmonaryVein', 'valve', 'coronary', 'lungs', 'pacemakerCells', 'artificialPacemaker', 'plaque', 'stent'];
const MARGIN = 6;    // px from the view's edges
const GAP = 16;      // px between the model and the labels
const ROW_GAP = 6;   // px between labels
const REST_MS = 220; // the camera must be still this long before labels show

export function createLabelLayout({ THREE, api, viewport, parts, modelParts, priority }) {
  const layer = viewport.querySelector('.aim-labels:not(.aim-labels-fixed)');
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'heart-leaders');
  svg.setAttribute('aria-hidden', 'true');
  layer?.before(svg);
  const lines = new Map();
  const box3 = new THREE.Box3();
  const v = new THREE.Vector3();
  const lastCam = new THREE.Matrix4();
  let lastMove = -Infinity;
  let dragging = false;
  let layout = { key: '', placed: new Map(), mode: '', dropped: [], modelRect: null };
  const sizes = new Map();

  api.controls.addEventListener('start', () => { dragging = true; });
  api.controls.addEventListener('end', () => { dragging = false; lastMove = performance.now(); });

  // Screen rectangle (px, viewport-relative) of a set of objects' bounding boxes.
  function screenRect(objs, w, h) {
    let l = Infinity; let t = Infinity; let r = -Infinity; let b = -Infinity;
    for (const o of objs) {
      if (!o) continue;
      box3.setFromObject(o);
      if (box3.isEmpty()) continue;
      for (let i = 0; i < 8; i++) {
        v.set(i & 1 ? box3.max.x : box3.min.x, i & 2 ? box3.max.y : box3.min.y, i & 4 ? box3.max.z : box3.min.z).project(api.camera);
        const x = ((v.x + 1) / 2) * w;
        const y = ((1 - v.y) / 2) * h;
        l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
      }
    }
    return Number.isFinite(l) ? { l, t, r, b } : null;
  }

  const clash = (a, c, m = ROW_GAP) => a.l < c.r + m && c.l < a.r + m && a.t < c.b + m && c.t < a.b + m;

  // Vertical column: x span fixed, labels keep the order of their points.
  function packColumn(list, x0, x1, obstacles, H) {
    const blocks = obstacles.filter((o) => o.l < x1 + ROW_GAP && x0 - ROW_GAP < o.r);
    const out = [];
    let cursor = MARGIN;
    for (const it of list) {
      let top = Math.max(it.ay - it.h / 2, cursor);
      for (let guard = 0; guard < 20; guard++) {
        const hit = blocks.find((o) => top < o.b + ROW_GAP && o.t - ROW_GAP < top + it.h);
        if (!hit) break;
        top = hit.b + ROW_GAP;
      }
      out.push({ it, top });
      cursor = top + it.h + ROW_GAP;
    }
    // Pull back up from the bottom edge, keeping order and clear of obstacles.
    let limit = H - MARGIN;
    for (let i = out.length - 1; i >= 0; i--) {
      const p = out[i];
      if (p.top + p.it.h > limit) p.top = limit - p.it.h;
      for (let guard = 0; guard < 20; guard++) {
        const hit = blocks.find((o) => p.top < o.b + ROW_GAP && o.t - ROW_GAP < p.top + p.it.h);
        if (!hit) break;
        p.top = hit.t - ROW_GAP - p.it.h;
      }
      limit = p.top - ROW_GAP;
    }
    return out;
  }

  // Parts in a horizontal strip (rows) or a vertical strip (columns) of the screen.
  const inRows = (parts, t, b) => parts.filter((p) => p.t < b + ROW_GAP && t - ROW_GAP < p.b);
  const inCols = (parts, l, r) => parts.filter((p) => p.l < r + ROW_GAP && l - ROW_GAP < p.r);

  // Columns: each label beside the model, in the order of the points, and outside every
  // part in its own row (so it can tuck into the gaps between the vessels).
  function columns(items, rect, parts, panels, W, H) {
    const mid = (rect.l + rect.r) / 2;
    const sides = { L: [], R: [] };
    for (const it of items) { it.group = it.ax < mid ? 'L' : 'R'; sides[it.group].push(it); }
    const placed = [];
    const fail = [];
    for (const side of ['L', 'R']) {
      const list = sides[side].sort((a, b) => a.ay - b.ay);
      if (!list.length) continue;
      const blocks = panels.filter((o) => (side === 'L' ? o.l < mid : o.r > mid));
      const x0 = side === 'L' ? MARGIN : mid;
      const x1 = side === 'L' ? mid : W - MARGIN;
      for (const p of packColumn(list, x0, x1, blocks, H)) {
        const row = inRows(parts, p.top, p.top + p.it.h);
        let l;
        if (side === 'L') {
          const edge = Math.min(p.it.ax, ...row.map((q) => q.l)) - GAP;
          l = edge - p.it.w;
        } else {
          l = Math.max(p.it.ax, ...row.map((q) => q.r)) + GAP;
        }
        placed.push({ it: p.it, rect: { l, t: p.top, r: l + p.it.w, b: p.top + p.it.h }, side });
      }
    }
    return { placed, fail };
  }

  // Bands: up to two rows of labels above the model and two below. Higher-priority
  // labels take the row nearest the model; within a row, labels keep the left-to-right
  // order of their points. Each label sits just above (or below) every part in its own
  // column, and a second-row label also clears the first row. validate() rejects any
  // leader line that would pass through a label.
  function bands(items, rect, parts, panels, W, H) {
    const mid = (rect.t + rect.b) / 2;
    const fail = [];
    const groups = { top: [], bottom: [] };
    for (const it of items) { it.group = it.ay < mid ? 'top' : 'bottom'; groups[it.group].push(it); }
    const placed = [];
    for (const band of ['top', 'bottom']) {
      const rows = [[], []];
      const widths = [0, 0];
      for (const it of groups[band]) { // already in priority order
        const k = [0, 1].find((i) => widths[i] + (rows[i].length ? ROW_GAP : 0) + it.w <= W - 2 * MARGIN);
        if (k == null) { fail.push(it); continue; }
        widths[k] += (rows[k].length ? ROW_GAP : 0) + it.w;
        rows[k].push(it);
      }
      const done = [];
      rows.forEach((row) => {
        row.sort((a, b) => a.ax - b.ax);
        const xs = [];
        let cursor = MARGIN;
        for (const it of row) { const x = Math.max(it.ax - it.w / 2, cursor); xs.push(x); cursor = x + it.w + ROW_GAP; }
        let limit = W - MARGIN;
        for (let i = row.length - 1; i >= 0; i--) { if (xs[i] + row[i].w > limit) xs[i] = limit - row[i].w; limit = xs[i] - ROW_GAP; }
        const placedRow = [];
        row.forEach((it, i) => {
          const l = xs[i];
          const r = l + it.w;
          const col = [...inCols(parts, l, r), ...inCols(done, l, r)];
          const t = band === 'top'
            ? Math.min(it.ay, ...col.map((q) => q.t)) - GAP - it.h
            : Math.max(it.ay, ...col.map((q) => q.b)) + GAP;
          const rectL = { l, t, r, b: t + it.h };
          placed.push({ it, rect: rectL, side: band });
          placedRow.push(rectL);
        });
        done.push(...placedRow);
      });
    }
    return { placed, fail };
  }

  // Does the segment (x1,y1)-(x2,y2) pass through rectangle r?
  function segHitsRect(x1, y1, x2, y2, r) {
    let t0 = 0; let t1 = 1;
    const dx = x2 - x1; const dy = y2 - y1;
    for (const [p, q] of [[-dx, x1 - r.l], [dx, r.r - x1], [-dy, y1 - r.t], [dy, r.b - y1]]) {
      if (p === 0) { if (q < 0) return false; continue; }
      const t = q / p;
      if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return t0 < t1;
  }

  const leaderEnd = (it, r) => [Math.min(Math.max(it.ax, r.l), r.r), Math.min(Math.max(it.ay, r.t), r.b)];

  // Keeps only placements inside the view, clear of every part, every panel, each other,
  // and with leader lines that do not pass through another label.
  function validate(result, parts, panels, W, H) {
    const ok = [];
    const fail = [...result.fail];
    for (const p of result.placed) {
      const r = p.rect;
      const inside = r.l >= MARGIN - 0.5 && r.t >= MARGIN - 0.5 && r.r <= W - MARGIN + 0.5 && r.b <= H - MARGIN + 0.5;
      const clear = inside && !parts.some((q) => clash(r, q, 1)) && !panels.some((o) => clash(r, o, 2)) && !ok.some((q) => clash(r, q.rect, 1));
      const [ex, ey] = leaderEnd(p.it, r);
      const leadersOk = clear && !ok.some((q) => segHitsRect(p.it.ax, p.it.ay, ex, ey, q.rect))
        && !ok.some((q) => { const [qx, qy] = leaderEnd(q.it, q.rect); return segHitsRect(q.it.ax, q.it.ay, qx, qy, r); });
      if (leadersOk) ok.push(p); else fail.push(p.it);
    }
    return { placed: ok, fail };
  }

  function solve(items, rect, parts, panels, W, H) {
    const tall = H > W * 1.05;
    let best = null;
    // Drop the lowest-priority label until everything left fits (in either layout).
    let list = items.slice();
    for (let round = 0; round <= items.length; round++) {
      const a = validate(columns(list, rect, parts, panels, W, H), parts, panels, W, H);
      const b = validate(bands(list, rect, parts, panels, W, H), parts, panels, W, H);
      const pick = (a.placed.length > b.placed.length || (a.placed.length === b.placed.length && !tall)) ? { ...a, mode: 'columns' } : { ...b, mode: 'bands' };
      if (!best || pick.placed.length > best.placed.length) best = pick;
      if (!pick.fail.length) { best = pick; break; }
      // Drop the lowest-priority label from a column or band that has a label left out.
      const full = new Set(pick.fail.map((it) => it.group));
      let drop = -1;
      for (let i = list.length - 1; i >= 0; i--) if (full.has(list[i].group)) { drop = i; break; }
      list = list.filter((_, i) => i !== (drop < 0 ? list.length - 1 : drop));
    }
    return best;
  }

  // Screen rectangles of every part: boxes for solid parts, and short sections along each
  // vessel (with its radius), so labels can use the gaps between vessels.
  const vA = new THREE.Vector3();
  function partRects(descs, w, h) {
    const out = [];
    const cam = api.camera;
    const focal = h / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    for (const d of descs) {
      if (d.curve) {
        const pts = d.pts || (d.pts = d.curve.getSpacedPoints(36));
        for (let i = 0; i < pts.length - 1; i += 4) {
          let l = Infinity; let t = Infinity; let r = -Infinity; let b = -Infinity; let rad = 0;
          for (let j = i; j <= Math.min(i + 4, pts.length - 1); j++) {
            vA.copy(pts[j]).applyMatrix4(d.space.matrixWorld);
            const depth = vA.distanceTo(cam.position);
            rad = Math.max(rad, (d.radius * focal) / Math.max(depth, 0.1));
            vA.project(cam);
            const x = ((vA.x + 1) / 2) * w;
            const y = ((1 - vA.y) / 2) * h;
            l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
          }
          out.push({ l: l - rad - 1, t: t - rad - 1, r: r + rad + 1, b: b + rad + 1 });
        }
      } else {
        const rr = screenRect([d.obj], w, h);
        if (rr) out.push(rr);
      }
    }
    return out;
  }

  function cameraMoved() {
    api.camera.updateMatrixWorld();
    const e = api.camera.matrixWorld.elements;
    const o = lastCam.elements;
    let moved = false;
    for (let i = 0; i < 16; i++) if (Math.abs(e[i] - o[i]) > 1e-5) { moved = true; break; }
    if (moved) lastCam.copy(api.camera.matrixWorld);
    return moved;
  }

  function hideAll() {
    svg.classList.add('is-hidden');
    layer?.classList.add('heart-labels-moving');
  }

  function update() {
    if (!layer) return;
    const now = performance.now();
    if (cameraMoved() || dragging || api.cameraMove?.active) lastMove = now;
    const W = viewport.clientWidth;
    const H = viewport.clientHeight;
    const nodes = [...layer.querySelectorAll('.aim-label')].filter((n) => !n.hidden);
    if (layer.hidden || !nodes.length) { hideAll(); layout.visible = false; return; }
    if (now - lastMove < REST_MS) { hideAll(); layout.visible = false; return; }

    const vb = viewport.getBoundingClientRect();
    const local = (el) => { const r = el.getBoundingClientRect(); return { l: r.left - vb.left, t: r.top - vb.top, r: r.right - vb.left, b: r.bottom - vb.top }; };
    const obstacles = [...viewport.querySelectorAll('.aim-notice, .aim-badges > li, .aim-overlay > *:not([hidden])')]
      .filter((el) => el.offsetWidth > 0 && el.offsetHeight > 0).map(local);
    const parts = partRects(modelParts(), W, H);
    if (!parts.length) { hideAll(); return; }
    const rect = parts.reduce((u, q) => ({ l: Math.min(u.l, q.l), t: Math.min(u.t, q.t), r: Math.max(u.r, q.r), b: Math.max(u.b, q.b) }));

    const items = [];
    for (const node of nodes) {
      const key = node.dataset.key;
      const pill = node.firstElementChild;
      node.classList.add('heart-callout');
      let size = sizes.get(key);
      if (!size || size.text !== pill.textContent) {
        pill.style.left = '0px'; pill.style.top = '0px';
        size = { text: pill.textContent, w: Math.ceil(pill.offsetWidth), h: Math.ceil(pill.offsetHeight) };
        sizes.set(key, size);
      }
      const m = /translate\(([-\d.e]+)px,\s*([-\d.e]+)px\)/.exec(node.style.transform);
      if (!m) continue;
      items.push({ key, node, pill, w: size.w, h: size.h, ax: Number(m[1]), ay: Number(m[2]) });
    }
    // Priority order: the stage can put its own labels first (see heart.js).
    const order = priority?.() || ORDER;
    items.sort((a, b) => (order.indexOf(a.key) + 99) % 99 - (order.indexOf(b.key) + 99) % 99);

    const r0 = Math.round;
    const key = [r0(W), r0(H), ...parts.map((q) => `${r0(q.l)},${r0(q.t)},${r0(q.r)},${r0(q.b)}`),
      order.join(','), ...items.map((it) => `${it.key}:${r0(it.ax)},${r0(it.ay)},${it.w}`),
      ...obstacles.map((o) => `${r0(o.l)},${r0(o.t)},${r0(o.r)},${r0(o.b)}`)].join('|');
    if (key !== layout.key) {
      const best = solve(items, rect, parts, obstacles, W, H);
      layout = {
        key, mode: best.mode, modelRect: rect,
        placed: new Map(best.placed.map((p) => [p.it.key, p.rect])),
        dropped: items.filter((it) => !best.placed.some((p) => p.it.key === it.key)).map((it) => it.key),
      };
    }

    // Apply: text to its spot, leader line from the point to the nearest edge of the text.
    const seen = new Set();
    for (const it of items) {
      const r = layout.placed.get(it.key);
      if (!r) { it.node.hidden = true; continue; }
      it.pill.style.left = `${r.l - it.ax}px`;
      it.pill.style.top = `${r.t - it.ay}px`;
      const [ex, ey] = leaderEnd(it, r);
      let line = lines.get(it.key);
      if (!line) { line = document.createElementNS(svgNS, 'line'); svg.append(line); lines.set(it.key, line); }
      line.setAttribute('x1', it.ax.toFixed(1)); line.setAttribute('y1', it.ay.toFixed(1));
      line.setAttribute('x2', ex.toFixed(1)); line.setAttribute('y2', ey.toFixed(1));
      seen.add(it.key);
    }
    for (const [k, line] of lines) line.style.display = seen.has(k) ? '' : 'none';
    svg.classList.remove('is-hidden');
    layer.classList.remove('heart-labels-moving');
    layout.visible = true;
  }

  return {
    update,
    // For tests: where every shown label is, the part it names and the model on screen.
    state() {
      const W = viewport.clientWidth;
      const H = viewport.clientHeight;
      const vb = viewport.getBoundingClientRect();
      const shown = [...(layer?.querySelectorAll('.aim-label') || [])].filter((n) => !n.hidden && layout.visible);
      return {
        mode: layout.mode, dropped: layout.dropped, visible: !!layout.visible, viewport: [W, H],
        modelRects: partRects(modelParts(), W, H),
        labels: shown.map((n) => {
          const r = n.firstElementChild.getBoundingClientRect();
          return {
            key: n.dataset.key, text: n.firstElementChild.textContent,
            rect: { l: r.left - vb.left, t: r.top - vb.top, r: r.right - vb.left, b: r.bottom - vb.top },
            partRect: screenRect(parts[n.dataset.key] || [], W, H),
          };
        }),
      };
    },
  };
}
