// Heart page (lab/heart/): captions follow the Accessibility panel, and the 3D frame
// opens scrolled to the model so the 3D view shows first (as on the comparison page).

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

// A frame marked data-scroll-to opens scrolled to that part of its own page.
document.querySelectorAll('iframe[data-scroll-to]').forEach((frame) => {
  const scroll = () => {
    try {
      const doc = frame.contentDocument;
      const target = doc && doc.querySelector(frame.dataset.scrollTo);
      if (!target) return;
      const win = frame.contentWindow;
      win.scrollTo(0, target.getBoundingClientRect().top + win.scrollY);
    } catch (e) { /* frame not readable: leave it at the top */ }
  };
  frame.addEventListener('load', scroll);
  if (frame.contentDocument && frame.contentDocument.readyState === 'complete') scroll();
});
