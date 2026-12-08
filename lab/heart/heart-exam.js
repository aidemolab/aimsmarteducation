// Heart page (lab/heart/), part 4: exam practice laid out like an exam paper.
// Questions come from heart-exam-data.js. Nothing is stored or sent anywhere.
import { PAPER, QUESTIONS } from './heart-exam-data.js';

// ---------- helpers ----------
function el(tag, attrs = {}, kids = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of [].concat(kids)) if (kid !== null && kid !== undefined && kid !== false) node.append(kid);
  return node;
}
// Text with **bold** as the only markup (built with text nodes, never innerHTML).
function rich(tag, text, attrs = {}) {
  const node = el(tag, attrs);
  String(text).split(/(\*\*[^*]+\*\*)/).forEach((bit) => {
    if (!bit) return;
    if (bit.startsWith('**')) node.append(el('strong', { text: bit.slice(2, -2) }));
    else node.append(document.createTextNode(bit));
  });
  return node;
}
const SVGNS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs = {}, text) {
  const node = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}
const marksText = (m) => `[${m} ${m === 1 ? 'mark' : 'marks'}]`;
const parseNum = (s) => {
  const t = String(s).trim().replace(/,/g, '').replace(/\s+/g, '').replace(/%$/, '');
  return /^[-+]?\d*\.?\d+$/.test(t) ? Number(t) : NaN;
};
// AQA-style number: each digit in its own box, for example 0 1 . 1
function qnum(n, cls) {
  const wrap = el('span', { class: cls, 'aria-label': `Question ${n}` });
  for (const ch of n) wrap.append(ch === '.' ? el('span', { class: 'xp-dot', 'aria-hidden': 'true', text: '.' }) : el('span', { class: 'xp-digit', 'aria-hidden': 'true', text: ch }));
  return wrap;
}

// ---------- figures (original line drawings) ----------
const FIGURES = {
  heart() {
    const s = svg('svg', { viewBox: '0 0 440 360', class: 'xp-svg' });
    const g = (t, a) => s.appendChild(svg(t, a));
    // vessels (unnamed): vena cava, aorta arch, pulmonary artery, pulmonary veins
    g('path', { class: 'f-vessel', d: 'M126 118 V62 H156 V118 Z' });
    g('path', { class: 'f-vessel-line', d: 'M198 122 V50 Q198 24 172 24 H92' });
    g('path', { class: 'f-vessel-core', d: 'M198 122 V50 Q198 24 172 24 H92' });
    g('path', { class: 'f-vessel-line', d: 'M244 120 V66 Q244 32 280 32 H306 Q342 32 342 66 V92' });
    g('path', { class: 'f-vessel-core', d: 'M244 120 V66 Q244 32 280 32 H306 Q342 32 342 66 V92' });
    g('path', { class: 'f-vessel', d: 'M318 126 H372 V146 H318 Z' });
    g('path', { class: 'f-vessel', d: 'M318 156 H372 V176 H318 Z' });
    // muscle
    g('path', { class: 'f-muscle', d: 'M120 112 H340 Q356 112 356 132 V250 Q356 312 246 348 Q118 312 108 248 V132 Q108 112 120 112 Z' });
    // chambers (A right atrium, B left atrium, C right ventricle, D left ventricle with a thicker wall)
    g('rect', { class: 'f-cavity', x: 122, y: 124, width: 96, height: 72, rx: 14 });
    g('rect', { class: 'f-cavity', x: 238, y: 124, width: 102, height: 72, rx: 14 });
    g('path', { class: 'f-cavity', d: 'M122 210 H216 V300 Q186 318 158 304 Q124 286 122 250 Z' });
    g('path', { class: 'f-cavity', d: 'M262 224 H326 V268 Q322 304 282 312 Q262 306 262 288 Z' });
    // valves between atria and ventricles
    g('path', { class: 'f-valve', d: 'M138 203 L158 211 M200 203 L180 211 M256 203 L276 211 M322 203 L302 211' });
    [['A', 170, 168], ['B', 289, 168], ['C', 170, 262], ['D', 294, 272]].forEach(([t, x, y]) => s.appendChild(svg('text', { class: 'f-letter', x, y, 'text-anchor': 'middle' }, t)));
    s.appendChild(svg('text', { class: 'f-note', x: 14, y: 350 }, 'Viewed from the front'));
    return s;
  },
  trace() {
    const s = svg('svg', { viewBox: '0 0 640 345', class: 'xp-svg' });
    const x0 = 70, px = 90; // 0 s at x0, 90 px per second, 6 s
    const X = (t) => x0 + t * px;
    const panel = (top, title, peaks) => {
      s.appendChild(svg('rect', { class: 'f-panel', x: x0, y: top, width: 6 * px, height: 110 }));
      for (let t = 1; t < 6; t++) s.appendChild(svg('line', { class: 'f-grid', x1: X(t), x2: X(t), y1: top, y2: top + 110 }));
      s.appendChild(svg('text', { class: 'f-title', x: x0, y: top - 8 }, title));
      const base = top + 80;
      let d = `M${X(0)} ${base}`;
      for (const t of peaks) {
        const x = X(t);
        d += ` L${x - 8} ${base} L${x - 4} ${base + 7} L${x} ${base - 62} L${x + 4} ${base + 12} L${x + 9} ${base}`;
      }
      d += ` L${X(6)} ${base}`;
      s.appendChild(svg('path', { class: 'f-trace', d }));
    };
    panel(26, 'Before the pacemaker was fitted', [0.5, 1.1, 2.6, 3.1, 4.9, 5.5]);
    panel(170, 'After the pacemaker was fitted', Array.from({ length: 7 }, (_, i) => (i + 0.5) * (6 / 7)));
    const ay = 296;
    s.appendChild(svg('line', { class: 'f-axis', x1: x0, x2: X(6), y1: ay, y2: ay }));
    for (let t = 0; t <= 6; t++) {
      s.appendChild(svg('line', { class: 'f-axis', x1: X(t), x2: X(t), y1: ay, y2: ay + 6 }));
      s.appendChild(svg('text', { class: 'f-tick', x: X(t), y: ay + 22, 'text-anchor': 'middle' }, String(t)));
    }
    s.appendChild(svg('text', { class: 'f-axis-label', x: X(3), y: 340, 'text-anchor': 'middle' }, 'Time in seconds'));
    return s;
  },
  vein() {
    const s = svg('svg', { viewBox: '0 0 460 330', class: 'xp-svg' });
    const draw = (cx, open, label) => {
      const top = 40, bottom = 270, half = 34, wall = 12;
      s.appendChild(svg('rect', { class: 'f-lumen', x: cx - half, y: top, width: half * 2, height: bottom - top }));
      s.appendChild(svg('rect', { class: 'f-wall', x: cx - half - wall, y: top, width: wall, height: bottom - top }));
      s.appendChild(svg('rect', { class: 'f-wall', x: cx + half, y: top, width: wall, height: bottom - top }));
      // valve flaps point towards the heart (up the page)
      const fy = 196;
      if (open) {
        s.appendChild(svg('path', { class: 'f-flap', d: `M${cx - half} ${fy} Q${cx - half + 4} ${fy - 30} ${cx - half + 10} ${fy - 58}` }));
        s.appendChild(svg('path', { class: 'f-flap', d: `M${cx + half} ${fy} Q${cx + half - 4} ${fy - 30} ${cx + half - 10} ${fy - 58}` }));
        s.appendChild(svg('path', { class: 'f-arrow', d: `M${cx} ${bottom - 20} V${top + 26}` }));
        s.appendChild(svg('path', { class: 'f-arrowhead', d: `M${cx - 9} ${top + 40} L${cx} ${top + 22} L${cx + 9} ${top + 40} Z` }));
      } else {
        s.appendChild(svg('path', { class: 'f-flap', d: `M${cx - half} ${fy} Q${cx - 16} ${fy - 20} ${cx - 1} ${fy - 44}` }));
        s.appendChild(svg('path', { class: 'f-flap', d: `M${cx + half} ${fy} Q${cx + 16} ${fy - 20} ${cx + 1} ${fy - 44}` }));
        s.appendChild(svg('path', { class: 'f-arrow', d: `M${cx} ${top + 30} V${fy - 70}` }));
        s.appendChild(svg('path', { class: 'f-arrowhead', d: `M${cx - 9} ${fy - 84} L${cx} ${fy - 64} L${cx + 9} ${fy - 84} Z` }));
      }
      s.appendChild(svg('text', { class: 'f-letter', x: cx, y: 302, 'text-anchor': 'middle' }, label));
    };
    draw(130, true, 'X');
    draw(300, false, 'Y');
    // direction of the heart
    s.appendChild(svg('path', { class: 'f-arrow', d: 'M420 190 V70' }));
    s.appendChild(svg('path', { class: 'f-arrowhead', d: 'M411 84 L420 64 L429 84 Z' }));
    s.appendChild(svg('text', { class: 'f-note', x: 420, y: 214, 'text-anchor': 'middle' }, 'towards'));
    s.appendChild(svg('text', { class: 'f-note', x: 420, y: 232, 'text-anchor': 'middle' }, 'the heart'));
    return s;
  }
};

function figure(f) {
  const cap = el('figcaption', { class: 'xp-figlabel', text: f.label });
  let body;
  if (f.svg) {
    body = FIGURES[f.svg]();
    body.setAttribute('role', 'img');
    body.setAttribute('aria-label', f.alt);
  } else {
    body = el('img', { src: f.img, alt: f.alt, width: f.width, height: f.height, loading: 'lazy', decoding: 'async', class: 'xp-photo' });
  }
  return el('figure', { class: `xp-figure${f.svg ? ` xp-fig-${f.svg}` : ''}` }, [cap, body]);
}

function table(t) {
  return el('div', { class: 'xp-table-wrap' }, [
    el('p', { class: 'xp-figlabel', text: t.label }),
    el('table', { class: 'xp-table' }, [
      el('caption', { class: 'visually-hidden', text: t.label }),
      el('thead', {}, el('tr', {}, t.head.map((h) => el('th', { scope: 'col', text: h })))),
      el('tbody', {}, t.rows.map((r) => el('tr', {}, r.map((c, i) => (i === 0 ? el('th', { scope: 'row', text: c }) : el('td', { text: c }))))))
    ])
  ]);
}

// ---------- mark scheme table ----------
function schemeTable(part, { self }) {
  const rows = part.scheme.map((pt, i) => {
    const id = `xp-${part.n}-pt${i}`;
    const cb = el('input', { type: 'checkbox', id, 'data-marks': String(pt.marks), 'aria-label': `Award ${pt.marks} mark: ${pt.answer}` });
    if (!self) cb.disabled = true;
    return {
      cb, pt,
      tr: el('tr', {}, [
        el('td', { 'data-label': 'Question', text: i === 0 ? part.n : '' }),
        el('td', { 'data-label': 'Answers', text: pt.answer }),
        el('td', { 'data-label': 'Extra information', text: pt.extra || '' }),
        el('td', { 'data-label': 'Mark', text: String(pt.marks) }),
        el('td', { 'data-label': 'AO / Spec. Ref.', text: `${pt.ao} ${pt.spec}` }),
        el('td', { 'data-label': 'Your mark', class: 'xp-award' }, el('label', { for: id, class: 'xp-award-label' }, [cb, el('span', { class: 'xp-box', 'aria-hidden': 'true' })]))
      ])
    };
  });
  const tbl = el('table', { class: 'xp-ms' }, [
    el('caption', { text: 'Mark scheme' }),
    el('thead', {}, el('tr', {}, ['Question', 'Answers', 'Extra information', 'Mark', 'AO / Spec. Ref.', 'Your mark'].map((h) => el('th', { scope: 'col', text: h })))),
    el('tbody', {}, rows.map((r) => r.tr))
  ]);
  return { node: el('div', { class: 'xp-ms-wrap' }, tbl), rows };
}

// ---------- parts ----------
function buildPart(part, onMark) {
  const wrap = el('section', { class: `xp-part xp-type-${part.type}`, 'data-part': part.n, 'aria-labelledby': `xp-${part.n}-q` });
  const body = el('div', { class: 'xp-body' });
  wrap.append(el('div', { class: 'xp-row' }, [qnum(part.n, 'xp-pnum'), body]));
  (part.lead || []).forEach((t) => body.append(rich('p', t)));
  if (part.figure) body.append(figure(part.figure));
  if (part.table) body.append(table(part.table));
  const ask = el('div', { class: 'xp-ask' }, [rich('p', part.ask, { id: `xp-${part.n}-q` }), el('span', { class: 'xp-marks', text: marksText(part.marks) })]);
  body.append(ask);
  if (part.equation) body.append(el('p', { text: 'Use the equation:' }), el('p', { class: 'xp-equation', text: part.equation }));
  if (part.use) body.append(rich('p', part.use));
  if (part.rubric) body.append(rich('p', part.rubric, { class: 'xp-rubric' }));

  const actions = el('div', { class: 'xp-actions' });
  const result = el('div', { class: 'xp-result', role: 'status', 'aria-live': 'polite' });
  const msHost = el('div', { class: 'xp-ms-host' });
  const kind = { tick: tickPart, lines: linesPart, calc: calcPart, text: textPart, extended: extendedPart }[part.type];
  const api = kind(part, body, actions, result, msHost, (m) => onMark(part.n, m));
  wrap.append(actions, result, msHost);
  wrap.partApi = api;
  return wrap;
}

function lockNote(result, kind, lines) {
  result.className = `xp-result is-${kind}`;
  result.replaceChildren(...lines.map((t, i) => el('p', { class: i === 0 ? 'xp-result-lead' : null, text: t })));
}

// Tick (✓) boxes. Each correct tick scores 1; each tick beyond the number asked for removes a mark.
function tickPart(part, body, actions, result, msHost, mark) {
  const list = el('div', { class: `xp-ticks${part.inline ? ' is-inline' : ''}`, role: 'group', 'aria-labelledby': `xp-${part.n}-q` });
  const boxes = part.options.map((o, i) => {
    const id = `xp-${part.n}-o${i}`;
    const cb = el('input', { type: 'checkbox', id, class: 'xp-tick-input' });
    list.append(el('label', { class: 'xp-tick', for: id }, [el('span', { class: 'xp-tick-text', text: o }), cb, el('span', { class: 'xp-box', 'aria-hidden': 'true' })]));
    return cb;
  });
  body.append(list);
  const btn = el('button', { type: 'button', class: 'xp-btn', text: 'Check answer' });
  actions.append(btn);
  btn.addEventListener('click', () => {
    const ticked = boxes.map((b, i) => (b.checked ? i : -1)).filter((i) => i >= 0);
    if (!ticked.length) { lockNote(result, 'info', ['Tick a box first.']); return; }
    const right = ticked.filter((i) => part.correct.includes(i)).length;
    const extra = Math.max(0, ticked.length - part.correct.length);
    const score = Math.max(0, Math.min(part.marks, right - extra));
    boxes.forEach((b, i) => {
      b.disabled = true;
      const lab = b.parentElement;
      if (part.correct.includes(i)) lab.classList.add('is-answer');
      if (b.checked && !part.correct.includes(i)) lab.classList.add('is-wrong');
    });
    btn.disabled = true;
    btn.textContent = 'Marked';
    const lines = [`${score === part.marks ? '✓' : score ? 'Partly right:' : '✗'} ${score} out of ${part.marks}.`, score === part.marks ? part.feedback.right : part.feedback.wrong];
    if (extra && right) lines.push(`You ticked ${ticked.length} boxes. Each tick beyond the ${part.correct.length} asked for removes a mark.`);
    lockNote(result, score === part.marks ? 'ok' : 'no', lines);
    const ms = schemeTable(part, { self: false });
    ms.rows.forEach((r) => { r.cb.checked = false; });
    let left = score; ms.rows.forEach((r) => { if (left > 0) { r.cb.checked = true; left -= r.pt.marks; } });
    msHost.replaceChildren(ms.node);
    mark(score);
  });
  return { boxes, button: btn };
}

// Draw one line from each box on the left. Select a left box then a right box (either order) to draw or remove a line.
function linesPart(part, body, actions, result, msHost, mark) {
  const links = new Set();
  let pick = null; // { side, i }
  let locked = false;
  const grid = el('div', { class: 'xp-lines' });
  const overlay = svg('svg', { class: 'xp-lines-svg', 'aria-hidden': 'true' });
  const colL = el('div', { class: 'xp-lines-col' }, el('p', { class: 'xp-lines-head', text: part.leftHead }));
  const colR = el('div', { class: 'xp-lines-col is-right' }, el('p', { class: 'xp-lines-head', text: part.rightHead }));
  const mk = (side, text, i) => {
    const b = el('button', { type: 'button', class: 'xp-line-box', 'data-side': side, 'data-i': String(i), 'aria-pressed': 'false', text });
    b.addEventListener('click', () => choose(side, i));
    return b;
  };
  const L = part.left.map((t, i) => mk('L', t, i));
  const R = part.right.map((t, i) => mk('R', t, i));
  colL.append(...L); colR.append(...R);
  const status = el('p', { class: 'xp-lines-status', 'aria-live': 'polite', text: 'Select a box on the left, then a box on the right, to draw a line. Select both again to remove it.' });
  const summary = el('ul', { class: 'xp-lines-list', 'aria-label': 'Lines you have drawn' });
  grid.append(colL, el('div', { class: 'xp-lines-gap' }), colR, overlay);
  body.append(grid, status, summary);

  function choose(side, i) {
    if (locked) return;
    if (!pick || pick.side === side) { pick = pick && pick.side === side && pick.i === i ? null : { side, i }; render(); return; }
    const l = side === 'L' ? i : pick.i;
    const r = side === 'R' ? i : pick.i;
    const key = `${l}-${r}`;
    if (links.has(key)) { links.delete(key); status.textContent = `Line removed: ${part.left[l]} to ${part.right[r]}.`; }
    else { links.add(key); status.textContent = `Line drawn: ${part.left[l]} to ${part.right[r]}.`; }
    pick = null;
    result.replaceChildren(); result.className = 'xp-result';
    render();
  }
  function draw() {
    overlay.replaceChildren();
    const box = grid.getBoundingClientRect();
    overlay.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    overlay.setAttribute('width', box.width);
    overlay.setAttribute('height', box.height);
    const line = (l, r, cls) => {
      const a = L[l].getBoundingClientRect(), b = R[r].getBoundingClientRect();
      const x1 = a.right - box.left, y1 = a.top + a.height / 2 - box.top, x2 = b.left - box.left, y2 = b.top + b.height / 2 - box.top;
      overlay.append(svg('line', { class: cls, x1, y1, x2, y2 }), svg('circle', { class: `${cls}-dot`, cx: x1, cy: y1, r: 3.5 }), svg('circle', { class: `${cls}-dot`, cx: x2, cy: y2, r: 3.5 }));
    };
    if (locked) part.correct.forEach((r, l) => { if (!links.has(`${l}-${r}`)) line(l, r, 'xp-ln-answer'); });
    for (const key of links) {
      const [l, r] = key.split('-').map(Number);
      line(l, r, locked ? (part.correct[l] === r && [...links].filter((k) => k.startsWith(`${l}-`)).length === 1 ? 'xp-ln-right' : 'xp-ln-wrong') : 'xp-ln');
    }
  }
  function render() {
    [...L, ...R].forEach((b) => {
      const on = pick && pick.side === b.dataset.side && pick.i === Number(b.dataset.i);
      b.setAttribute('aria-pressed', String(!!on));
      b.classList.toggle('is-picked', !!on);
      b.disabled = locked;
    });
    summary.replaceChildren(...[...links].map((k) => { const [l, r] = k.split('-').map(Number); return el('li', { text: `${part.left[l]} → ${part.right[r]}` }); }));
    draw();
  }
  new ResizeObserver(() => draw()).observe(grid);
  const clear = el('button', { type: 'button', class: 'xp-btn xp-btn-ghost', text: 'Clear lines' });
  clear.addEventListener('click', () => { if (locked) return; links.clear(); pick = null; status.textContent = 'All lines removed.'; render(); });
  const btn = el('button', { type: 'button', class: 'xp-btn', text: 'Check answer' });
  actions.append(btn, clear);
  btn.addEventListener('click', () => {
    if (!links.size) { lockNote(result, 'info', ['Draw at least one line first.']); return; }
    let score = 0;
    part.left.forEach((_, l) => {
      const from = [...links].filter((k) => k.startsWith(`${l}-`));
      if (from.length === 1 && from[0] === `${l}-${part.correct[l]}`) score += 1;
    });
    locked = true; pick = null;
    btn.disabled = true; btn.textContent = 'Marked'; clear.disabled = true;
    render();
    const multi = part.left.some((_, l) => [...links].filter((k) => k.startsWith(`${l}-`)).length > 1);
    const lines = [`${score === part.marks ? '✓' : score ? 'Partly right:' : '✗'} ${score} out of ${part.marks}.`, score === part.marks ? part.feedback.right : part.feedback.wrong];
    if (multi) lines.push('A box on the left with two or more lines from it scores no mark.');
    if (score < part.marks) lines.push('Correct lines you missed are shown dashed.');
    lockNote(result, score === part.marks ? 'ok' : 'no', lines);
    const ms = schemeTable(part, { self: false });
    ms.rows.forEach((r, l) => { const from = [...links].filter((k) => k.startsWith(`${l}-`)); r.cb.checked = from.length === 1 && from[0] === `${l}-${part.correct[l]}`; });
    msHost.replaceChildren(ms.node);
    mark(score);
  });
  render();
  return { choose, button: btn, links };
}

function answerLines(part, rows) {
  const id = `xp-${part.n}-a`;
  const ta = el('textarea', { id, rows: String(rows), class: 'xp-lined', 'aria-labelledby': `xp-${part.n}-q`, spellcheck: 'true' });
  return { ta, node: el('div', { class: 'xp-answer' }, [el('label', { class: 'visually-hidden', for: id, text: `Answer to ${part.n}` }), ta]) };
}

function revealButton(actions, label = 'Show mark scheme') {
  const btn = el('button', { type: 'button', class: 'xp-btn', text: label, 'aria-expanded': 'false' });
  actions.append(btn);
  return btn;
}

// Self-marked text answer: reveal, then tick the marking points earned.
function textPart(part, body, actions, result, msHost, mark) {
  const a = answerLines(part, part.lines || 3);
  body.append(a.node);
  const btn = revealButton(actions);
  btn.addEventListener('click', () => {
    a.ta.readOnly = true;
    btn.disabled = true; btn.setAttribute('aria-expanded', 'true'); btn.textContent = 'Mark scheme shown';
    const ms = schemeTable(part, { self: true });
    msHost.replaceChildren(el('p', { class: 'xp-ms-lead', text: a.ta.value.trim() ? 'Compare your answer with the mark scheme. Tick each marking point your answer makes.' : 'No answer written. Read the mark scheme, then try the next part.' }), ms.node);
    const update = () => {
      const m = Math.min(part.marks, ms.rows.reduce((n, r) => n + (r.cb.checked ? r.pt.marks : 0), 0));
      lockNote(result, 'self', [`Your mark: ${m} out of ${part.marks}.`]);
      mark(m);
    };
    ms.rows.forEach((r) => r.cb.addEventListener('change', update));
    update();
  });
  return { textarea: a.ta, button: btn };
}

// Calculation: working space plus answer line. The final answer is auto-marked; a method mark can be ticked.
function calcPart(part, body, actions, result, msHost, mark) {
  const wid = `xp-${part.n}-w`, aid = `xp-${part.n}-ans`;
  const work = el('textarea', { id: wid, rows: '4', class: 'xp-working' });
  const input = el('input', { id: aid, type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'xp-answer-line' });
  body.append(
    el('div', { class: 'xp-calc' }, [
      el('label', { class: 'xp-working-label', for: wid, text: 'Working' }), work,
      el('p', { class: 'xp-answer-row' }, [el('label', { for: aid, text: part.answerLabel }), ' ', input, ' ', el('span', { class: 'xp-unit', text: part.unit })])
    ])
  );
  const btn = revealButton(actions);
  btn.addEventListener('click', () => {
    const v = parseNum(input.value);
    work.readOnly = true; input.readOnly = true;
    btn.disabled = true; btn.setAttribute('aria-expanded', 'true'); btn.textContent = 'Mark scheme shown';
    const ms = schemeTable(part, { self: true });
    let auto = null, note = '';
    if (!Number.isNaN(v) && Math.abs(v - part.answer) < 1e-9) { auto = part.marks; note = `Correct answer: ${part.marks} out of ${part.marks}.`; }
    else if (!Number.isNaN(v) && part.partial) {
      const p = part.partial.find((pp) => pp.values.some((x) => Math.abs(x - v) < 1e-9));
      if (p) { auto = p.marks; note = p.note; }
    }
    if (auto !== null) {
      let left = auto;
      ms.rows.forEach((r) => { r.cb.checked = left > 0; if (left > 0) left -= r.pt.marks; r.cb.disabled = true; });
      msHost.replaceChildren(ms.node);
      lockNote(result, auto === part.marks ? 'ok' : 'no', [note, `Your mark: ${auto} out of ${part.marks}.`]);
      mark(auto);
      return;
    }
    ms.rows.forEach((r) => { if (!r.pt.method) r.cb.disabled = true; });
    msHost.replaceChildren(el('p', { class: 'xp-ms-lead', text: Number.isNaN(v) ? `No answer on the answer line. The answer is ${part.answer} ${part.unit}.` : `Your answer is not ${part.answer} ${part.unit}, so the answer mark is not given. If your working shows the method in the mark scheme (including an error carried forward), tick the method mark.` }), ms.node);
    const update = () => {
      const m = ms.rows.reduce((n, r) => n + (r.cb.checked ? r.pt.marks : 0), 0);
      lockNote(result, 'self', [`Your mark: ${m} out of ${part.marks}.`]);
      mark(m);
    };
    ms.rows.forEach((r) => r.cb.addEventListener('change', update));
    update();
  });
  return { input, working: work, button: btn };
}

// 6-mark level-of-response answer.
function extendedPart(part, body, actions, result, msHost, mark) {
  const a = answerLines(part, part.lines || 12);
  body.append(a.node);
  const btn = revealButton(actions);
  btn.addEventListener('click', () => {
    a.ta.readOnly = true;
    btn.disabled = true; btn.setAttribute('aria-expanded', 'true'); btn.textContent = 'Mark scheme shown';
    const sid = `xp-${part.n}-self`;
    const sel = el('select', { id: sid, class: 'xp-select' }, [el('option', { value: '', text: 'Choose…' }), ...Array.from({ length: part.marks + 1 }, (_, i) => el('option', { value: String(i), text: String(i) }))]);
    sel.addEventListener('change', () => {
      if (sel.value === '') return;
      const m = Number(sel.value);
      lockNote(result, 'self', [`Your mark: ${m} out of ${part.marks}.`]);
      mark(m);
    });
    msHost.replaceChildren(el('div', { class: 'xp-ms-wrap' }, [
      el('table', { class: 'xp-ms xp-levels' }, [
        el('caption', { text: 'Mark scheme' }),
        el('thead', {}, el('tr', {}, ['Question', 'Answers', 'Mark', 'AO / Spec. Ref.'].map((h) => el('th', { scope: 'col', text: h })))),
        el('tbody', {}, part.levels.map((l, i) => el('tr', {}, [
          el('td', { 'data-label': 'Question', text: i === 0 ? part.n : '' }),
          el('td', { 'data-label': 'Answers' }, l.level ? [el('strong', { text: `Level ${l.level}: ` }), l.text] : l.text),
          el('td', { 'data-label': 'Mark', text: l.marks }),
          el('td', { 'data-label': 'AO / Spec. Ref.', text: i === 0 ? `${part.ao} ${part.spec}` : '' })
        ])))
      ])
    ]),
    el('div', { class: 'xp-indicative' }, [
      el('h5', { text: 'Indicative content' }),
      ...part.indicative.map((g) => el('div', {}, [el('p', { class: 'xp-ind-head', text: g.head }), el('ul', {}, g.points.map((p) => el('li', { text: p })))])),
      ...part.levelNotes.map((t) => el('p', { class: 'xp-ind-note', text: t }))
    ]),
    el('div', { class: 'xp-self' }, [el('label', { for: sid, text: `Read the levels, decide which level your answer reaches, then choose your mark (0 to ${part.marks}):` }), sel]));
    lockNote(result, 'self', ['Choose your mark below the mark scheme.']);
  });
  return { textarea: a.ta, button: btn };
}

// ---------- the paper ----------
function buildPaper(root) {
  const total = QUESTIONS.reduce((n, q) => n + q.parts.reduce((m, p) => m + p.marks, 0), 0);
  const allParts = QUESTIONS.flatMap((q) => q.parts);
  const scores = {};
  let current = 0;

  const score = el('p', { class: 'xp-score', 'aria-live': 'polite' });
  const head = el('header', { class: 'xp-cover' }, [
    el('div', { class: 'xp-cover-top' }, [
      el('p', { class: 'xp-cover-subject', text: 'GCSE Biology' }),
      el('p', { class: 'xp-cover-tier', text: PAPER.tier })
    ]),
    el('p', { class: 'xp-cover-title', text: PAPER.title }),
    el('p', { class: 'xp-cover-label', text: PAPER.label }),
    el('p', { class: 'xp-cover-meta', text: `Time allowed: about ${PAPER.time} minutes · Total: ${total} marks · ${QUESTIONS.length} questions` }),
    el('div', { class: 'xp-cover-instr' }, [el('p', { class: 'xp-cover-instr-head', text: 'Instructions' }), el('ul', {}, PAPER.instructions.map((t) => el('li', { text: t })))]),
    score
  ]);
  const nav = el('ol', { class: 'xp-nav', 'aria-label': 'Exam questions' });
  const sheet = el('div', { class: 'xp-sheet' });
  const counter = el('p', { class: 'xp-counter', 'aria-live': 'polite' });
  const prev = el('button', { type: 'button', class: 'xp-btn xp-btn-ghost', text: '← Previous' });
  const next = el('button', { type: 'button', class: 'xp-btn', text: 'Next →' });

  const navBtns = QUESTIONS.map((q, i) => {
    const m = q.parts.reduce((n, p) => n + p.marks, 0);
    const b = el('button', { type: 'button', class: 'xp-nav-btn', 'aria-label': `Question ${i + 1}, ${m} marks`, text: `Q${i + 1}` });
    b.addEventListener('click', () => show(i, true));
    nav.append(el('li', {}, b));
    return b;
  });

  const cards = QUESTIONS.map((q) => {
    const m = q.parts.reduce((n, p) => n + p.marks, 0);
    const card = el('article', { class: 'xp-q', 'data-q': q.n, 'aria-labelledby': `xp-q${q.n}` });
    const stem = el('div', { class: 'xp-stem' }, q.stem.map((t) => rich('p', t)));
    card.append(
      el('h3', { class: 'visually-hidden', id: `xp-q${q.n}`, tabindex: '-1', text: `Question ${Number(q.n)} (${m} marks)` }),
      el('div', { class: 'xp-row xp-qrow' }, [qnum(q.n, 'xp-qnum'), stem])
    );
    if (q.figure) stem.append(figure(q.figure));
    if (q.table) stem.append(table(q.table));
    q.parts.forEach((p) => card.append(buildPart(p, onMark)));
    card.append(el('p', { class: 'xp-qtotal', 'data-qtotal': q.n }));
    return card;
  });
  sheet.append(...cards);
  root.replaceChildren(head, nav, sheet, el('div', { class: 'xp-pager' }, [prev, counter, next]));
  prev.addEventListener('click', () => show(current - 1, true));
  next.addEventListener('click', () => show(current + 1, true));

  function onMark(partN, m) {
    scores[partN] = m;
    refresh();
  }
  function refresh() {
    const got = Object.values(scores).reduce((a, b) => a + b, 0);
    const marked = allParts.filter((p) => p.n in scores);
    const possible = marked.reduce((a, p) => a + p.marks, 0);
    score.textContent = marked.length
      ? `Your marks so far: ${got} out of ${possible} (${marked.length} of ${allParts.length} parts marked). Whole paper: ${total} marks.`
      : `Your marks so far: 0. Mark each part to keep a running score out of ${total}.`;
    QUESTIONS.forEach((q, i) => {
      const done = q.parts.every((p) => p.n in scores);
      navBtns[i].classList.toggle('is-done', done);
      const qm = q.parts.reduce((n, p) => n + p.marks, 0);
      const qg = q.parts.reduce((n, p) => n + (scores[p.n] || 0), 0);
      cards[i].querySelector('.xp-qtotal').textContent = done ? `Question ${Number(q.n)}: ${qg} out of ${qm}` : '';
    });
  }
  function show(i, focus) {
    current = Math.max(0, Math.min(QUESTIONS.length - 1, i));
    cards.forEach((c, j) => { c.hidden = j !== current; });
    navBtns.forEach((b, j) => { if (j === current) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    counter.textContent = `Question ${current + 1} of ${QUESTIONS.length}`;
    prev.disabled = current === 0;
    next.disabled = current === QUESTIONS.length - 1;
    if (focus) cards[current].querySelector('h3').focus();
  }
  refresh();
  show(0, false);
  return { show, scores, total, parts: allParts.length };
}

const root = document.querySelector('[data-exam-paper]');
if (root) window.__heartExam = buildPaper(root); // exposed for automated checks only
