// Browser stand-ins so the app renders in Node: for the tests and for prerender.mjs.
// Minimal browser globals needed when modules evaluate or render on the server.
const storage = () => {
  const m = new Map();
  return new Proxy(
    {
      getItem: (k) => (m.has(k) ? m.get(k) : null),
      setItem: (k, v) => m.set(k, String(v)),
      removeItem: (k) => m.delete(k),
      clear: () => m.clear(),
    },
    {
      get: (t, p) => (p in t ? t[p] : m.get(p)),
      set: (t, p, v) => { m.set(p, String(v)); return true; },
    },
  );
};

const noop = () => {};
globalThis.window ??= globalThis;
globalThis.addEventListener ??= noop;
globalThis.removeEventListener ??= noop;
globalThis.dispatchEvent ??= noop;
globalThis.localStorage ??= storage();
globalThis.sessionStorage ??= storage();
globalThis.location ??= { pathname: '/', search: '', hash: '', assign: noop };
globalThis.history ??= { state: null, pushState: noop, replaceState: noop, back: noop };
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.document ??= { documentElement: { dataset: { theme: 'light' } }, title: 'HNPeek', getElementById: () => null };
