// Welcome page: the POSHC letters and circle logo scatter away from the cursor (or a tap)
// and spring back into place, like the floating balloons on the Futures Kids page.
(function () {
  const root = document.getElementById('jumble');
  if (!root) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // keep it still for people who ask for that

  const pieces = [...root.querySelectorAll('.piece')].map((el) => ({ el, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, cx: 0, cy: 0, spin: Math.random() * 2 - 1 }));
  let rect = root.getBoundingClientRect();
  let mouse = null;
  let raf = null;

  function measure() {
    rect = root.getBoundingClientRect();
    // Home centre of each piece (without any movement)
    pieces.forEach((p) => {
      const left = parseFloat(p.el.style.left), top = parseFloat(p.el.style.top);
      const w = parseFloat(p.el.style.width), h = parseFloat(p.el.style.height);
      p.cx = rect.left + ((left + w / 2) / 100) * rect.width;
      p.cy = rect.top + ((top + h / 2) / 100) * rect.height;
    });
  }

  function push(fromX, fromY, power, reachFactor) {
    const reach = rect.width * (reachFactor || 0.5);
    const unit = rect.width / 520;
    pieces.forEach((p) => {
      const cx = p.cx + p.x, cy = p.cy + p.y;
      let dx = cx - fromX, dy = cy - fromY;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > reach) return;
      const f = Math.pow(1 - dist / reach, 1.4) * power * unit;
      p.vx += (dx / dist) * f * 12;
      p.vy += (dy / dist) * f * 12;
      p.vr += ((dx / dist) * 0.6 + p.spin * 0.5) * f * 4.5;   // tumble: each piece has its own spin
    });
  }

  function tick() {
    raf = null;
    const limit = rect.width * 0.55;
    let moving = false;
    if (mouse) push(mouse.x, mouse.y, 1.1);
    pieces.forEach((p) => {
      p.vx += -p.x * 0.05; p.vy += -p.y * 0.05; p.vr += -p.r * 0.06;     // spring back home
      p.vx *= 0.84; p.vy *= 0.84; p.vr *= 0.82;                         // settle
      p.x = Math.max(-limit, Math.min(limit, p.x + p.vx));
      p.y = Math.max(-limit, Math.min(limit, p.y + p.vy));
      p.r += p.vr;
      p.el.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) rotate(' + p.r.toFixed(1) + 'deg)';
      if (Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.vr) > 0.05 || Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.r) > 0.3) moving = true;
    });
    if (moving || mouse) raf = requestAnimationFrame(tick);
    else pieces.forEach((p) => { p.x = p.y = p.r = 0; p.el.style.transform = ''; });
  }
  function start() { if (!raf) raf = requestAnimationFrame(tick); }

  root.addEventListener('pointermove', (e) => { mouse = { x: e.clientX, y: e.clientY }; start(); });
  root.addEventListener('pointerleave', () => { mouse = null; start(); });
  root.addEventListener('pointerdown', (e) => { push(e.clientX, e.clientY, 3, 0.95); start(); });   // a tap or click gives a bigger scatter
  window.addEventListener('resize', measure);
  window.addEventListener('scroll', measure, { passive: true });

  // On load the letters tumble in and settle, so people see that they move
  measure();
  const unit = rect.width / 520;
  pieces.forEach((p) => {
    p.x = (Math.random() - 0.5) * 260 * unit; p.y = (Math.random() - 0.5) * 260 * unit; p.r = (Math.random() - 0.5) * 80;
  });
  start();
})();
