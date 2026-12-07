// 2D overlay for the Newton's second law scene: live readouts (time, speed,
// distance), the a = F ÷ m working with the current values, a run status line
// and captions. Plain HTML so the text stays crisp. Updated every frame from
// the same model values that place the 3D trolley.
// Layout and colours: newtons-second-law.css (classes nsl-*), on top of the
// shell's generic overlay panels (aim-ov-*).

function div(cls, parent, text) {
  const n = document.createElement('div');
  n.className = cls;
  if (text != null) n.textContent = text;
  parent?.append(n);
  return n;
}

function span(cls, parent, text) {
  const n = document.createElement('span');
  n.className = cls;
  if (text != null) n.textContent = text;
  parent?.append(n);
  return n;
}

// Fixed decimals with a true minus sign never needed here (all values ≥ 0).
const f = (v, dp) => (Number.isFinite(v) ? v.toFixed(dp) : '–');

export function createOverlay(container) {
  // Live visuals; the stage text and the working (below) carry the explanation.
  container.setAttribute('aria-hidden', 'true');

  // ---- Readouts: time, speed, distance ----
  const readout = div('aim-ov-panel aim-ov-readout nsl-readout', container);
  const row = (key) => {
    const r = div(`aim-ov-row nsl-row nsl-row-${key}`, readout);
    return { label: div('aim-ov-label', r), value: div('aim-ov-value', r) };
  };
  const rows = { time: row('time'), speed: row('speed'), distance: row('distance') };

  // ---- Working: a = F ÷ m ----
  const working = div('aim-ov-panel nsl-working', container);
  const title = div('nsl-working-title', working);
  const line = div('nsl-working-line', working);
  span('nsl-sym', line, 'a = F ÷ m');
  span('nsl-eq', line, '=');
  const values = span('nsl-values', line);
  span('nsl-eq', line, '=');
  const result = span('nsl-result', line);
  const massNote = div('nsl-working-note', working);
  const status = div('nsl-status', working);

  const caption = div('aim-ov-caption nsl-caption', container);
  caption.hidden = true;

  let ui = {};
  let last = '';

  return {
    setText(text = {}) {
      ui = text;
      title.textContent = ui.workingTitle || '';
      rows.time.label.textContent = ui.time || '';
      rows.speed.label.textContent = ui.speed || '';
      rows.distance.label.textContent = ui.distance || '';
      last = '';
    },
    setCaption(text) {
      caption.textContent = text || '';
      caption.hidden = !text;
    },
    // force (N), mass (kg), extra (number of slotted masses), run: model runState().
    // statusKey: 'ready' | 'running' | 'paused' | 'finished' | 'noForce'.
    update({ force, mass, extra, run, statusKey }) {
      rows.time.value.textContent = `${f(run.tRun, 2)} s`;
      rows.speed.value.textContent = `${f(run.v, 2)} m/s`;
      rows.distance.value.textContent = `${f(run.x, 2)} m`;
      // The working only changes when the inputs or the status change.
      const key = `${force}|${mass}|${statusKey}`;
      if (key === last) return;
      last = key;
      values.textContent = `${f(force, 1)} N ÷ ${f(mass, 1)} kg`;
      result.textContent = `${f(run.a, 2)} m/s²`;
      massNote.textContent = (ui.massNote || '')
        .replace('{extra}', String(extra))
        .replace('{s}', extra === 1 ? '' : 'es');
      status.textContent = ui.status?.[statusKey] || '';
      status.dataset.status = statusKey;
    },
  };
}
