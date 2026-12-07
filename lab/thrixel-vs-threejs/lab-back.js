// "Back to comparison" button for the two Newton's second law simulations.
// Shown only when the page was opened from the comparison page's "Open full
// screen" link (?from=compare) and is not inside a frame. Links to ../.
// data-mode on this script tag: "bar" (in the page flow, above the site header)
// or "overlay" (fixed over the top left of a full-window app).
(function () {
  const script = document.currentScript;
  const mode = (script && script.dataset.mode) || 'bar';
  let framed = true;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (framed || new URLSearchParams(location.search).get('from') !== 'compare') return;

  const add = () => {
    const link = document.createElement('a');
    link.className = 'lab-back-link';
    link.href = '../';
    link.innerHTML = '<span aria-hidden="true">←</span> Back to comparison';
    let node = link;
    if (mode === 'bar') {
      node = document.createElement('div');
      node.className = 'lab-back-bar';
      node.append(link);
    } else {
      link.classList.add('lab-back-overlay');
    }
    const skip = document.querySelector('.skip-link');
    if (skip) skip.after(node); else document.body.prepend(node);
    document.documentElement.classList.add('lab-has-back');
  };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
