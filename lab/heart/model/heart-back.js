// "Back to the heart page" bar for the 3D model, shown only when it was opened from the
// heart page's "Open full screen" link (?from=heart) and is not inside a frame.
(function () {
  let framed = true;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  // Inside the heart page's frame, the page's own back link is not needed.
  const markFramed = () => { if (framed) document.documentElement.classList.add('heart-framed'); };
  if (framed || new URLSearchParams(location.search).get('from') !== 'heart') {
    if (document.body) markFramed(); else document.addEventListener('DOMContentLoaded', markFramed);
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
