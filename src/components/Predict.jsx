import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { httpUrl } from '../hn.js';
import { Vote, XMark, RowName } from './ui.jsx';
import Hint from './Hint.jsx';
import ARCHIVES from '../archives.json';
import { track } from '../track.js';

// HN Rewind's Predictions tab: Play is a guessing game, one old prediction at a time; Read is the plain list (children).
// Computers get two halves with the eyes watching (Split), phones a deck to swipe (Deck).
// Every game is dealt in a new order (localStorage.order), except the one marked `last`. localStorage.guesses has a 0 or 1 per card dealt.
const P = ARCHIVES.predictions;
export const shuffle = (list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out.sort((a, b) => !!a.last - !!b.last);
};
const deal = () => {
  const list = shuffle(P);
  localStorage.removeItem('guesses');
  localStorage.order = list.map((p) => p.id).join();
  return list;
};
// The game left off, or a new one if there is none or predictions have been added since.
const resume = () => {
  const list = (localStorage.order || '').split(',').map((id) => P.find((p) => p.id === Number(id))).filter(Boolean);
  return new Set(list).size === P.length && list.length === P.length ? list : deal();
};
const WORDS = { 'came true': 'came true', partly: 'half true', "didn't happen": 'didn’t happen' };
const WORTH = { 'came true': 1, partly: .5, "didn't happen": 0 };
const HN = P.reduce((n, p) => n + WORTH[p.verdict], 0); // how the people who made them did
const HN_SCORE = `${Math.floor(HN) || ''}${HN % 1 ? '½' : ''}`;
export const isRight = (p, guess) => p.verdict === 'partly' || (p.verdict === 'came true') === (guess === '1'); // half true counts either way
const scoreOf = (list, said) => [...said].filter((g, i) => isRight(list[i], g)).length;
const stored = () => (/^[01]*$/.test(localStorage.guesses || '') ? localStorage.guesses || '' : '').slice(0, P.length);

const SMALL = matchMedia('(max-width: 700px)');
const STILL = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((r) => { setTimeout(r, STILL.matches ? 0 : ms); });
// Calls step with 0 to 1, eased, over ms.
const run = (ms, step) => new Promise((done) => {
  if (STILL.matches) { step(1); return done(); }
  const t0 = performance.now();
  const f = (t) => {
    const k = Math.min(1, Math.max(0, (t - t0) / ms));
    step(k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
    if (k < 1) requestAnimationFrame(f); else done();
  };
  requestAnimationFrame(f);
});
const leave = (el) => { el?.classList.add('g-leave'); return wait(130); };

const size = (p) => (p.quote.length > 170 ? 's' : p.quote.length > 85 ? 'm' : '');
const says = (p, ok) => (p.verdict === 'partly' ? 'Half right. +1 karma' : ok ? '+1 karma' : 'No karma for that one');
const beat = (score) => (score > HN ? `You beat the people who said it. They got ${HN_SCORE}.` : `The people who said it got ${HN_SCORE}.`);
// The link names the score, so its preview on X is the picture for that score (public/og/predictions, worker/index.js).
const shareUrl = (list, said) => {
  const score = scoreOf(list, said);
  const text = `I got ${score}/${P.length} on HNPeek Predictions, guessing which old Hacker News calls came true. The people who made them got ${HN_SCORE}.\n\n${[...said].map((g, i) => (isRight(list[i], g) ? '🟧' : '⬛') + (i % 10 === 9 ? '\n' : '')).join('').trim()}\n\nYour turn:`;
  return `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(`https://hnpeek.com/rewind/predictions?score=${score}`)}`;
};

const Pair = ({ sink }) => (
  <div className="g-eyes" style={{ '--sink': sink }} aria-hidden="true">
    <svg viewBox="0 0 216 108">
      {[54, 162].map((x) => <circle key={x} cx={x} cy="54" r="52" fill="#fff" />)}
      {[54, 162].map((x) => <g key={x} className="g-pupil"><circle cx={x} cy="54" r="25" fill="#121211" /><circle cx={x + 8} cy="45" r="7" fill="#fff" /></g>)}
    </svg>
  </div>
);
const Karma = ({ n }) => <span className="g-karma"><Vote up /><b>{n}</b> karma</span>;
const Quote = ({ p, plain }) => <blockquote className={`g-quote ${plain ? '' : size(p)}`}><span>“{p.quote}”</span></blockquote>;
const By = ({ p, open }) => <p className="g-by">{p.by} on <button type="button" onClick={() => open(p.story, p.id)}>{p.thread}</button>{p.hint && `. ${p.hint}.`}</p>;
const Outcome = ({ p }) => <p id="g-outcome">{p.outcome} {p.sources.map((s) => <a key={s.url} href={httpUrl(s.url)} target="_blank" rel="noopener">{s.label}</a>)}</p>;
const Next = ({ last, onClick }) => <button type="button" className="g-next" aria-describedby="g-outcome" onClick={onClick}>{last ? 'See my score' : 'Next one'}</button>;
const Again = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4 3.8v4.4h4.4" /></svg>;
const Say = ({ g, on, onSay }) => (
  <button type="button" data-said={g} className={on === g ? 'on' : ''} onClick={() => onSay(g)}><Vote up={g === '1'} />Got it {g === '1' ? 'right' : 'wrong'}</button>
);
// The two answers, and Start over below them once there's something to undo.
const Guess = ({ first, onAgain, ...say }) => (
  <>
    <Say g="0" {...say} />
    <Say g="1" {...say} />
    {!first && <button type="button" className="g-restart" aria-label="Start over: rewrite history, again" title="Start over" onClick={onAgain}><Again />Rewrite history, again</button>}
  </>
);
const Enders = ({ list, said, onAgain }) => (
  <>
    <button type="button" className="g-again" onClick={onAgain}>
      <Again />Play again
    </button>
    <a className="g-share" href={shareUrl(list, said)} target="_blank" rel="noopener" aria-label="Share on X"><b>{scoreOf(list, said)}/{P.length}</b>Share on <XMark /></a>
  </>
);
const Score = ({ list, said }) => (
  <>
    <p className="g-year">{scoreOf(list, said)}/{P.length}</p>
    <p className="g-quote">{beat(scoreOf(list, said))}</p>
    <table className="g-vs" aria-hidden="true">
      <tbody>
        <tr><th>You</th>{[...said].map((g, i) => <td key={list[i].id}><i className={isRight(list[i], g) ? 'y' : ''} /></td>)}</tr>
        <tr><th>HN</th>{list.map((p) => <td key={p.id}><i className={{ 1: 'y', .5: 'h' }[WORTH[p.verdict]] || ''} /></td>)}</tr>
      </tbody>
    </table>
  </>
);

// One card on a computer: the prediction on the left, the eyes, the buttons and then the answer on the right.
export const Split = ({ p, list, first, said, told, ok, guess, was, karma, open, onSay, onNext, onAgain }) => (p ? (
  <div className={`g-split g-now ${guess ? `${ok ? 'yay' : 'oops'} ${told ? 'told' : 'wait'}` : ''} ${told && !WORTH[p.verdict] ? 'nope' : ''}`}>
    <div className="g-half" style={was && { '--was': was }}>
      <div className="g-text">
        <p className="g-year">{told ? p.settled : p.year}</p>
        <p className="g-verdict">{told && <span>{WORDS[p.verdict]}</span>}</p>
        <Quote p={p} />
      </div>
      <By p={p} open={open} />
    </div>
    <div className="g-other">
      <Karma n={karma} />
      <Pair />
      <div className="g-act">
        {told
          ? <><div className="g-tell"><h2>{says(p, ok)}</h2><Outcome p={p} /></div><Next last={said.length === P.length} onClick={onNext} /></>
          : <><div className="g-keys"><Guess first={first} onAgain={onAgain} onSay={onSay} on={guess} /></div>{first && <p>Or use the ← and → keys</p>}</>}
      </div>
    </div>
  </div>
) : (
  <div className="g-split g-end told yay">
    <div className="g-half"><div className="g-text"><Score list={list} said={said} /></div></div>
    <div className="g-other"><Pair /><div className="g-act"><Enders list={list} said={said} onAgain={onAgain} /></div></div>
  </div>
));

// One card on a phone: swipe right for right, left for wrong. It flips to the answer, and one more swipe throws it away.
export const Deck = ({ p, next, list, first, said, told, ok, guess, tossed, nudge, karma, open, onSay, onToss, look, onAgain }) => {
  const drag = useRef(null);
  if (!p) {
    return (
      <div className="g-deck g-end">
        <div className="g-pile"><div className="g-card yay"><div className="g-face"><Score list={list} said={said} /><Pair /></div></div></div>
        <div className="g-btns"><Enders list={list} said={said} onAgain={onAgain} /></div>
      </div>
    );
  }
  const parts = (card) => {
    const deck = card.closest('.g-deck');
    return { under: deck.querySelector('.g-under'), stamps: card.querySelectorAll('.g-stamp'), keys: deck.querySelectorAll('[data-said]') };
  };
  const down = (e) => {
    if (e.target.closest('a, button') || (guess && !told) || tossed) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, dx: 0 };
  };
  const move = (e) => {
    const d = drag.current, card = e.currentTarget;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.dx && Math.abs(dx) < 6) return;
    d.dx = dx;
    const { under, stamps, keys } = parts(card);
    card.classList.remove('g-nudge');
    card.style.transition = 'none';
    card.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
    under.style.transform = `translateY(${12 - Math.min(12, Math.abs(dx) / 14)}px) scale(${.94 + Math.min(.05, Math.abs(dx) / 3000)})`;
    if (told) return;
    stamps.forEach((s, i) => { s.style.opacity = Math.min(1, Math.max(0, ((i ? dx : -dx) - 20) / 60)); });
    keys.forEach((b, i) => b.classList.toggle('on', (i ? dx : -dx) > 40)); // the button on that side presses in
    look(Math.max(-24, Math.min(24, dx / 4)), -4);
  };
  const drop = (e) => {
    const d = drag.current, card = e.currentTarget;
    drag.current = null;
    if (!d?.dx) return;
    const { under, stamps, keys } = parts(card);
    under.style.transform = '';
    stamps.forEach((s) => { s.style.opacity = ''; });
    keys.forEach((b) => b.classList.remove('on'));
    if (e.type === 'pointerup' && Math.abs(d.dx) > 80) return told ? onToss(Math.sign(d.dx)) : onSay(d.dx > 0 ? '1' : '0');
    card.style.transition = 'transform .35s cubic-bezier(.3, 1.5, .5, 1)';
    card.style.transform = '';
  };
  return (
    <div className="g-deck">
      <div className="g-pile">
        <div className={`g-card g-under ${tossed ? 'up' : ''}`} aria-hidden="true" inert>
          <div className="g-face">{next && <><Karma n={karma} /><p className="g-year">{next.year}</p><Quote p={next} /><By p={next} open={open} /></>}</div>
        </div>
        <div className={`g-card g-now ${guess ? (ok ? 'yay' : 'oops') : nudge ? 'g-nudge' : ''} ${told ? 'told' : ''} ${told && !WORTH[p.verdict] ? 'nope' : ''}`}
          onPointerDown={down} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
          <div className="g-flip" style={guess && { transform: `rotateY(${guess === '1' ? 180 : -180}deg)` }}>
            <div className="g-face" inert={!!guess}><Karma n={karma} /><p className="g-year">{p.year}</p><Quote p={p} /><By p={p} open={open} /><Pair /></div>
            <div className="g-face g-back" inert={!told}>
              <Karma n={karma} />
              <p className="g-year"><b>{told ? p.settled : p.year}</b><span>{WORDS[p.verdict]}</span></p>
              <Quote p={p} plain />
              <div className="g-tell"><h2>{told && says(p, ok)}</h2><Outcome p={p} /></div>
              <Pair sink={told ? (ok ? '6px' : '34px') : undefined} />
            </div>
          </div>
          <b className="g-stamp w" aria-hidden="true">They got it wrong</b><b className="g-stamp r" aria-hidden="true">They got it right</b>
        </div>
      </div>
      <div className="g-btns" key={told ? 'next' : 'guess'}>
        {told ? <Next last={said.length === P.length} onClick={() => onToss(1)} /> : <Guess first={first} onAgain={onAgain} onSay={onSay} on={guess} />}
      </div>
    </div>
  );
};

export default function Predict({ open, children }) {
  const [mode, setModeS] = useState(localStorage.predictions === 'read' ? 'read' : 'play');
  const [list, setList] = useState(resume);
  const [said, setSaid] = useState(stored);
  const [phase, setPhase] = useState('ask'); // ask, run (the years are counting), told, toss (a phone card flying off)
  const [landed, setLanded] = useState(true); // the +1 has reached the counter
  const [small, setSmall] = useState(SMALL.matches);
  const [round, setRound] = useState(0); // Start over or Play again: a fresh card even if it's the same one
  const root = useRef(null);
  const moved = useRef(false); // a card has been played since the page opened
  const eyes = useRef([0, 0]);

  const n = phase === 'ask' ? said.length : said.length - 1; // the card on screen
  const p = list[n];
  const guess = phase === 'ask' ? undefined : said[n];
  const ok = guess && isRight(p, guess);
  const told = phase === 'told' || phase === 'toss';
  const karma = scoreOf(list, landed ? said : said.slice(0, n));
  const $ = (s) => root.current?.querySelector(s);

  const look = (x, y) => { eyes.current = [x, y]; root.current?.querySelectorAll('.g-pupil').forEach((g) => { g.style.transform = `translate(${x}px, ${y}px)`; }); };
  const lookAt = (x, y) => {
    const r = $('.g-eyes')?.getBoundingClientRect();
    if (!r) return;
    const dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, m = Math.min(24, d / 5);
    look((dx / d) * m, (dy / d) * m);
  };
  const setMode = (m) => { track('Predictions mode', { mode: m }); localStorage.predictions = m; setModeS(m); setPhase('ask'); setLanded(true); window.scrollTo(0, 0); };
  const advance = () => { moved.current = true; setLanded(true); setPhase('ask'); };
  const again = () => { track('Predictions restarted', { after: String(said.length) }); setList(deal()); moved.current = false; setSaid(''); setPhase('ask'); setLanded(true); setRound(round + 1); };

  // A guess: the colour lands at once, the year counts to when it was settled, then the answer.
  const answer = async (g) => {
    if (mode !== 'play' || phase !== 'ask' || !p) return;
    const gap = p.settled - p.year, card = $('.g-now');
    localStorage.guesses = said + g;
    track('Prediction guessed', { card: String(n + 1) });
    if (n + 1 === P.length) track('Predictions finished', { score: String(scoreOf(list, said + g)) });
    setSaid(said + g); setLanded(false); setPhase('run');
    const count = (k, el) => { el.textContent = Math.round(p.year + gap * k); };
    if (small) {
      card.style.transition = 'transform .45s cubic-bezier(.2, .9, .3, 1)';
      card.style.transform = '';
      await wait(330);
      await run(350 + gap * 50, (k) => count(k, card.querySelector('.g-back .g-year b')));
      await leave(card.isConnected ? $('.g-btns') : null);
    } else {
      const pair = card.querySelector('.g-eyes svg');
      await run(700 + gap * 60, (k) => {
        card.querySelectorAll('.g-pupil').forEach((el, i) => { const a = Math.PI + (2 + i) * 2 * Math.PI * k; el.style.transform = `translate(${24 * Math.cos(a)}px, ${24 * Math.sin(a)}px)`; });
        pair.style.transform = `translateY(${-10 * Math.sin(Math.PI * k)}px)`;
        count(k, card.querySelector('.g-year'));
      });
      pair.style.transform = '';
      await wait(60);
      await leave(card.querySelector('.g-keys'));
    }
    if (!card.isConnected) return; // the reader left or switched to Read meanwhile
    setPhase('told');
  };
  const toss = async (dir) => {
    if (phase !== 'told') return;
    const card = $('.g-now');
    setPhase('toss');
    card.style.transition = 'transform .34s cubic-bezier(.3, .5, .5, 1)';
    card.style.transform = `translateX(${dir * 130}%) rotate(${dir * 16}deg)`;
    await wait(320);
    if (card.isConnected) advance();
  };
  // Right: a +1 lifts off the answer and lands in the counter. Wrong: the counter shakes its head.
  const gain = async () => {
    const chip = $(small ? '.g-back .g-karma' : '.g-karma');
    if (STILL.matches || !chip) return setLanded(true);
    const to = chip.getBoundingClientRect(), fly = document.createElement('b');
    fly.setAttribute('aria-hidden', 'true');
    fly.className = ok ? 'g-fly' : 'g-fly miss';
    fly.textContent = ok ? '+1' : '+0';
    root.current.append(fly);
    if (!ok) {
      setLanded(true);
      chip.animate({ translate: ['0', '-5px', '5px', '-3px', '3px', '0'] }, { duration: 420, easing: 'ease-out' });
      const x = to.right - 14;
      await fly.animate([{ transform: `translate(${x}px, ${to.top - 2}px)`, opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .65 }, { transform: `translate(${x}px, ${to.top - 20}px)`, opacity: 0 }], { duration: 950, easing: 'ease-out', fill: 'both' }).finished;
      return fly.remove();
    }
    const from = $('.g-tell h2').getBoundingClientRect();
    const [x0, y0, x1, y1] = [from.left, from.top - 4, to.left + (small ? 9 : 14), to.top + (small ? 4 : 8)];
    const [mx, my] = [(x0 + x1) / 2 + 40, Math.min(y0, y1 + 150) - 10];
    const curve = (k, a, b, c) => (1 - k) ** 2 * a + 2 * k * (1 - k) * b + k * k * c;
    const steps = Array.from({ length: 13 }, (_, i) => {
      const k = i / 12;
      return { transform: `translate(${curve(k, x0, mx, x1)}px, ${curve(k, y0, my, y1)}px) scale(${k < .25 ? .6 + 2.4 * k : 1.2 - .6 * (k - .25)})`, opacity: i ? 1 : 0 };
    });
    const watch = () => {
      if (!fly.isConnected || small) return;
      const r = fly.getBoundingClientRect();
      lookAt(r.left + r.width / 2, r.top + r.height / 2);
      requestAnimationFrame(watch);
    };
    watch();
    await fly.animate(steps, { duration: 620, delay: 120, easing: 'cubic-bezier(.45, .05, .35, 1)', fill: 'both' }).finished;
    fly.remove();
    setLanded(true);
    if (!chip.isConnected) return; // the next card is already up, with the new count on it
    chip.classList.add('hit');
    setTimeout(() => chip.classList.remove('hit'), 650);
    chip.animate({ scale: [1, 1.2, .96, 1] }, { duration: 460, easing: 'cubic-bezier(.3, .8, .4, 1)' });
    chip.querySelector('b').animate({ transform: ['translateY(90%)', 'none'], opacity: [0, 1] }, { duration: 320, easing: 'cubic-bezier(.2, 1.3, .4, 1)' });
  };

  // A new card: the eyes move on from where they were, and the keyboard stays in the game.
  useLayoutEffect(() => {
    if (mode !== 'play') return;
    if (!small) {
      const pupils = root.current.querySelectorAll('.g-pupil'), [x, y] = eyes.current;
      pupils.forEach((g) => { g.style.transition = 'none'; g.style.transform = `translate(${x}px, ${y}px)`; });
      pupils[0].getBoundingClientRect();
      pupils.forEach((g) => { g.style.transition = ''; });
    }
    if (small) look(p ? 4 : 0, p ? -18 : -12); else look(-20, -4);
    if (moved.current || round) $('.g-body').focus({ preventScroll: true });
  }, [n, round, small, mode]);
  useEffect(() => {
    if (phase !== 'told') return;
    if (small) look(ok ? 0 : 18, ok ? -8 : -14); else look(0, ok ? -6 : 24);
    $('.g-next').focus({ preventScroll: true });
    gain();
  }, [phase]);
  useEffect(() => {
    const flip = () => { setSmall(SMALL.matches); setPhase('ask'); setLanded(true); };
    SMALL.addEventListener('change', flip);
    if (location.search) history.replaceState(history.state, '', location.pathname); // a shared ?score= is not this reader's
    return () => SMALL.removeEventListener('change', flip);
  }, []);
  const keys = useRef();
  keys.current = (e) => {
    if (e.type === 'pointermove') return e.pointerType === 'mouse' && mode === 'play' && phase === 'ask' && p && !small && lookAt(e.clientX, e.clientY);
    if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && /^Arrow(Left|Right)$/.test(e.key)) answer(e.key === 'ArrowRight' ? '1' : '0');
  };
  useEffect(() => {
    const h = (e) => keys.current(e);
    addEventListener('keydown', h);
    addEventListener('pointermove', h);
    return () => { removeEventListener('keydown', h); removeEventListener('pointermove', h); };
  }, []);

  const card = { p, list, first: !n, said, told, ok, guess, karma, open, onSay: answer, onAgain: again };
  return (
    <div className="g" ref={root}>
      <div className={`tm-head g-head ${mode}`}>
        <RowName name="Predictions" note={mode === 'play' && p && `${n + 1} of ${P.length}`} />
        {mode === 'read'
          ? <p className="ar-cols" aria-hidden="true"><b>What they said</b><b>What happened</b></p>
          : <p className="ar-cols"><b>{p ? 'Can you guess what happened?' : 'Here’s how you did'}</b>{p && <b>{n + 1} of {P.length}</b>}</p>}
        <div className="seg" role="group" aria-label="Play or read">
          {[['play', 'Play'], ['read', 'Read']].map(([k, l]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => mode !== k && setMode(k)}>{l}</button>)}
        </div>
        {mode === 'play' && <Hint ready={!said && !localStorage.predictions} seen="gamehint" go="Just read" onGo={() => setMode('read')}>Don’t want to play?</Hint>}
      </div>
      {mode === 'read' ? <ol className="ar-list">{children}</ol> : (
        <div className="g-body" tabIndex={-1} key={`${round}-${n}`}>
          {small
            ? <Deck {...card} next={list[n + 1]} tossed={phase === 'toss'} nudge={!said && !round} onToss={toss} look={look} />
            : <Split {...card} was={moved.current && n > 0 ? (isRight(list[n - 1], said[n - 1]) ? '#FF6600' : 'var(--bad)') : undefined} onNext={advance} />}
        </div>
      )}
    </div>
  );
}
