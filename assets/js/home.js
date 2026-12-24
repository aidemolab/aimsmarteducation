// Home page: the Core elements diagram and the three stage diagrams.
// - Touch screens and narrow windows: touching (or focusing) a circle or an element
//   chip opens a card at the bottom with the same words as the hover box. Touching
//   anywhere else, the Close button or Escape closes it.
// - See it / Practise it / Ace it buttons show one stage diagram at a time. Without
//   this script all three diagrams simply show one after another.
// - On a phone, tapping a menu link to a part of this page closes the menu.
// Stores nothing. No network requests.

(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }

  ready(function () {
    // ----- Bottom card -----
    var sheet = document.getElementById('ce-sheet');
    var active = 0;

    function closeSheet() {
      if (!active) return;
      active = 0;
      sheet.hidden = true;
    }

    function openSheet(n) {
      var box = document.getElementById('ce-d' + n);
      if (!sheet || !box || active === n) return;
      active = n;
      var tag = box.querySelector('.ce-tag').cloneNode(true);
      var tagEl = sheet.querySelector('[data-sheet-tag]');
      tagEl.textContent = '';
      while (tag.firstChild) tagEl.appendChild(tag.firstChild);
      sheet.querySelector('[data-sheet-name]').textContent = box.querySelector('.ce-name').textContent;
      sheet.querySelector('[data-sheet-text]').textContent = box.querySelector('.ce-text').textContent;
      sheet.classList.remove('ce-ai', 'ce-des', 'ce-proc');
      ['ce-ai', 'ce-des', 'ce-proc'].forEach(function (c) { if (box.classList.contains(c)) sheet.classList.add(c); });
      sheet.hidden = true; // restart the slide-up
      void sheet.offsetWidth;
      sheet.hidden = false;
    }

    if (sheet) {
      document.querySelectorAll('[data-ce]').forEach(function (el) {
        var n = Number(el.getAttribute('data-ce'));
        el.addEventListener('click', function () { openSheet(n); });
        el.addEventListener('focus', function () { openSheet(n); });
        el.addEventListener('blur', function (ev) {
          var to = ev.relatedTarget;
          if (to && !(to.closest && to.closest('[data-keep]'))) closeSheet();
        });
        el.addEventListener('keydown', function (ev) {
          if (ev.key === 'Escape') { closeSheet(); el.blur(); }
        });
      });
      sheet.querySelector('[data-sheet-close]').addEventListener('click', closeSheet);
      sheet.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeSheet(); });
      document.addEventListener('pointerdown', function (ev) {
        var t = ev.target;
        if (active && !(t && t.closest && t.closest('[data-keep]'))) closeSheet();
      });
    }

    // Phone menu: close it when a link to a part of this page is tapped, so the page is in view.
    var menuButton = document.querySelector('.menu-toggle');
    document.querySelectorAll('.site-menu a[href*="#"]').forEach(function (a) {
      a.addEventListener('click', function () {
        if (menuButton && menuButton.getAttribute('aria-expanded') === 'true') menuButton.click();
      });
    });

    // On a phone the Core diagram is wider than the screen: start with the Core in view.
    document.querySelectorAll('.ce-pan-centre').forEach(function (p) {
      p.scrollLeft = (p.scrollWidth - p.clientWidth) / 2;
    });

    // ----- See it / Practise it / Ace it -----
    var tablist = document.querySelector('[data-stage-tabs]');
    var tabs = tablist ? Array.prototype.slice.call(tablist.querySelectorAll('[data-stage]')) : [];
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('data-stage')); });
    if (!tabs.length || panels.indexOf(null) !== -1) return;

    function select(i, focus) {
      tabs.forEach(function (t, k) {
        t.setAttribute('aria-selected', k === i ? 'true' : 'false');
        t.tabIndex = k === i ? 0 : -1;
        panels[k].hidden = k !== i;
      });
      closeSheet();
      if (focus) tabs[i].focus();
    }

    function indexOfStage(id) {
      for (var k = 0; k < tabs.length; k++) if (tabs[k].getAttribute('data-stage') === id) return k;
      return -1;
    }

    function show(id) {
      var i = indexOfStage(id);
      if (i === -1) return false;
      select(i, false);
      tablist.scrollIntoView({ block: 'start' });
      return true;
    }

    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-labelledby', 'ce-stages-heading');
    tabs.forEach(function (t, i) {
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-controls', panels[i].id);
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', t.id);
      t.addEventListener('click', function () { select(i, false); });
      t.addEventListener('keydown', function (ev) {
        var to = ev.key === 'ArrowRight' ? (i + 1) % tabs.length
          : ev.key === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length
          : ev.key === 'Home' ? 0
          : ev.key === 'End' ? tabs.length - 1 : -1;
        if (to !== -1) { ev.preventDefault(); select(to, true); }
      });
    });
    tablist.hidden = false;
    document.querySelector('.ce-stages').classList.add('ce-has-tabs');

    var first = indexOfStage(location.hash.slice(1));
    select(first === -1 ? 0 : first, false);
    if (first !== -1) tablist.scrollIntoView({ block: 'start' });
    else if (location.hash.length > 1) {
      // Hiding two stage diagrams moves everything below them: go to the linked part again.
      var target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView({ block: 'start' });
    }

    // The stage bar at the bottom of each diagram switches stage too.
    document.querySelectorAll('a.ce-jump').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        var id = a.getAttribute('data-stage');
        var i = indexOfStage(id);
        if (i === -1) return;
        ev.preventDefault();
        select(i, true);
        tablist.scrollIntoView({ block: 'start' });
        if (history.replaceState) history.replaceState(null, '', '#' + id);
      });
    });
    window.addEventListener('hashchange', function () { show(location.hash.slice(1)); });
  });
})();
