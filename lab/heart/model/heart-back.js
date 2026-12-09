// "Back to the heart page" bar for the 3D model, shown only when it was opened from the
// heart page's "Open full screen" link (?from=heart) and is not inside a frame. Inside the frame, it marks
// the page heart-framed and passes mouse-wheel scrolling outside the 3D view to the lesson page.
(function () {
  let framed = true;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  // Inside the heart page's frame, the page's own back link is not needed.
  // Embedded only: the five stages written out in full go behind a closed toggle, and the Animation speed hint
  // no longer mentions the readout (there is none in the lesson page).
  const tidyFramed = () => {
    // The 3D view and the controls form one column (left on wide frames, see heart.css).
    const view = document.querySelector('.aim-viewport');
    const controls = document.querySelector('.aim-controls');
    if (view && controls && !view.closest('.heart-stage-col')) {
      const col = document.createElement('div');
      col.className = 'heart-stage-col';
      view.before(col);
      col.append(view, controls);
      keepInView(col);
    }
    const all = document.querySelector('.aim-all-stages');
    if (all && !all.closest('details')) {
      const box = document.createElement('details');
      box.className = 'heart-all-stages';
      const summary = document.createElement('summary');
      summary.textContent = 'Read all stages as text';
      all.before(box);
      box.append(summary, all);
    }
    const reword = () => {
      const speed = document.querySelector('[data-control="speed"]');
      const hint = speed && document.getElementById(speed.getAttribute('aria-describedby'));
      if (!hint) return false;
      hint.textContent = 'Slows the picture down without changing the heart rate setting.';
      return true;
    };
    if (!reword()) {
      const watch = new MutationObserver(() => { if (reword()) watch.disconnect(); });
      watch.observe(document.body, { childList: true, subtree: true });
    }
  };
  // Side by side, the frame is as tall as its longest column and never scrolls itself; the lesson page does.
  // While a long side panel scrolls with the page, the 3D column is moved down with it (like sticky positioning,
  // which cannot work inside a frame that does not scroll), so the heart stays on screen until the panel ends.
  const keepInView = (col) => {
    let parentWin = null;
    try { parentWin = window.parent; void parentWin.document; } catch (e) { return; }
    const frameEl = window.frameElement;
    const main = document.querySelector('.aim-main');
    if (!frameEl || !main) return;
    const wide = window.matchMedia('(min-width: 1214px)');
    let queued = false;
    const place = () => {
      queued = false;
      if (!wide.matches) { col.style.transform = ''; return; }
      const frameTop = frameEl.getBoundingClientRect().top + frameEl.clientTop; // in the lesson page's window
      const colTop = main.getBoundingClientRect().top; // the column's resting top, inside this page
      const room = main.offsetHeight - col.offsetHeight; // how far it can move before the panel ends
      const offset = Math.max(0, Math.min(16 - (frameTop + colTop), room));
      col.style.transform = offset > 0 ? `translateY(${Math.round(offset)}px)` : '';
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(place); } };
    parentWin.addEventListener('scroll', queue, { passive: true });
    parentWin.addEventListener('resize', queue);
    window.addEventListener('resize', queue);
    new ResizeObserver(queue).observe(main);
    queue();
  };
  const markFramed = () => {
    if (!framed) return;
    document.documentElement.classList.add('heart-framed');
    tidyFramed();
  };
  // Inside the frame (sized to fit this page, so it never scrolls), a mouse-wheel turn outside the 3D view
  // scrolls the lesson page. Chrome can otherwise tie the first turn after zooming the heart to the frame,
  // which cannot scroll, and the page does not move. Over the 3D view the wheel still zooms the heart.
  const forwardWheel = () => {
    if (!framed) return;
    let parentWin = null;
    try { parentWin = window.parent; void parentWin.document; } catch (e) { return; } // other site: leave it
    document.addEventListener('wheel', (e) => {
      if (e.defaultPrevented || e.ctrlKey || !e.deltaY) return;
      if (e.target instanceof Element && e.target.closest('.aim-viewport')) return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? parentWin.innerHeight : 1;
      parentWin.scrollBy(0, e.deltaY * unit);
      e.preventDefault();
    }, { passive: false });
  };
  if (framed || new URLSearchParams(location.search).get('from') !== 'heart') {
    if (document.body) markFramed(); else document.addEventListener('DOMContentLoaded', markFramed);
    forwardWheel();
    return;
  }
  const add = () => {
    const bar = document.createElement('div');
    bar.className = 'heart-back-bar';
    const link = document.createElement('a');
    link.href = '../';
    link.innerHTML = '<span aria-hidden="true">←</span> Back to the heart page';
    bar.append(link);
    const skip = document.querySelector('.skip-link');
    if (skip) skip.after(bar); else document.body.prepend(bar);
  };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
