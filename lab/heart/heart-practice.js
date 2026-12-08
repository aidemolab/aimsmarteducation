// Heart page (lab/heart/): Guided practice and Exam practice.
// One question shows at a time, so the page stays short. Nothing is stored or sent anywhere.
import { GUIDED, EXAM, EXAM_INTRO } from './heart-practice-data.js';

// ---------- small helpers ----------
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
const SVGNS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs = {}, kids = []) {
  const node = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const kid of [].concat(kids)) if (kid) node.append(kid);
  return node;
}
const nearly = (a, b) => Math.abs(a - b) < 1e-9;
const parseNum = (s) => {
  const t = String(s).trim().replace(/,/g, '').replace(/\s+/g, '');
  const m = t.match(/^[-+]?\d*\.?\d+/);
  return m ? Number(m[0]) : NaN;
};
// Fixed scrambled order (not random), so every learner sees the same question.
const SCRAMBLE = [2, 0, 3, 1, 5, 4];
const scrambled = (list) => SCRAMBLE.filter((i) => i < list.length).map((i) => list[i]).concat(list.slice(SCRAMBLE.length));

function feedback(box, kind, lines) {
  box.className = `gp-feedback is-${kind}`;
  box.replaceChildren(...[].concat(lines).map((t, i) => el('p', { text: t, class: i === 0 ? 'gp-feedback-lead' : null })));
}

// ======================================================================
// Guided practice
// ======================================================================
function buildGuided(root) {
  const state = GUIDED.map(() => ({ attempts: 0, hint: false, solved: false, firstTry: false }));
  let current = 0;

  const nav = el('ol', { class: 'gp-nav', 'aria-label': 'Guided practice questions' });
  const stage = el('div', { class: 'gp-stage' });
  const counter = el('p', { class: 'gp-counter', 'aria-live': 'polite' });
  const prev = el('button', { type: 'button', class: 'gp-btn gp-btn-ghost', text: '← Previous' });
  const next = el('button', { type: 'button', class: 'gp-btn', text: 'Next →' });
  const pager = el('div', { class: 'gp-pager' }, [prev, counter, next]);
  const summary = el('section', { class: 'gp-summary', hidden: true, 'aria-labelledby': 'gp-summary-title', tabindex: '-1' });

  const navButtons = GUIDED.map((q, i) => {
    const b = el('button', { type: 'button', class: 'gp-nav-btn', 'aria-label': `Question ${i + 1}: ${q.topic}`, text: String(i + 1) });
    b.addEventListener('click', () => show(i, true));
    nav.append(el('li', {}, b));
    return b;
  });

  const cards = GUIDED.map((q, i) => buildQuestion(q, i, state[i], () => onSolved(i)));
  cards.forEach((c) => stage.append(c));
  root.replaceChildren(nav, stage, pager, summary);

  prev.addEventListener('click', () => show(current - 1, true));
  next.addEventListener('click', () => {
    if (current === GUIDED.length - 1) showSummary();
    else show(current + 1, true);
  });

  function onSolved(i) {
    navButtons[i].classList.add('is-done');
    navButtons[i].setAttribute('aria-label', `Question ${i + 1}: ${GUIDED[i].topic} (answered)`);
    if (state.every((s) => s.solved)) next.textContent = current === GUIDED.length - 1 ? 'See your summary →' : 'Next →';
  }

  function show(i, focus) {
    current = Math.max(0, Math.min(GUIDED.length - 1, i));
    summary.hidden = true;
    stage.hidden = false;
    cards.forEach((c, j) => { c.hidden = j !== current; });
    navButtons.forEach((b, j) => {
      if (j === current) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    counter.textContent = `Question ${current + 1} of ${GUIDED.length}`;
    prev.disabled = current === 0;
    next.textContent = current === GUIDED.length - 1 ? 'See your summary →' : 'Next →';
    if (focus) cards[current].querySelector('h3').focus();
  }

  function showSummary() {
    stage.hidden = true;
    navButtons.forEach((b) => b.removeAttribute('aria-current'));
    const answered = state.filter((s) => s.solved).length;
    const first = state.filter((s) => s.firstTry).length;
    const hints = state.filter((s) => s.hint).length;
    counter.textContent = 'Summary';
    next.textContent = 'See your summary →';
    const rows = GUIDED.map((q, i) => el('li', { class: state[i].solved ? 'is-done' : 'is-open' }, [
      el('span', { class: 'gp-sum-q', text: `${i + 1}. ${q.topic}` }),
      el('span', { class: 'gp-sum-r', text: !state[i].solved ? 'Not answered yet' : state[i].firstTry ? 'Right first time' : `Right after ${state[i].attempts} tries` }),
      state[i].hint ? el('span', { class: 'gp-sum-h', text: 'hint used' }) : null
    ]));
    summary.replaceChildren(
      el('h3', { id: 'gp-summary-title', text: 'Your guided practice summary' }),
      el('p', { class: 'gp-sum-score', text: `Answered: ${answered} of ${GUIDED.length}. Right first time: ${first}. Hints used: ${hints}.` }),
      el('ol', { class: 'gp-sum-list' }, rows),
      el('p', { text: 'Hints and second tries are part of learning: nothing is lost by using them. When you are ready, try the exam practice below.' }),
      el('div', { class: 'gp-sum-actions' }, [
        el('button', { type: 'button', class: 'gp-btn gp-btn-ghost', text: 'Back to question 1', onclick: () => show(0, true) }),
        el('a', { class: 'gp-btn', href: '#exam-heading', text: 'Go to exam practice' })
      ])
    );
    summary.hidden = false;
    summary.focus();
  }

  show(0, false);
  return { show, showSummary, state };
}

function buildQuestion(q, index, st, onSolved) {
  const card = el('article', { class: `gp-q gp-type-${q.type}`, 'data-qid': q.id, 'aria-labelledby': `${q.id}-title` });
  const title = el('h3', { id: `${q.id}-title`, tabindex: '-1' }, [
    el('span', { class: 'gp-qnum', text: `Question ${index + 1}` }), ` ${q.topic}`
  ]);
  const tags = q.misconception ? el('p', { class: 'gp-tag', text: `Common mistake: ${q.misconception}` }) : null;
  const prompt = el('p', { class: 'gp-prompt', id: `${q.id}-prompt`, text: q.prompt });
  const hintBox = el('p', { class: 'gp-hint', hidden: true, id: `${q.id}-hint` });
  const hintBtn = el('button', { type: 'button', class: 'gp-btn gp-btn-ghost', 'aria-expanded': 'false', 'aria-controls': `${q.id}-hint`, text: 'Show a hint' });
  const checkBtn = el('button', { type: 'button', class: 'gp-btn', text: 'Check answer' });
  const fb = el('div', { class: 'gp-feedback', role: 'status', 'aria-live': 'polite' });
  const why = el('details', { class: 'gp-why', hidden: true });

  hintBtn.addEventListener('click', () => {
    const open = hintBox.hidden;
    hintBox.hidden = !open;
    hintBtn.setAttribute('aria-expanded', String(open));
    hintBtn.textContent = open ? 'Hide the hint' : 'Show a hint';
    if (open) st.hint = true;
  });
  hintBox.append(el('strong', { text: 'Hint: ' }), q.hint);

  const kind = { mcq: mcqBody, match: matchBody, order: orderBody, label: labelBody, number: numberBody }[q.type];
  const body = kind(q, card);

  checkBtn.addEventListener('click', () => {
    const r = body.check();
    if (r.incomplete) { feedback(fb, 'info', r.incomplete); return; }
    st.attempts += 1;
    if (r.correct) {
      if (!st.solved) { st.solved = true; st.firstTry = st.attempts === 1; onSolved(); }
      feedback(fb, 'ok', r.lines);
      checkBtn.disabled = true;
      body.lock();
      card.classList.add('is-solved');
    } else {
      feedback(fb, 'no', r.lines.concat(st.hint ? [] : ['Try again, or use the hint.']));
    }
    if (r.why && r.why.length) {
      why.replaceChildren(el('summary', { text: r.whyTitle || 'Why the other answers are wrong' }), el('ul', {}, r.why.map((t) => el('li', {}, t))));
      why.hidden = !r.correct;
    }
  });

  card.append(...[title, tags, prompt].filter(Boolean), body.node, el('div', { class: 'gp-actions' }, [hintBtn, checkBtn]), hintBox, fb, why);
  card.check = body;
  return card;
}

// ---- multiple choice ----
function mcqBody(q) {
  const fs = el('fieldset', { class: 'gp-options' }, el('legend', { class: 'visually-hidden', text: q.prompt }));
  const inputs = q.options.map((o, i) => {
    const id = `${q.id}-o${i}`;
    const input = el('input', { type: 'radio', name: q.id, id, value: String(i) });
    fs.append(el('div', { class: 'gp-option' }, [input, el('label', { for: id, text: o.text })]));
    return input;
  });
  return {
    node: fs,
    check() {
      const pick = inputs.findIndex((x) => x.checked);
      if (pick < 0) return { incomplete: 'Choose an answer first.' };
      const o = q.options[pick];
      inputs.forEach((x, i) => x.parentElement.classList.toggle('is-wrong', i === pick && !o.correct));
      const why = q.options.filter((x) => !x.correct).map((x) => el('span', {}, [el('strong', { text: `${x.text}: ` }), x.why]));
      return { correct: !!o.correct, lines: o.correct ? [o.why] : ['Not quite.', o.why], why };
    },
    lock() {
      inputs.forEach((x, i) => {
        x.disabled = true;
        if (q.options[i].correct) x.parentElement.classList.add('is-right');
      });
    }
  };
}

// ---- matching ----
function matchBody(q) {
  const answers = scrambled(q.rows.map((r) => r.answer));
  const table = el('div', { class: 'gp-match' });
  const selects = q.rows.map((r, i) => {
    const id = `${q.id}-m${i}`;
    const sel = el('select', { id }, [el('option', { value: '', text: 'Choose…' }), ...answers.map((a) => el('option', { value: a, text: a }))]);
    table.append(el('div', { class: 'gp-match-row' }, [el('label', { for: id, text: r.term }), sel]));
    return sel;
  });
  return {
    node: table,
    check() {
      if (selects.some((s) => !s.value)) return { incomplete: 'Choose a match for every row first.' };
      const lines = [];
      let right = 0;
      selects.forEach((s, i) => {
        const ok = s.value === q.rows[i].answer;
        s.parentElement.classList.toggle('is-wrong', !ok);
        s.parentElement.classList.toggle('is-right', ok);
        if (ok) right += 1;
        else {
          const owner = q.rows.find((r) => r.answer === s.value);
          lines.push(`${q.rows[i].term}: “${s.value}” goes with ${owner.term.charAt(0).toLowerCase() + owner.term.slice(1)}, not ${q.rows[i].term.charAt(0).toLowerCase() + q.rows[i].term.slice(1)}.`);
        }
      });
      const correct = right === q.rows.length;
      const why = q.rows.map((r) => el('span', {}, [el('strong', { text: `${r.term}: ` }), r.answer.charAt(0).toLowerCase() + r.answer.slice(1) + '.']));
      return {
        correct,
        lines: correct ? ['All four matches are right.'] : [`${right} of ${q.rows.length} matches are right.`, ...lines],
        why, whyTitle: 'The correct matches'
      };
    },
    lock() { selects.forEach((s) => { s.disabled = true; }); }
  };
}

// ---- ordering ----
function orderBody(q) {
  let order = q.start.map((i) => q.items[i]);
  const list = el('ol', { class: 'gp-order', 'aria-label': 'Blood route, in order' });
  let locked = false;
  function render(focusItem, focusDir) {
    list.replaceChildren(...order.map((item, pos) => {
      const fixed = q.fixedFirst && pos === 0;
      const up = el('button', { type: 'button', class: 'gp-move', 'aria-label': `Move ${item} up`, text: '↑', disabled: locked || fixed || (q.fixedFirst ? pos <= 1 : pos === 0) });
      const down = el('button', { type: 'button', class: 'gp-move', 'aria-label': `Move ${item} down`, text: '↓', disabled: locked || fixed || pos === order.length - 1 });
      up.addEventListener('click', () => move(pos, -1));
      down.addEventListener('click', () => move(pos, 1));
      const li = el('li', { class: `gp-order-item${fixed ? ' is-fixed' : ''}`, 'data-item': item }, [
        el('span', { class: 'gp-order-pos', 'aria-hidden': 'true', text: String(pos + 1) }),
        el('span', { class: 'gp-order-text', text: item }),
        fixed ? el('span', { class: 'gp-order-start', text: 'Start' }) : el('span', { class: 'gp-order-moves' }, [up, down])
      ]);
      return li;
    }));
    if (focusItem) {
      const li = list.querySelector(`[data-item="${focusItem}"]`);
      const btn = li && li.querySelector(focusDir < 0 ? '.gp-move:first-child' : '.gp-move:last-child');
      if (btn && !btn.disabled) btn.focus(); else if (li) (li.querySelector('.gp-move:not([disabled])') || li).focus();
    }
  }
  function move(pos, dir) {
    const to = pos + dir;
    if (to < (q.fixedFirst ? 1 : 0) || to >= order.length) return;
    const item = order[pos];
    [order[pos], order[to]] = [order[to], order[pos]];
    list.querySelectorAll('.is-wrong, .is-right').forEach((n) => n.classList.remove('is-wrong', 'is-right'));
    render(item, dir);
  }
  render();
  return {
    node: list,
    setOrder(o) { order = o.slice(); render(); },
    check() {
      const firstWrong = order.findIndex((item, i) => item !== q.items[i]);
      [...list.children].forEach((li, i) => {
        li.classList.toggle('is-right', order[i] === q.items[i]);
        li.classList.toggle('is-wrong', order[i] !== q.items[i]);
      });
      const why = q.items.slice(1).map((item) => el('span', {}, [el('strong', { text: `${item}: ` }), q.why[item]]));
      if (firstWrong < 0) return { correct: true, lines: ['That is the full route: body → vena cava → right atrium → right ventricle → pulmonary artery → lungs → pulmonary vein → left atrium → left ventricle → aorta → body.'], why, whyTitle: 'Why each step comes next' };
      const right = order.filter((item, i) => item === q.items[i]).length;
      const expected = q.items[firstWrong];
      return {
        correct: false,
        lines: [`${right} of ${order.length} are in the right place.`, `Check place ${firstWrong + 1}: after ${q.items[firstWrong - 1].charAt(0).toLowerCase() + q.items[firstWrong - 1].slice(1)}, blood goes to the ${expected.charAt(0).toLowerCase() + expected.slice(1)}. ${q.why[expected]}`],
        why
      };
    },
    lock() { locked = true; render(); }
  };
}

// ---- label the diagram (drag and drop, or select then place) ----
const LABEL_MARKERS = {
  vc: [207, 52], ra: [225, 150], rv: [224, 248], ao: [392, 46], la: [340, 150], lv: [346, 252]
};
function heartDiagram(q) {
  const s = svg('svg', { viewBox: '0 0 560 360', class: 'gp-diagram-svg', role: 'img', 'aria-labelledby': `${q.id}-alt` });
  s.append(svg('title', { id: `${q.id}-alt` }, document.createTextNode(q.alt)));
  const muscle = svg('path', { class: 'd-muscle', d: 'M185 100 H385 Q407 100 407 124 V238 Q407 300 300 342 Q168 300 165 238 V124 Q165 100 185 100 Z' });
  // vessels (neutral colour, so colour does not give the answers away)
  const vc = svg('path', { class: 'd-vessel', d: 'M190 112 V22 H224 V112 Z' });
  const ao = svg('path', { class: 'd-vessel-line', d: 'M296 116 V58 Q296 24 334 24 H366 Q400 24 400 58 V82' });
  const aoIn = svg('path', { class: 'd-vessel-core', d: 'M296 116 V58 Q296 24 334 24 H366 Q400 24 400 58 V82' });
  const cavities = [
    svg('rect', { class: 'd-cavity', x: 180, y: 114, width: 88, height: 70, rx: 16 }),
    svg('rect', { class: 'd-cavity', x: 290, y: 114, width: 100, height: 70, rx: 16 }),
    svg('path', { class: 'd-cavity', d: 'M180 198 H268 V286 Q236 304 210 290 Q182 276 180 244 Z' }),
    svg('path', { class: 'd-cavity', d: 'M312 212 H382 V258 Q378 296 330 302 Q312 296 312 280 Z' })
  ];
  const valves = [
    svg('path', { class: 'd-valve', d: 'M196 191 L216 199 M252 191 L232 199' }),
    svg('path', { class: 'd-valve', d: 'M318 191 L338 199 M374 191 L354 199' })
  ];
  const markers = q.slots.map((slot, i) => {
    const [x, y] = LABEL_MARKERS[slot.id];
    return svg('g', { class: 'd-marker', 'data-slot': slot.id }, [
      svg('circle', { cx: x, cy: y, r: 15 }),
      (() => { const t = svg('text', { x, y: y + 5.5, 'text-anchor': 'middle' }); t.textContent = String(i + 1); return t; })()
    ]);
  });
  const note1 = svg('text', { class: 'd-note', x: 18, y: 344 }); note1.textContent = 'Viewed from the front';
  const note2 = svg('text', { class: 'd-note', x: 542, y: 344, 'text-anchor': 'end' }); note2.textContent = 'Simplified diagram';
  s.append(vc, ao, aoIn, muscle, ...cavities, ...valves, ...markers, note1, note2);
  return s;
}

function labelBody(q) {
  const placed = Object.fromEntries(q.slots.map((s) => [s.id, null]));
  let selected = null;
  let locked = false;
  const bank = el('div', { class: 'gp-bank', role: 'group', 'aria-label': 'Labels to place' });
  const chips = q.labels.map((text) => {
    const chip = el('button', { type: 'button', class: 'gp-chip', 'data-label': text, 'aria-pressed': 'false', text });
    chip.addEventListener('click', (e) => { if (chip.dataset.dragged) { delete chip.dataset.dragged; return; } select(text); e.stopPropagation(); });
    chip.addEventListener('pointerdown', (e) => startDrag(e, text, chip));
    return chip;
  });
  bank.append(...chips);
  const status = el('p', { class: 'gp-label-status', 'aria-live': 'polite', text: 'Select a label, then select a numbered box.' });
  const slotList = el('ol', { class: 'gp-slots', 'aria-label': 'Label boxes' });
  const slotBtns = q.slots.map((slot, i) => {
    const btn = el('button', { type: 'button', class: 'gp-slot', 'data-slot': slot.id });
    btn.addEventListener('click', () => drop(slot.id));
    slotList.append(el('li', {}, [el('span', { class: 'gp-slot-num', 'aria-hidden': 'true', text: String(i + 1) }), btn]));
    return btn;
  });
  const figure = el('figure', { class: 'gp-diagram' }, [heartDiagram(q), el('figcaption', { class: 'visually-hidden', text: q.alt })]);
  const node = el('div', { class: 'gp-label' }, [figure, el('div', { class: 'gp-label-side' }, [bank, slotList, status])]);

  function render() {
    chips.forEach((c) => {
      const inUse = Object.values(placed).includes(c.dataset.label);
      c.hidden = inUse;
      c.setAttribute('aria-pressed', String(selected === c.dataset.label));
      c.classList.toggle('is-selected', selected === c.dataset.label);
    });
    slotBtns.forEach((b, i) => {
      const v = placed[b.dataset.slot];
      b.textContent = v || 'Empty';
      b.classList.toggle('is-empty', !v);
      b.setAttribute('aria-label', `Box ${i + 1}: ${v || 'empty'}${v && !locked ? '. Select to remove' : ''}`);
      b.disabled = locked;
      b.classList.toggle('is-target', !!selected && !locked);
    });
    node.querySelectorAll('.d-marker').forEach((m) => m.classList.toggle('is-filled', !!placed[m.dataset.slot]));
  }
  function select(text) {
    if (locked) return;
    selected = selected === text ? null : text;
    status.textContent = selected ? `${selected} selected. Now select a numbered box.` : 'Select a label, then select a numbered box.';
    render();
  }
  function drop(slotId, text = selected) {
    if (locked) return;
    const i = q.slots.findIndex((s) => s.id === slotId);
    if (!text) {
      if (placed[slotId]) { status.textContent = `${placed[slotId]} taken off box ${i + 1}.`; placed[slotId] = null; }
      render();
      return;
    }
    for (const k of Object.keys(placed)) if (placed[k] === text) placed[k] = null;
    placed[slotId] = text;
    selected = null;
    status.textContent = `${text} placed in box ${i + 1}.`;
    node.querySelectorAll('.is-wrong,.is-right').forEach((n) => n.classList.remove('is-wrong', 'is-right'));
    render();
    const nextChip = chips.find((c) => !c.hidden);
    if (nextChip) nextChip.focus(); else slotBtns[i].focus();
  }
  // Pointer drag: a moving copy of the chip; release over a box to place it.
  function startDrag(e, text, chip) {
    if (locked || e.button > 0) return;
    const x0 = e.clientX, y0 = e.clientY;
    let ghost = null;
    const moveH = (ev) => {
      if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      if (!ghost) {
        ghost = el('span', { class: 'gp-chip gp-ghost', 'aria-hidden': 'true', text });
        document.body.append(ghost);
        chip.classList.add('is-dragging');
      }
      ghost.style.left = `${ev.clientX}px`;
      ghost.style.top = `${ev.clientY}px`;
      const over = document.elementFromPoint(ev.clientX, ev.clientY);
      slotBtns.forEach((b) => b.classList.toggle('is-over', b === (over && over.closest('.gp-slot'))));
    };
    const upH = (ev) => {
      window.removeEventListener('pointermove', moveH);
      window.removeEventListener('pointerup', upH);
      window.removeEventListener('pointercancel', upH);
      slotBtns.forEach((b) => b.classList.remove('is-over'));
      chip.classList.remove('is-dragging');
      if (!ghost) return;
      ghost.remove();
      chip.dataset.dragged = '1';
      setTimeout(() => { delete chip.dataset.dragged; }, 0);
      const over = document.elementFromPoint(ev.clientX, ev.clientY);
      const slot = over && over.closest('.gp-slot');
      if (slot && node.contains(slot)) drop(slot.dataset.slot, text);
    };
    window.addEventListener('pointermove', moveH);
    window.addEventListener('pointerup', upH);
    window.addEventListener('pointercancel', upH);
  }
  render();
  const mirror = (t) => t.replace(/^(Right|Left)/, (m) => (m === 'Right' ? 'Left' : 'Right'));
  return {
    node,
    place(slotId, text) { drop(slotId, text); },
    check() {
      if (Object.values(placed).some((v) => !v)) return { incomplete: 'Place all six labels first.' };
      const lines = [];
      let right = 0;
      q.slots.forEach((slot, i) => {
        const v = placed[slot.id];
        const ok = v === slot.answer;
        slotBtns[i].classList.toggle('is-wrong', !ok);
        slotBtns[i].classList.toggle('is-right', ok);
        if (ok) right += 1;
        else if (mirror(v) === slot.answer) lines.push(`Box ${i + 1}: ${v} is on the wrong side. The diagram is viewed from the front, so the heart’s right side is on your left.`);
        else lines.push(`Box ${i + 1}: not ${v.charAt(0).toLowerCase() + v.slice(1)}. ${q.about[v]}`);
      });
      const correct = right === q.slots.length;
      const why = q.slots.map((s, i) => el('span', {}, [el('strong', { text: `Box ${i + 1}, ${s.answer}: ` }), q.about[s.answer]]));
      return { correct, lines: correct ? ['All six labels are in the right place.'] : [`${right} of 6 labels are right.`, ...lines], why, whyTitle: 'Where each label goes' };
    },
    lock() { locked = true; selected = null; render(); }
  };
}

// ---- number answer ----
function numberBody(q) {
  const id = `${q.id}-n`;
  const input = el('input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'gp-number', 'aria-describedby': `${q.id}-prompt` });
  const node = el('div', { class: 'gp-number-row' }, [el('label', { for: id, text: 'Your answer' }), input, el('span', { class: 'gp-unit', text: q.unit })]);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') node.closest('.gp-q').querySelector('.gp-actions .gp-btn:not(.gp-btn-ghost)').click(); });
  return {
    node,
    check() {
      const v = parseNum(input.value);
      if (Number.isNaN(v)) return { incomplete: 'Type a number first.' };
      const why = q.wrong.map((w) => el('span', {}, [el('strong', { text: `${w.value}: ` }), w.why]));
      if (nearly(v, q.answer)) return { correct: true, lines: [`Correct: ${q.answer} ${q.unit}.`, q.working], why, whyTitle: 'Common wrong answers' };
      const known = q.wrong.find((w) => Math.abs(w.value - v) < 0.01);
      return { correct: false, lines: ['Not quite.', known ? known.why : 'Check your working: find how many lots of 15 seconds there are in 60 seconds first.'], why };
    },
    lock() { input.readOnly = true; }
  };
}

// ======================================================================
// Exam practice
// ======================================================================
function buildExam(root) {
  const total = EXAM.reduce((n, q) => n + q.parts.reduce((m, p) => m + p.marks, 0), 0);
  const scores = {};
  let current = 0;
  const intro = el('p', { class: 'ex-intro', text: EXAM_INTRO });
  const tally = el('p', { class: 'ex-tally', 'aria-live': 'polite' });
  const nav = el('ol', { class: 'gp-nav ex-nav', 'aria-label': 'Exam questions' });
  const stage = el('div', { class: 'ex-stage' });
  const counter = el('p', { class: 'gp-counter', 'aria-live': 'polite' });
  const prev = el('button', { type: 'button', class: 'gp-btn gp-btn-ghost', text: '← Previous' });
  const next = el('button', { type: 'button', class: 'gp-btn', text: 'Next →' });

  const navButtons = EXAM.map((q, i) => {
    const marks = q.parts.reduce((m, p) => m + p.marks, 0);
    const b = el('button', { type: 'button', class: 'gp-nav-btn ex-nav-btn', 'aria-label': `Question ${i + 1}: ${q.title}, ${marks} marks`, text: `Q${i + 1}` });
    b.addEventListener('click', () => show(i, true));
    nav.append(el('li', {}, b));
    return b;
  });
  const cards = EXAM.map((q, i) => buildExamQuestion(q, i, updateTally));
  stage.append(...cards);
  root.replaceChildren(intro, tally, nav, stage, el('div', { class: 'gp-pager' }, [prev, counter, next]));
  prev.addEventListener('click', () => show(current - 1, true));
  next.addEventListener('click', () => show(current + 1, true));

  function updateTally(partId, mark) {
    scores[partId] = mark;
    const got = Object.values(scores).reduce((a, b) => a + b, 0);
    const markedParts = Object.keys(scores);
    const possible = EXAM.flatMap((q) => q.parts).filter((p) => markedParts.includes(p.id)).reduce((a, p) => a + p.marks, 0);
    tally.textContent = markedParts.length
      ? `Your marks so far: ${got} out of ${possible} (parts marked: ${markedParts.length} of ${EXAM.flatMap((q) => q.parts).length}). Whole paper: ${total} marks.`
      : `Total: ${total} marks. Mark each part to keep a running score.`;
    EXAM.forEach((q, i) => navButtons[i].classList.toggle('is-done', q.parts.every((p) => p.id in scores)));
  }
  function show(i, focus) {
    current = Math.max(0, Math.min(EXAM.length - 1, i));
    cards.forEach((c, j) => { c.hidden = j !== current; });
    navButtons.forEach((b, j) => { if (j === current) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    counter.textContent = `Question ${current + 1} of ${EXAM.length}`;
    prev.disabled = current === 0;
    next.disabled = current === EXAM.length - 1;
    if (focus) cards[current].querySelector('h3').focus();
  }
  tally.textContent = `Total: ${total} marks. Mark each part to keep a running score.`;
  show(0, false);
  return { show, scores, total };
}

function renderTable(t) {
  return el('div', { class: 'ex-table-wrap' }, el('table', { class: 'ex-table' }, [
    el('caption', { text: t.caption }),
    el('thead', {}, el('tr', {}, t.head.map((h) => el('th', { scope: 'col', text: h })))),
    el('tbody', {}, t.rows.map((r) => el('tr', {}, r.map((c, i) => (i === 0 ? el('th', { scope: 'row', text: c }) : el('td', { text: c }))))))
  ]));
}

function buildExamQuestion(q, index, onMark) {
  const marks = q.parts.reduce((m, p) => m + p.marks, 0);
  const card = el('article', { class: 'ex-q', 'data-qid': q.id, 'aria-labelledby': `${q.id}-title` });
  card.append(
    el('h3', { id: `${q.id}-title`, tabindex: '-1' }, [el('span', { class: 'gp-qnum', text: `Question ${index + 1}` }), ` ${q.title} `, el('span', { class: 'ex-qmarks', text: `(${marks} ${marks === 1 ? 'mark' : 'marks'})` })]),
    el('p', { class: 'ex-stem', text: q.stem })
  );
  if (q.table) card.append(renderTable(q.table));
  const single = q.parts.length === 1;
  q.parts.forEach((p, i) => card.append(buildPart(p, single ? null : String.fromCharCode(97 + i), onMark)));
  return card;
}

// The command word is highlighted. If the prompt starts with it, highlight it in place (no repeat).
function commandAndPrompt(p) {
  const cmd = p.command.replace(/\.$/, '');
  if (p.prompt.startsWith(cmd + ' ')) return [el('span', { class: 'ex-cmd', text: cmd }), p.prompt.slice(cmd.length), ' '];
  const at = p.prompt.lastIndexOf(cmd + ' ');
  if (at > 0) return [p.prompt.slice(0, at), el('span', { class: 'ex-cmd', text: cmd }), p.prompt.slice(at + cmd.length), ' '];
  return [p.prompt, ' ', el('span', { class: 'ex-cmd', text: cmd }), ' '];
}

function buildPart(p, letter, onMark) {
  const wrap = el('section', { class: `ex-part ex-type-${p.type}`, 'data-part': p.id, 'aria-labelledby': `${p.id}-q` });
  const head = el('p', { class: 'ex-prompt', id: `${p.id}-q` }, [
    letter ? el('span', { class: 'ex-letter', text: `(${letter}) ` }) : null,
    ...commandAndPrompt(p),
    el('span', { class: 'ex-marks', text: `[${p.marks} ${p.marks === 1 ? 'mark' : 'marks'}]` })
  ]);
  wrap.append(head);

  let answerNode, getAnswer, lockAnswer;
  if (p.type === 'mcq') {
    const fs = el('fieldset', { class: 'gp-options ex-options' }, el('legend', { class: 'visually-hidden', text: p.prompt }));
    const inputs = p.options.map((o, i) => {
      const id = `${p.id}-o${i}`;
      const input = el('input', { type: 'radio', name: p.id, id, value: String(i) });
      fs.append(el('div', { class: 'gp-option' }, [input, el('label', { for: id, text: o })]));
      return input;
    });
    answerNode = fs;
    getAnswer = () => inputs.findIndex((x) => x.checked);
    lockAnswer = () => inputs.forEach((x, i) => { x.disabled = true; if (i === p.answer) x.parentElement.classList.add('is-right'); else if (x.checked) x.parentElement.classList.add('is-wrong'); });
  } else if (p.type === 'number') {
    const id = `${p.id}-n`;
    const wid = `${p.id}-w`;
    const input = el('input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'gp-number' });
    const work = el('textarea', { id: wid, rows: '2', class: 'ex-text' });
    answerNode = el('div', { class: 'ex-number' }, [
      el('label', { for: wid, text: 'Working' }), work,
      el('div', { class: 'gp-number-row' }, [el('label', { for: id, text: 'Answer' }), input, el('span', { class: 'gp-unit', text: p.unit })])
    ]);
    getAnswer = () => input.value;
    lockAnswer = () => { input.readOnly = true; work.readOnly = true; };
  } else {
    const id = `${p.id}-t`;
    const ta = el('textarea', { id, rows: p.type === 'extended' ? '9' : '3', class: 'ex-text' });
    answerNode = el('div', { class: 'ex-answer' }, [el('label', { for: id, text: 'Your answer' }), ta]);
    getAnswer = () => ta.value;
    lockAnswer = () => { ta.readOnly = true; };
  }
  wrap.append(answerNode);

  const reveal = el('button', { type: 'button', class: 'gp-btn ex-reveal', 'aria-expanded': 'false', 'aria-controls': `${p.id}-ms`, text: 'Show mark scheme' });
  const ms = el('div', { class: 'ex-scheme', id: `${p.id}-ms`, hidden: true });
  const result = el('p', { class: 'ex-result', 'aria-live': 'polite' });
  wrap.append(el('div', { class: 'gp-actions' }, reveal), ms);

  reveal.addEventListener('click', () => {
    if (!ms.hidden) return;
    const a = getAnswer();
    const blank = a === -1 || String(a).trim() === '';
    lockAnswer();
    reveal.disabled = true;
    reveal.setAttribute('aria-expanded', 'true');
    reveal.textContent = 'Mark scheme shown';
    ms.hidden = false;
    ms.append(el('h4', { text: 'Mark scheme' }));

    if (p.type === 'extended') {
      ms.append(
        el('p', { text: 'This question is marked by level. Read the levels, compare them with your answer, then choose your mark.' }),
        el('table', { class: 'ex-levels' }, [
          el('thead', {}, el('tr', {}, [el('th', { scope: 'col', text: 'Level' }), el('th', { scope: 'col', text: 'Marks' }), el('th', { scope: 'col', text: 'What the answer does' })])),
          el('tbody', {}, p.levels.map((l) => el('tr', {}, [el('th', { scope: 'row', text: String(l.level) }), el('td', { text: l.marks }), el('td', { text: l.text })])))
        ]),
        el('h5', { text: 'Points you could include' }),
        el('ul', {}, p.indicative.map((t) => el('li', { text: t }))),
        el('details', { class: 'ex-model' }, [el('summary', { text: 'Model answer (level 3)' }), el('p', { text: p.model })])
      );
      const sid = `${p.id}-self`;
      const sel = el('select', { id: sid }, [el('option', { value: '', text: 'Choose…' }), ...Array.from({ length: p.marks + 1 }, (_, i) => el('option', { value: String(i), text: String(i) }))]);
      sel.addEventListener('change', () => {
        if (sel.value === '') return;
        const m = Number(sel.value);
        result.textContent = `Your mark: ${m} out of ${p.marks}.`;
        onMark(p.id, m);
      });
      ms.append(el('div', { class: 'ex-self' }, [el('label', { for: sid, text: `Your mark (0 to ${p.marks})` }), sel]), result);
      return;
    }

    // Auto-marked parts
    let auto = null;
    if (p.type === 'mcq') auto = a === p.answer ? p.marks : 0;
    if (p.type === 'number') {
      const v = parseNum(a);
      auto = !Number.isNaN(v) && nearly(v, p.answer) ? p.marks : null; // wrong answer: method mark is self-marked
    }
    const boxes = p.scheme.map((pt, i) => {
      const id = `${p.id}-p${i}`;
      const cb = el('input', { type: 'checkbox', id, 'data-marks': String(pt.marks) });
      return { cb, row: el('li', { class: 'ex-point' }, [cb, el('label', { for: id, text: `${pt.text} (${pt.marks} ${pt.marks === 1 ? 'mark' : 'marks'})` })]), pt };
    });
    ms.append(el('p', { class: 'ex-scheme-lead', text: auto !== null || p.type === 'mcq' ? 'Marking points:' : 'Tick each marking point your answer makes:' }), el('ul', { class: 'ex-points' }, boxes.map((b) => b.row)));
    if (p.accept && p.accept.length) ms.append(el('p', { class: 'ex-accept' }, [el('strong', { text: 'Also accept: ' }), p.accept.join('; ')]));
    if (p.reject && p.reject.length) ms.append(el('p', { class: 'ex-reject' }, [el('strong', { text: 'Do not accept: ' }), p.reject.join('; ')]));
    ms.append(result);

    const sum = () => Math.min(p.marks, boxes.reduce((n, b) => n + (b.cb.checked ? b.pt.marks : 0), 0));
    if (p.type === 'mcq') {
      boxes.forEach((b) => { b.cb.checked = auto > 0; b.cb.disabled = true; });
      result.textContent = blank ? `No answer chosen: 0 out of ${p.marks}.` : auto ? `Correct: ${auto} out of ${p.marks}.` : `Not correct: 0 out of ${p.marks}. The answer is “${p.options[p.answer]}”.`;
      onMark(p.id, auto);
    } else if (p.type === 'number' && auto !== null) {
      boxes.forEach((b) => { b.cb.checked = true; b.cb.disabled = true; });
      result.textContent = `Correct answer: ${auto} out of ${p.marks}.`;
      onMark(p.id, auto);
    } else {
      if (p.type === 'number') {
        boxes.forEach((b) => { if (!b.pt.method) b.cb.disabled = true; });
        ms.insertBefore(el('p', { class: 'ex-note', text: blank ? 'No answer given.' : `Your answer is not ${p.answer}, so the answer mark is not given. If your working shows the method, tick the method mark.` }), result);
      }
      const update = () => { const m = sum(); result.textContent = `Your mark: ${m} out of ${p.marks}.`; onMark(p.id, m); };
      boxes.forEach((b) => b.cb.addEventListener('change', update));
      update();
    }
  });
  return wrap;
}

// ---------- start ----------
const guidedRoot = document.querySelector('[data-guided]');
const examRoot = document.querySelector('[data-exam]');
const api = {};
if (guidedRoot) api.guided = buildGuided(guidedRoot);
if (examRoot) api.exam = buildExam(examRoot);
window.__heartPractice = api; // for automated checks only
