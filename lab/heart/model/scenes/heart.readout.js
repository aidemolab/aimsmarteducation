// Live readout for the heart explainer, below the controls (outside the 3D view, so it
// never covers the model or its labels): the step of the beat, the heart rate with the
// time for one beat (60 ÷ bpm), which side pumps where, and what each "What if?"
// switch does. Text comes from heart.stages.json ("ui").

function el(tag, cls, parent, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  parent?.append(n);
  return n;
}

export function createReadout(host) {
  if (!host) return null;
  host.replaceChildren();
  el('h2', 'heart-readout-title', host, '');
  const grid = el('dl', 'heart-readout-grid', host);
  const row = (key) => {
    const wrap = el('div', `heart-readout-row heart-readout-${key}`, grid);
    return { dt: el('dt', '', wrap), dd: el('dd', '', wrap), wrap };
  };
  const rows = { step: row('step'), rate: row('rate'), right: row('right'), left: row('left') };
  // Screen readers hear only the "What if?" explanation when it changes, not every frame.
  const whatIf = el('div', 'heart-readout-whatif', host);
  whatIf.setAttribute('role', 'status');
  whatIf.setAttribute('aria-live', 'polite');
  whatIf.hidden = true;
  const sides = el('p', 'heart-readout-note', host, '');

  let ui = {};
  let last = '';
  let lastWhatIf = '';

  // Rows whose text changes with every beat hold all their texts in the same grid cell, with only the
  // current one visible. The row is then always as tall as its longest text, so the panel (and the lesson
  // page around the embedded model) does not jump up and down with each beat. Hidden texts are skipped by
  // screen readers.
  const stacks = {};
  const setVariants = (key, dd, variants) => {
    const stack = el('span', 'heart-readout-stack');
    stacks[key] = Object.fromEntries(variants.map(([id, text, cls]) => {
      const span = el('span', cls || '', stack, text);
      span.setAttribute('aria-hidden', 'true');
      return [id, span];
    }));
    dd.replaceChildren(stack);
  };
  const show = (key, id) => {
    for (const [k, span] of Object.entries(stacks[key] || {})) span.setAttribute('aria-hidden', String(k !== id));
  };

  const fmt = (v, dp) => v.toFixed(dp);

  return {
    setText(text = {}) {
      ui = text;
      host.querySelector('.heart-readout-title').textContent = ui.readoutTitle || '';
      rows.step.dt.textContent = ui.stepLabel || '';
      rows.rate.dt.textContent = ui.rateLabel || '';
      rows.right.dt.textContent = ui.rightLabel || '';
      rows.left.dt.textContent = ui.leftLabel || '';
      sides.textContent = ui.sidesNote || '';
      setVariants('step', rows.step.dd, Object.entries(ui.steps || {}).map(([k, t]) => [k, t]));
      setVariants('right', rows.right.dd, [['wait', ui.rightWaiting || '', 'is-wait'], ['pump', ui.rightPumping || '', 'is-pump']]);
      setVariants('left', rows.left.dd, [['wait', ui.leftWaiting || '', 'is-wait'], ['pump', ui.leftPumping || '', 'is-pump']]);
      last = '';
      lastWhatIf = '';
      // A new stage starts with no "What if?" explanation (before, the last one could stay on screen).
      whatIf.textContent = '';
      whatIf.hidden = true;
    },
    // bpm, step ('atria' | 'ventricles' | 'relax'), irregular, and the What if? states.
    update(s) {
      const pumping = s.step === 'ventricles';
      const key = `${s.bpm}|${s.step}|${s.irregular}`;
      if (key !== last) {
        last = key;
        show('step', s.step);
        if (s.irregular) {
          rows.rate.dd.textContent = ui.irregular || '';
        } else {
          const beatTime = 60 / s.bpm;
          rows.rate.dd.textContent = (ui.rate || '')
            .replace('{bpm}', String(Math.round(s.bpm)))
            .replace('{bpm}', String(Math.round(s.bpm)))
            .replace('{t}', fmt(beatTime, 2));
        }
        show('right', pumping ? 'pump' : 'wait');
        show('left', pumping ? 'pump' : 'wait');
        rows.right.wrap.classList.toggle('is-pumping', pumping);
        rows.left.wrap.classList.toggle('is-pumping', pumping);
        host.dataset.step = s.step;
      }
      // What if? explanation: the switch switched on last, or the first one that is on.
      let text = '';
      if (s.lab.whatIf) {
        const w = ui.whatIf || {};
        const order = [s.focus, 'artificialPacemaker', 'stent', 'leakyValve', 'blockedArtery', 'pacemakerFault'];
        const on = {
          leakyValve: s.leaky, blockedArtery: s.blocked && !s.stent, stent: s.stent,
          pacemakerFault: s.fault && !s.artificial, artificialPacemaker: s.artificial,
        };
        let pick = order.find((k) => k && on[k]);
        if (s.focus === 'blockedArtery' && s.stent) pick = 'stent';
        if (s.focus === 'pacemakerFault' && s.artificial) pick = 'artificialPacemaker';
        text = pick ? w[pick] || '' : w.none || '';
      }
      if (text !== lastWhatIf) {
        lastWhatIf = text;
        whatIf.textContent = text;
        whatIf.hidden = !text;
      }
      // Embedded in the lesson page there is no readout panel: the explanation sits at the end of the current
      // stage's text (stage 4), styled like the stage notes. It goes back to the panel when it has no text.
      if (document.documentElement.classList.contains('heart-framed')) {
        const stageText = document.querySelector('.aim-stage');
        if (text && stageText && whatIf.parentElement !== stageText) stageText.append(whatIf);
        else if (!text && whatIf.parentElement !== host) host.insertBefore(whatIf, sides);
      }
    },
  };
}
