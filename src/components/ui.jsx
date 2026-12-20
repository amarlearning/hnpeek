import { useEffect, useRef } from 'react';
import { color, domainOf, kindOf, cleanTitle, plain } from '../hn.js';

export const UP = 'M12 4l8 10h-5v6H9v-6H4z';
export const BUBBLE = 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z';
export const OUT = 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5';
export const CLOSE = 'M6 6l12 12M18 6L6 18';

export const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

export const Avatar = ({ name, bg }) => (
  <span className="av" style={{ background: bg || color(name) }} aria-hidden="true">{(name || '?')[0].toUpperCase()}</span>
);

// The title card: the default post image until og:image is wired up.
export const Media = ({ s, onOpen }) => {
  const dom = domainOf(s.url) || 'news.ycombinator.com';
  const k = kindOf(s);
  const Tag = onOpen ? 'button' : 'div';
  const props = onOpen ? { type: 'button', onClick: onOpen, 'aria-label': `Open comments: ${s.title}` } : {};
  return (
    <Tag className="media" style={{ '--c': color(dom) }} {...props}>
      <span>
        {k && <span className="kind">{k}</span>}
        <b>{cleanTitle(s.title)}</b>
        {!s.url && s.text && <p>{plain(s.text)}</p>}
      </span>
      <small><span>{dom}</span><span>{s.score ?? 0} points</span></small>
    </Tag>
  );
};

// Opens a native <dialog> as a modal on mount. Close it with ref.current.close(); onClose fires after.
export const useModal = () => {
  const ref = useRef(null);
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  return ref;
};

export const closeOnBackdrop = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };
