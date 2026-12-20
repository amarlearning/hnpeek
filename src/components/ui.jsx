import { useEffect, useRef } from 'react';
import { color, domainOf } from '../hn.js';

// One hand-drawn set: 24px grid, 1.7 stroke, round joins.
export const UP = 'M12 3.5 20 12h-4.5v7.5h-7V12H4z';
export const BUBBLE = 'M12 20.5a8.5 8.5 0 1 0-7.4-4.3L3.5 20.5l4.4-1.1a8.5 8.5 0 0 0 4.1 1.1z';
export const SHARE = 'M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z';
export const SUN = 'M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z';
export const MOON = 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z';
export const LINK = 'M9.5 14.5l5-5M11 6.5l1.2-1.2a4 4 0 0 1 5.6 5.6l-1.3 1.3M13 17.5l-1.2 1.2a4 4 0 0 1-5.6-5.6l1.3-1.3';
export const OUT = 'M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4';
export const ROWS = 'M4 6h16M4 12h16M4 18h16';
export const CARDS = 'M5 4h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16h16M4 20h10';
export const CLOSE = 'M6 6l12 12M18 6L6 18';

export const Icon = ({ d }) => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

export const Avatar = ({ name, small }) => (
  <span className={small ? 'av sm' : 'av'} style={{ background: color(name) }} aria-hidden="true">{(name || '?')[0].toUpperCase()}</span>
);

// Slim link chip: domain and path. og:image will show as media above it once wired up.
export const LinkChip = ({ url }) => {
  const dom = domainOf(url);
  const path = url.replace(/^https?:\/\/[^/]+/, '').replace(/\/$/, '');
  return (
    <a className="chip" href={url} target="_blank" rel="noopener">
      <Icon d={LINK} /><span><b>{dom}</b>{path}</span>
    </a>
  );
};

// Opens a native <dialog> as a modal on mount. Close it with ref.current.close(); onClose fires after.
export const useModal = () => {
  const ref = useRef(null);
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  return ref;
};

export const closeOnBackdrop = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };
