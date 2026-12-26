// iPhone and iPad: the picture shown while the installed app starts (white otherwise). Apple wants one of the exact screen
// size, so it's drawn here for this device instead of shipping dozens of files. It's read when HNPeek is added to the Home Screen.
const splash = (w, h, dark) => {
  const c = document.createElement('canvas'), d = devicePixelRatio, g = c.getContext('2d');
  c.width = w * d; c.height = h * d;
  g.fillStyle = dark ? '#11110F' : '#F6F6EF';
  g.fillRect(0, 0, c.width, c.height);
  const s = (96 * d) / 32; // the logo (public/favicon.svg), 96px
  g.translate(c.width / 2 - 16 * s, c.height / 2 - 16 * s);
  g.scale(s, s);
  const dot = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  g.fillStyle = '#FF6600'; g.beginPath(); g.roundRect(0, 0, 32, 32, 8); g.fill();
  dot(10.8, 17, 5.2, '#fff'); dot(21.2, 17, 5.2, '#fff'); dot(13, 17.6, 2.5, '#121211'); dot(23.4, 17.6, 2.5, '#121211');
  return c.toDataURL('image/png');
};
export const addSplash = () => {
  if (navigator.standalone !== false) return; // only iOS browsers have it, and only a page not yet installed says false
  const w = Math.min(screen.width, screen.height), h = Math.max(screen.width, screen.height);
  for (const wide of w > 700 ? [false, true] : [false]) for (const dark of [false, true]) {
    document.head.append(Object.assign(document.createElement('link'), {
      rel: 'apple-touch-startup-image', href: wide ? splash(h, w, dark) : splash(w, h, dark),
      media: `(orientation: ${wide ? 'landscape' : 'portrait'}) and (prefers-color-scheme: ${dark ? 'dark' : 'light'})`,
    }));
  }
};
