// Holiday snow (15 December to 2 January, App.jsx): it falls behind the stories, settles along the bottom of the window and can be pushed with the cursor.
// The pile is a row of column heights. A push only moves snow to other columns, so none is lost.
// Returns a function that takes it all away again.
export function snow() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const pile = matchMedia('(hover: hover) and (pointer: fine)').matches; // touch screens: falling snow only
  const COL = 4, FULL = 46, TOP = 78, GROW = 45; // px: a column, how deep snowfall gets at its deepest, how high a pushed heap can get; seconds the first dusting takes to become drifts
  const HEAD = 170; // the pile's drawing: heaps plus the spray above them
  const make = (css) => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); c.dataset.snow = ''; c.style.cssText = `position:fixed;left:0;width:100%;pointer-events:none;${css}`; document.body.append(c); return c; };
  const sky = make(`top:0;height:100%;z-index:${pile ? -1 : 2}`), ground = make(`bottom:0;height:${HEAD}px;z-index:2`);
  const a = sky.getContext('2d'), b = ground.getContext('2d');
  let W = 0, H = 0, h = new Float32Array(0), full = h, grain = h, specks = [], flakes = [], spray = [], raf = 0, last = 0, age = 0, mouse = null;

  // How deep snowfall gets in each column: uneven drifts, never a level line. Beside a scrollbar, which nothing can cover, they run out before the edge.
  const [p1, p2, p3] = [0, 0, 0].map(() => Math.random() * 6.3);
  const drift = (x) => (12 + (FULL - 12) * (.5 + .27 * Math.sin(x / 150 + p1) + .15 * Math.sin(x / 61 + p2) + .08 * Math.sin(x / 27 + p3))) * (innerWidth > W ? Math.min(1, (W - x) / 110) : 1);
  const flake = (y) => { const z = Math.random(); return { x: Math.random() * W, y, r: 1.2 + z * 2.2, v: 26 + z * 38, sway: Math.random() * 6.3, w: .5 + Math.random() * .8 }; };
  const size = () => {
    const old = h, d = Math.min(devicePixelRatio, 2);
    W = document.documentElement.clientWidth; H = innerHeight;
    [[sky, a, H], [ground, b, HEAD]].forEach(([c, g, t]) => { c.width = W * d; c.height = t * d; g.setTransform(d, 0, 0, d, 0, 0); });
    const n = Math.ceil(W / COL) + 1; // a new width stretches the pile, it doesn't start over
    full = Float32Array.from({ length: n }, (_, i) => Math.max(0, drift(i * COL)));
    h = Float32Array.from({ length: n }, (_, i) => (old.length ? old[Math.min(old.length - 1, Math.round(i / n * old.length))] : Math.min(3, full[i]))); // it starts as a dusting
    grain = Float32Array.from({ length: n }, () => Math.random() * 2 - 1);
    specks = Array.from({ length: Math.round(W / 7) }, () => ({ x: Math.random() * W, up: 2 + Math.random() * (TOP - 6), r: .5 + Math.random() * .8 }));
    const want = Math.round(pile ? Math.min(130, W * H / 11000) : 22);
    flakes = Array.from({ length: want }, (_, i) => flakes[i] || flake(Math.random() * H));
  };

  // Drops an amount of snow (px of height, one column) around x, higher up the cap moving on to the next column.
  const drop = (x, amount, wide, cap) => {
    const c = Math.round(x / COL);
    for (let k = -wide; k <= wide; k++) {
      const i = Math.max(0, Math.min(h.length - 1, c + k)), top = cap || full[i], room = top ? Math.max(0, top - h[i]) / top : 0;
      h[i] += amount / (2 * wide + 1) * Math.min(1, room * 1.6);
    }
  };
  // The cursor is a ball: whatever it goes through is moved ahead of it, and some is kicked up.
  const R = 24;
  const push = (x, y, dir, speed) => {
    const mid = H - y; let took = 0;
    for (let i = Math.max(0, Math.ceil((x - R) / COL)); i <= Math.min(h.length - 1, (x + R) / COL); i++) {
      const under = Math.max(1.5, mid - Math.sqrt(Math.max(0, R * R - (i * COL - x) ** 2)));
      if (h[i] > under) { took += h[i] - under; h[i] = under; }
    }
    if (took < .5) return;
    const thrown = speed > 700 && spray.length < 45 ? Math.min(took * .12, 9) : 0, n = Math.ceil(thrown / 3);
    for (let k = 0; k < n; k++) spray.push({ x: x + dir * R * (.6 + Math.random()), y: H - mid * .6 - Math.random() * 12, vx: dir * (90 + Math.random() * Math.min(speed, 1600) * .22), vy: -50 - Math.random() * 130, m: thrown / n, r: 1 + Math.random() * 2 });
    const ahead = x + dir * (R + 10);
    let left = took - thrown;
    for (let k = 0; left > .01 && k < 60; k++) { // fills the nearest columns first, up to the highest a heap goes
      const i = Math.max(0, Math.min(h.length - 1, Math.round(ahead / COL) + dir * k)), put = Math.min(left, Math.max(0, TOP - h[i]), took / 9);
      h[i] += put; left -= put;
    }
    if (left > .01) drop(x - dir * R * 2, left, 12, 1e6);
  };
  const move = (e) => {
    if (e.pointerType === 'touch') return;
    const p = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    if (mouse && Math.min(H - p.y, H - mouse.y) < TOP + R) {
      const dx = p.x - mouse.x, dy = p.y - mouse.y, far = Math.hypot(dx, dy), n = Math.min(200, Math.ceil(far / 6)), speed = far / Math.max(4, p.t - mouse.t) * 1000;
      for (let k = 1; k <= n; k++) push(mouse.x + dx * k / n, mouse.y + dy * k / n, dx < 0 ? -1 : 1, speed);
    }
    mouse = p;
  };
  const gone = () => { mouse = null; };

  const settle = () => { // steep sides slide down until they hold
    for (let pass = 0; pass < 5; pass++) for (let i = 0; i < h.length - 1; i++) {
      const d = h[i] - h[i + 1], over = Math.abs(d) - COL * .4;
      if (over > 0) { const m = Math.sign(d) * over * .22; h[i] -= m; h[i + 1] += m; }
    }
  };
  const draw = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    a.clearRect(0, 0, W, H);
    a.fillStyle = a.strokeStyle = dark ? '#E8EEF3' : '#AEBCC8';
    for (const f of flakes) {
      const x = f.x + Math.sin(f.sway) * 9;
      a.globalAlpha = (.35 + f.r / 6) * (pile ? 1 : .6); a.beginPath();
      if (f.r < 2.3) { a.arc(x, f.y, f.r, 0, 6.3); a.fill(); continue; }
      for (let k = 0; k < 3; k++) { const t = f.sway / 3 + k * 1.047, u = Math.cos(t) * f.r * 1.5, v = Math.sin(t) * f.r * 1.5; a.moveTo(x - u, f.y - v); a.lineTo(x + u, f.y + v); } // the near ones have six arms
      a.stroke();
    }
    if (!pile) return;
    b.clearRect(0, 0, W, HEAD);
    const at = (i) => h[Math.max(0, Math.min(h.length - 1, i))], soft = (i) => (at(i - 2) + 2 * at(i - 1) + 3 * at(i) + 2 * at(i + 1) + at(i + 2)) / 9;
    const shape = (height) => { b.beginPath(); b.moveTo(-8, HEAD + 8); for (let i = 0; i < h.length; i++) b.lineTo(i * COL, HEAD - height(i)); b.lineTo(W + 8, HEAD + 8); b.closePath(); };
    shape((i) => soft(i) + grain[i] * Math.min(1, h[i] / 12)); // a crumbly edge
    b.lineJoin = 'round'; b.strokeStyle = dark ? '#fff' : '#8FA3B3'; // a soft shade around it instead of an outline
    for (const [wide, alpha] of dark ? [[5, .07]] : [[9, .07], [5, .1], [2, .22]]) { b.lineWidth = wide; b.globalAlpha = alpha; b.stroke(); }
    b.globalAlpha = 1; b.fillStyle = dark ? '#DDE3E8' : '#fff'; b.fill();
    b.fillStyle = dark ? '#C9D2D9' : '#F1F4F6'; shape((i) => soft(i) * (.52 + .2 * Math.sin(i / 19 + p2))); b.fill(); // a lower drift in front
    b.fillStyle = dark ? '#A9B5BF' : '#C6D1DA';
    for (const p of specks) if (p.up < at(Math.round(p.x / COL)) - 4) b.fillRect(p.x, HEAD - p.up, p.r * 1.6, p.r * 1.6);
    b.lineWidth = 1; b.strokeStyle = '#AEBCC8';
    b.fillStyle = dark ? '#E4EAEF' : '#fff';
    for (const p of spray) { b.beginPath(); b.arc(p.x, p.y - H + HEAD, p.r, 0, 6.3); b.fill(); if (!dark) b.stroke(); }
  };
  const step = (now) => {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; age += dt;
    if (age < GROW) for (let i = 0; i < h.length; i++) if (h[i] < full[i]) h[i] += full[i] * .5 / GROW * dt; // then the flakes alone go on
    flakes.forEach((f, i) => {
      f.y += f.v * dt; f.sway += f.w * dt;
      const x = f.x + Math.sin(f.sway) * 9, floor = pile ? h[Math.max(0, Math.min(h.length - 1, Math.round(x / COL)))] : -6;
      if (f.y > H - floor) { if (pile) drop(x, f.r * 5, 5); flakes[i] = flake(-6); }
    });
    spray = spray.filter((p) => {
      p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 0 || p.x > W) { p.vx *= -1; p.x = Math.max(0, Math.min(W, p.x)); }
      const i = Math.round(p.x / COL);
      if (p.vy < 0 || p.y < H - h[Math.min(h.length - 1, i)]) return true;
      drop(p.x, p.m, 2, 1e6); return false;
    });
    settle(); draw();
    raf = requestAnimationFrame(step); // stops by itself while the tab is hidden
  };
  size();
  [sky, ground].forEach((c) => c.animate({ opacity: [0, 1] }, { duration: 1200, easing: 'ease-out' }));
  const watch = new ResizeObserver(size); watch.observe(sky); // the window, or a scrollbar that comes with the stories
  if (pile) { addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', gone); }
  raf = requestAnimationFrame(step);
  const stop = () => { cancelAnimationFrame(raf); watch.disconnect(); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', gone); sky.remove(); ground.remove(); };
  return stop;
}
