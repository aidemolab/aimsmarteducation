// Thrixel vs three.js comparison page.
// A frame marked data-scroll-to opens scrolled to that part of its own page, so the
// 3D view shows first. Only the frame scrolls; this page stays where it is.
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
