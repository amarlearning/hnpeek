// Holiday snow (15 December to 2 January, App.jsx): it falls behind the stories, settles along the bottom of the window and can be pushed with the cursor.
// The pile is a row of column heights. A push only moves snow to other columns, so none is lost.
// Returns a function that takes it all away again.
export function snow() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const pile = matchMedia('(hover: hover) and (pointer: fine)').matches; // touch screens: falling snow only
  const COL = 4, FULL = 46, TOP = 78; // px: a column, how deep snowfall gets, how high a pushed heap can get
  const HEAD = 170; // the pile's drawing: heaps plus the spray above them
  const make = (css) => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); c.dataset.snow = ''; c.style.cssText = `position:fixed;left:0;width:100%;pointer-events:none;${css}`; document.body.append(c); return c; };
  const sky = make(`top:0;height:100%;z-index:${pile ? -1 : 2}`), ground = make(`bottom:0;height:${HEAD}px;z-index:2`);
  const a = sky.getContext('2d'), b = ground.getContext('2d');
  let W = 0, H = 0, h = new Float32Array(0), flakes = [], spray = [], raf = 0, last = 0, mouse = null;

  const flake = (y) => { const z = Math.random(); return { x: Math.random() * W, y, r: 1.2 + z * 2.2, v: 26 + z * 38, sway: Math.random() * 6.3, w: .5 + Math.random() * .8 }; };
  const size = () => {
    const old = h, d = Math.min(devicePixelRatio, 2);
    W = document.documentElement.clientWidth; H = innerHeight;
    [[sky, a, H], [ground, b, HEAD]].forEach(([c, g, t]) => { c.width = W * d; c.height = t * d; g.setTransform(d, 0, 0, d, 0, 0); });
    const n = Math.ceil(W / COL) + 1; // a new width stretches the pile, it doesn't start over
    h = Float32Array.from({ length: n }, (_, i) => (old.length ? old[Math.min(old.length - 1, Math.round(i / n * old.length))] : 13 + 4 * Math.sin(i / 23) + 3 * Math.sin(i / 9 + 2)));
    const want = Math.round(pile ? Math.min(130, W * H / 11000) : 22);
    flakes = Array.from({ length: want }, (_, i) => flakes[i] || flake(Math.random() * H));
  };

  // Drops an amount of snow (px of height, one column) around x, higher up the cap moving on to the next column.
  const drop = (x, amount, wide, cap = TOP) => {
    const c = Math.round(x / COL);
    for (let k = -wide; k <= wide; k++) {
      const i = Math.max(0, Math.min(h.length - 1, c + k)), room = Math.max(0, cap - h[i]) / cap;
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
    a.fillStyle = dark ? '#E8EEF3' : '#A3BDD3';
    for (const f of flakes) { a.globalAlpha = (.35 + f.r / 6) * (pile ? 1 : .6); a.beginPath(); a.arc(f.x + Math.sin(f.sway) * 9, f.y, f.r, 0, 6.3); a.fill(); }
    if (!pile) return;
    b.clearRect(0, 0, W, HEAD);
    const g = b.createLinearGradient(0, HEAD - 60, 0, HEAD);
    g.addColorStop(0, dark ? '#E4EAEF' : '#FFFFFF'); g.addColorStop(1, dark ? '#A9B8C4' : '#D5E3EE');
    b.beginPath(); b.moveTo(-2, HEAD + 2);
    const s = (i) => HEAD - (h[Math.max(0, i - 2)] + 2 * h[Math.max(0, i - 1)] + 3 * h[i] + 2 * h[Math.min(h.length - 1, i + 1)] + h[Math.min(h.length - 1, i + 2)]) / 9;
    for (let i = 0; i < h.length; i++) b.lineTo(i * COL, s(i));
    b.lineTo(W + 6, HEAD + 2); b.closePath(); b.fillStyle = g; b.fill();
    b.lineWidth = 1.2; b.strokeStyle = dark ? 'rgb(255 255 255 / .8)' : '#AFC5D7'; b.stroke();
    b.fillStyle = dark ? '#E4EAEF' : '#fff';
    for (const p of spray) { b.beginPath(); b.arc(p.x, p.y - H + HEAD, p.r, 0, 6.3); b.fill(); if (!dark) b.stroke(); }
  };
  const step = (now) => {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    flakes.forEach((f, i) => {
      f.y += f.v * dt; f.sway += f.w * dt;
      const x = f.x + Math.sin(f.sway) * 9, floor = pile ? h[Math.max(0, Math.min(h.length - 1, Math.round(x / COL)))] : -6;
      if (f.y > H - floor) { if (pile) drop(x, f.r * 5, 5, FULL); flakes[i] = flake(-6); }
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
  addEventListener('resize', size);
  if (pile) { addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', gone); }
  raf = requestAnimationFrame(step);
  const stop = () => { cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', gone); sky.remove(); ground.remove(); };
  return stop;
}
