/* Bugorithm-inspired motion for a static demo. Load before the demo's event handlers. */
window.BugorithmMotion = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Set();
  let waveLayer;

  function play(element, frames, options) {
    if (reduced.matches || !element.animate) return;
    const animation = element.animate(frames, options);
    active.add(animation);
    animation.finished.then(() => active.delete(animation), () => active.delete(animation));
    return animation;
  }

  function clear() {
    for (const animation of active) animation.cancel();
    active.clear();
    waveLayer?.remove();
    waveLayer = undefined;
  }

  function enter(control, showDetail, heading) {
    clear();
    const box = control.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    showDetail();
    heading = typeof heading === 'function' ? heading() : heading;
    heading.focus();
    if (reduced.matches || !heading.animate) return;

    const diameter = 2 * Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const layer = document.createElement('div');
    waveLayer = layer;
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:1000';
    document.body.append(layer);
    for (const delay of [0, 145]) {
      const ring = document.createElement('i');
      ring.style.cssText = 'position:absolute;box-sizing:border-box;border-radius:50%;border:3px solid var(--reactor-color,#61d9c5)';
      Object.assign(ring.style, { width: diameter + 'px', height: diameter + 'px',
        left: (x - diameter / 2) + 'px', top: (y - diameter / 2) + 'px' });
      layer.append(ring);
      const pulse = play(ring, [
        { transform: 'scale(.04)', opacity: 0 },
        { opacity: delay ? .45 : .85, offset: .16 },
        { transform: 'scale(1.05)', opacity: 0 }
      ], { duration: 1350, delay, easing: 'cubic-bezier(.24,.45,.52,.98)', fill: 'both' });
      if (delay && pulse) pulse.finished.then(() => layer.remove(), () => layer.remove());
    }
    play(heading, [{ opacity: .7, transform: 'translateY(9px)' }, { opacity: 1, transform: 'none' }],
      { duration: 320, easing: 'ease-out' });
  }

  function accent(result) {
    play(result, [{ transform: 'scale(.94)' }, { transform: 'scale(1)' }],
      { duration: 220, easing: 'ease-out' });
  }

  function track(panels, draw) {
    const items = Array.from(panels);
    if (items.length < 2) return () => {};
    let frame = 0;
    function render() {
      frame = 0;
      if (reduced.matches || !items[0].getClientRects().length) { draw(0); return; }
      const centers = items.map(item => {
        const rect = item.getBoundingClientRect();
        return rect.top + rect.height / 2;
      });
      const middle = innerHeight / 2;
      const index = centers.findIndex(center => center >= middle);
      if (index <= 0) { draw(index === 0 ? 0 : 1); return; }
      const fraction = (middle - centers[index - 1]) / (centers[index] - centers[index - 1] || 1);
      draw((index - 1 + fraction) / (items.length - 1));
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(render); }
    const observer = new ResizeObserver(schedule);
    items.forEach(item => observer.observe(item));
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    reduced.addEventListener('change', schedule);
    schedule();
    return () => {
      observer.disconnect();
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      reduced.removeEventListener('change', schedule);
      cancelAnimationFrame(frame);
    };
  }
  reduced.addEventListener('change', () => { if (reduced.matches) clear(); });
  return { enter, accent, clear, track };
})();
