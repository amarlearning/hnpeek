import { useEffect, useRef, useState } from 'react';
import { Icon, CLOSE } from './ui.jsx';

// First visit only: points at the Cards / Compact switch once the stories are in. Shown once (localStorage.hint), and gone
// as soon as the reader does anything else. Never for someone who already picked a layout.
export default function LayoutHint({ ready, onTry }) {
  const [on, setOn] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!ready || localStorage.hint || localStorage.density || +localStorage.visits > 1) return;
    const t = setTimeout(() => { localStorage.hint = 'seen'; setOn(true); }, 1200);
    return () => clearTimeout(t);
  }, [ready]);
  useEffect(() => {
    if (!on) return;
    const away = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) setOn(false); };
    addEventListener('pointerdown', away);
    addEventListener('keydown', away);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', away); };
  }, [on]);
  return on && (
    <div className="hint" role="status" ref={box}>
      Want the top comments too?
      <button type="button" className="hint-go" onClick={onTry}>Try Cards</button>
      <button type="button" className="hint-x" aria-label="Close" onClick={() => setOn(false)}><Icon d={CLOSE} /></button>
    </div>
  );
}
