// Heart page (lab/heart/): captions follow the Accessibility panel, and the 3D frame
// is sized to fit the model page, so the 3D section has no scrollbars of its own.

// Captions on or off with the site setting (class a11y-captions-off on <html>).
function syncCaptions() {
  const on = !document.documentElement.classList.contains('a11y-captions-off');
  document.querySelectorAll('video').forEach((v) => {
    for (const track of v.textTracks) if (track.kind === 'captions') track.mode = on ? 'showing' : 'hidden';
  });
}
document.addEventListener('aim-a11y-change', syncCaptions);
document.querySelectorAll('video').forEach((v) => v.addEventListener('loadedmetadata', syncCaptions));
syncCaptions();

// A frame marked data-fit-content is sized to the full height of the page inside it (same site), so the
// only scrollbar is the lesson page's own. It is measured again whenever the page inside changes size
// (a new stage, the trace panel, the window width). If the frame cannot be read, it keeps its CSS height.
document.querySelectorAll('iframe[data-fit-content]').forEach((frame) => {
  let observer = null;
  // On wide screens the section reaches past the video to the right edge of the window (16 px margin), so the
  // 3D page can put its side panel beside the 960 px 3D view. Below that it stays the video's width.
  const sim = frame.closest('.heart-sim');
  const SIDE_BY_SIDE = 1216; // frame width (border included) at which the 3D page goes side by side
  const widen = () => {
    if (!sim) return;
    sim.style.width = '';
    sim.style.maxWidth = '';
    const room = Math.floor(document.documentElement.clientWidth - sim.getBoundingClientRect().left - 16);
    if (room >= SIDE_BY_SIDE) { sim.style.maxWidth = 'none'; sim.style.width = `${room}px`; }
  };
  widen();
  window.addEventListener('resize', widen);
  const fit = () => {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;
      const body = doc.body;
      const height = Math.ceil(Math.max(
        doc.documentElement.getBoundingClientRect().height,
        body.getBoundingClientRect().bottom + parseFloat(frame.contentWindow.getComputedStyle(body).marginBottom || 0)
      ));
      const border = frame.offsetHeight - frame.clientHeight; // the frame's own top and bottom border
      const target = height + border;
      if (height > 0 && Math.abs(frame.getBoundingClientRect().height - target) > 0.5) frame.style.height = `${target}px`;
      doc.documentElement.classList.add('heart-fit');
    } catch (e) { /* frame not readable: leave its CSS height */ }
  };
  const watch = () => {
    try {
      const win = frame.contentWindow;
      const doc = frame.contentDocument;
      if (observer) observer.disconnect();
      observer = new win.ResizeObserver(fit);
      observer.observe(doc.documentElement);
      observer.observe(doc.body);
      fit();
    } catch (e) { /* frame not readable */ }
  };
  frame.addEventListener('load', watch);
  if (frame.contentDocument && frame.contentDocument.readyState === 'complete') watch();
  window.addEventListener('resize', fit);
});
