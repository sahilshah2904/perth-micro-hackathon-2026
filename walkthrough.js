/*
 * Micro-hackathon walkthrough controls. No dependencies. Paste inline or load as a file.
 *
 * Multi-page site, pages at walkthrough/page1/index.html, walkthrough/page2/index.html and so on:
 *   load this file with a plain script tag at the end of the body of each page, with
 *   data-pages set to the total and data-demo set to the demo's path. Use relative paths
 *   (src="../../walkthrough.js" data-demo="../../") so it also works under a sub-folder.
 *
 * Single-file page (an artifact, or a host with no sub-paths):
 *   mark each slide as a section with the data-walkthrough-page attribute, and paste
 *   this file into a script tag at the end of the body.
 *
 * Next: Right arrow, Space, Page Down, or the Next button.
 * Back: Left arrow, Shift+Space, Page Up, or the Back button.
 * Home and End jump to the first and last page.
 * Keys are ignored while typing, and inside any element with data-walkthrough-keep-keys.
 */
(function () {
  var script = document.currentScript;
  if (!document.body) {
    document.addEventListener('DOMContentLoaded', function () { start(script); });
  } else {
    start(script);
  }

  function start(script) {
  var sections = [].slice.call(document.querySelectorAll('[data-walkthrough-page]'));
  var inPage = sections.length > 0;
  var match = location.pathname.match(/^(.*\/walkthrough\/page)(\d+)(\.html|\/)?$/);
  if (!inPage && !match) return; // not a walkthrough page, so leave the demo alone

  var current = 1;
  var total = sections.length;
  var demo = script && script.dataset.demo;
  if (inPage) {
    current = pageFromHash();
  } else {
    current = Number(match[2]);
    total = Math.max(Number(script && script.dataset.pages) || 0, current);
  }

  function pageFromHash() {
    var m = location.hash.match(/^#page(\d+)$/);
    return m ? Math.min(Math.max(Number(m[1]), 1), total) : 1;
  }

  function go(page) {
    page = Math.min(Math.max(page, 1), total);
    if (page === current) return;
    if (!inPage) {
      location.href = match[1] + page + (match[3] || '');
      return;
    }
    current = page;
    render();
    try {
      history.replaceState(null, '', '#page' + page);
    } catch (e) {
      // Sandboxed frames can refuse this. The slides still work without it.
    }
  }

  var bar = document.createElement('nav');
  bar.setAttribute('aria-label', 'Walkthrough');
  bar.style.cssText =
    'position:fixed;right:16px;bottom:16px;z-index:2147483647;display:flex;gap:8px;align-items:center;' +
    'padding:8px;border-radius:10px;background:#111;color:#fff;font:16px/1 system-ui,sans-serif;' +
    'box-shadow:0 2px 12px rgba(0,0,0,.4)';

  function button(label, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText =
      'padding:10px 16px;border:0;border-radius:6px;background:#fff;color:#111;font:inherit;cursor:pointer';
    b.addEventListener('click', onClick);
    bar.appendChild(b);
    return b;
  }

  var back = button('Back', function () { go(current - 1); });
  var count = document.createElement('span');
  count.setAttribute('data-walkthrough-count', '');
  count.style.cssText = 'min-width:3.5em;text-align:center;font-variant-numeric:tabular-nums';
  bar.appendChild(count);
  var next = button('Next', function () { go(current + 1); });
  if (demo) button('Demo', function () { location.href = demo; });
  document.body.appendChild(bar);

  function render() {
    sections.forEach(function (section, i) {
      // Not the hidden attribute: slides styled display:flex would ignore it.
      if (i + 1 === current) section.style.removeProperty('display');
      else section.style.setProperty('display', 'none', 'important');
    });
    count.textContent = current + ' / ' + total;
    back.disabled = current === 1;
    next.disabled = current === total;
    next.textContent = current === total ? 'End' : 'Next';
    back.style.opacity = back.disabled ? 0.4 : 1;
    next.style.opacity = next.disabled ? 0.4 : 1;
    window.scrollTo(0, 0);
  }

  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target;
    // Typing in the demo must not change the page.
    if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    // A demo that uses these keys itself can opt out with data-walkthrough-keep-keys.
    if (t.closest && t.closest('[data-walkthrough-keep-keys]')) return;
    // Space on a focused button or link already clicks it.
    if (e.key === ' ' && /^(BUTTON|A)$/.test(t.tagName)) return;

    var move = {
      ArrowRight: current + 1, PageDown: current + 1,
      ArrowLeft: current - 1, PageUp: current - 1,
      Home: 1, End: total
    }[e.key];
    if (e.key === ' ') move = e.shiftKey ? current - 1 : current + 1;
    if (move === undefined) return;

    e.preventDefault();
    go(move);
  });

  if (inPage) window.addEventListener('hashchange', function () { go(pageFromHash()); });
  render();
  try {
    window.focus(); // lets the arrow keys work inside an embedded frame
  } catch (e) {}
  }
})();
