import { useEffect, useRef } from 'react';
import { color, domainOf } from '../hn.js';

export const UP = 'M12 5l7 9h-4.5v5h-5v-5H5z';
export const BUBBLE = 'M20 12a7.5 7.5 0 0 1-10.9 6.7L4.5 20l1.3-4.3A7.5 7.5 0 1 1 20 12z';
export const OUT = 'M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4';
export const CLOSE = 'M6 6l12 12M18 6L6 18';

export const Icon = ({ d }) => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

export const Avatar = ({ name, small }) => (
  <span className={small ? 'av sm' : 'av'} style={{ background: color(name) }} aria-hidden="true">{(name || '?')[0].toUpperCase()}</span>
);

// Link card. Until og:image is wired up, the tile is the domain's initial on its hashed color.
export const LinkPreview = ({ url }) => {
  const dom = domainOf(url);
  const path = url.replace(/^https?:\/\/[^/]+/, '') || '/';
  return (
    <a className="preview" href={url} target="_blank" rel="noopener">
      <span className="tile" style={{ '--c': color(dom) }} aria-hidden="true">{dom[0]?.toUpperCase()}</span>
      <span><b>{dom}</b><span>{path}</span></span>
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
