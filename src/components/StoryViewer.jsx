import { useState } from 'react';
import { DISSECTED } from '../dissected.js';
import { Avatar, Icon, CLOSE, useModal, closeOnBackdrop } from './ui.jsx';

// Tap-through Dissected carousel. Runs past the last slide into the next thread.
export default function StoryViewer({ start, onClose }) {
  const ref = useModal();
  const [pos, setPos] = useState({ d: start, i: 0 });
  const d = DISSECTED[pos.d];
  const [k, title, body, by] = d.slides[pos.i];

  const step = (n) => {
    const i = pos.i + n;
    if (i < d.slides.length) setPos({ d: pos.d, i: Math.max(0, i) });
    else if (pos.d + 1 < DISSECTED.length) setPos({ d: pos.d + 1, i: 0 });
    else ref.current.close();
  };
  const onKeyDown = (e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); };

  return (
    <dialog ref={ref} aria-label="Dissected story" onClose={onClose} onClick={closeOnBackdrop} onKeyDown={onKeyDown}>
      <div className="sv">
        <div className="bars" aria-hidden="true">{d.slides.map((_, j) => <i key={j} className={j <= pos.i ? 'on' : ''} />)}</div>
        <div className="svh">
          <Avatar name="D" bg="var(--accent)" /><b>Dissected</b><span style={{ color: '#B5B5AC' }}>{pos.i + 1}/{d.slides.length}</span>
          <button type="button" className="x" aria-label="Close" onClick={() => ref.current.close()}><Icon d={CLOSE} /></button>
        </div>
        <p className="svtitle">{d.title}</p>
        <div className="slide" aria-live="polite">
          <span className="k">{k}</span><h3>{title}</h3><p>{body}</p>{by && <span className="by">— {by}</span>}
        </div>
        <button type="button" className="tap l" aria-label="Previous slide" onClick={() => step(-1)} />
        <button type="button" className="tap r" aria-label="Next slide" onClick={() => step(1)} />
        <div className="svf"><span>AI summary of the thread</span><a href={`https://news.ycombinator.com/item?id=${d.id}`} target="_blank" rel="noopener">Read the real thread</a></div>
      </div>
    </dialog>
  );
}
