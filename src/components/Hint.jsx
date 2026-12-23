import { useEffect, useRef, useState } from 'react';
import { Icon, CLOSE } from './ui.jsx';

// A one-time pointer at a switch, 1.2 s after `ready`: shown once (localStorage[seen]), and gone as soon as the reader
// does anything else. Used for Cards / Compact on the feed and Play / Read on Predictions.
export default function Hint({ ready, seen, go, onGo, children }) {
  const [on, setOn] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!ready || localStorage[seen]) return;
    const t = setTimeout(() => { localStorage[seen] = 'seen'; setOn(true); }, 1200);
    return () => clearTimeout(t);
  }, [ready]);
  useEffect(() => {
    if (!on) return;
    const away = (e) => { if (e.type === 'keydown' ? /^(Escape|Arrow)/.test(e.key) : !box.current?.contains(e.target)) setOn(false); };
    addEventListener('pointerdown', away);
    addEventListener('keydown', away);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', away); };
  }, [on]);
  return on && (
    <div className="hint" role="status" ref={box}>
      {children}
      <button type="button" className="hint-go" onClick={onGo}>{go}</button>
      <button type="button" className="hint-x" aria-label="Close" onClick={() => setOn(false)}><Icon d={CLOSE} /></button>
    </div>
  );
}
