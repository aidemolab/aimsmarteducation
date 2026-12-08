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
      last = '';
      lastWhatIf = '';
    },
    // bpm, step ('atria' | 'ventricles' | 'relax'), irregular, and the What if? states.
    update(s) {
      const pumping = s.step === 'ventricles';
      const key = `${s.bpm}|${s.step}|${s.irregular}`;
      if (key !== last) {
        last = key;
        rows.step.dd.textContent = ui.steps?.[s.step] || '';
        if (s.irregular) {
          rows.rate.dd.textContent = ui.irregular || '';
        } else {
          const beatTime = 60 / s.bpm;
          rows.rate.dd.textContent = (ui.rate || '')
            .replace('{bpm}', String(Math.round(s.bpm)))
            .replace('{bpm}', String(Math.round(s.bpm)))
            .replace('{t}', fmt(beatTime, 2));
        }
        rows.right.dd.textContent = pumping ? ui.rightPumping || '' : ui.rightWaiting || '';
        rows.left.dd.textContent = pumping ? ui.leftPumping || '' : ui.leftWaiting || '';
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
    },
  };
}
