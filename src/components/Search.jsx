import { useEffect, useRef, useState } from 'react';
import { BLANK, GEM_MAX, PERIODS, PICKS, SEARCH_SORTS, STEPS, change, isSearch, siteColor, siteOf, sortOf, withPick, worded } from '../hn.js';
import { Icon, Face, SEARCH, FILTER, CLOSE, still } from './ui.jsx';

const CLOCK = 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2';
const POINTS = 'M12 5l7 12H5z';
const COMMENTS = 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z';
const GLOBE = 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18';
const SORT = 'M8 5v14M4.5 15.5L8 19l3.5-3.5M16 19V5M12.5 8.5L16 5l3.5 3.5';
const DOWN = 'M7 10l5 5 5-5';
const PHONE = matchMedia('(max-width: 700px)');

// The bars over the sliders: how a week of HN stories (10+ points, December 2026) spread out, lowest to highest.
// Saved here because asking for enough stories to draw it live took over 10 seconds.
const SPREAD = {
  points: [10, 10, 11, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 27, 30, 34, 39, 47, 54, 62, 68, 82, 94, 108, 123, 146, 169, 201, 246, 289, 347, 424, 515, 634, 870, 1660],
  comments: [0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 8, 10, 11, 14, 17, 20, 23, 29, 35, 42, 54, 66, 79, 95, 116, 131, 154, 194, 252, 311, 424, 709],
};

const SITES = ['github.com', 'claude.ai', 'x.com', 'youtube.com', 'arxiv.org']; // shortcuts in the site filter; any other site can be typed

const gems = (f) => f.pick === 'gems';
const FILTERS = [
  { key: 'days', name: 'Time', icon: CLOCK, off: { days: 0 }, value: (f) => (f.days ? PERIODS.find(([d]) => d === f.days)[2] : '') },
  { key: 'points', name: 'Points', icon: POINTS, off: { points: 0 }, value: (f) => (f.points ? `${f.points}+ points` : '') },
  { key: 'comments', name: 'Comments', icon: COMMENTS, off: { comments: 0 }, value: (f) => (f.comments ? `${f.comments}+ comments` : gems(f) ? `Up to ${GEM_MAX} comments` : '') },
  { key: 'site', name: 'Site', icon: GLOBE, off: { site: '' }, value: (f) => f.site.trim() },
];
// Without words, Algolia's own order is by points, so 'best' and 'top' are one choice.
const sortName = (f, k) => ({ new: 'Newest', top: 'Most points', discussed: 'Most comments' }[k] || (worded(f) ? 'Best match' : isSearch(f) ? 'Most points' : 'HN order'));
const sortKey = (f) => (sortOf(f) === 'best' && isSearch(f) && !worded(f) ? 'top' : sortOf(f));
const sorted = (f) => sortKey(f) !== sortKey({ ...f, sort: '' }); // not the order it would have anyway
const stories = (n) => (n >= 100 ? '100+ stories' : n === 1 ? '1 story' : `${n} stories`);

const Time = ({ f, set }) => {
  const at = isSearch(f) ? PERIODS.findIndex(([d]) => d === f.days) : -1;
  return (
    <>
      <b className="f-title">{at < 0 ? 'How far back?' : PERIODS[at][2]}</b>
      <div className="f-time" role="group" aria-label="How far back">
        <span className="f-run" style={{ width: `${Math.max(0, at) * 20}%` }} />
        {PERIODS.map(([d, short, long], i) => (
          <button key={d} type="button" className={i < at ? 'in' : undefined} aria-label={long} aria-pressed={i === at} onClick={() => set({ days: d })}>{short}</button>
        ))}
      </div>
    </>
  );
};

const Slider = ({ f, set, k }) => {
  const min = f[k], capped = k === 'comments' && gems(f);
  const top = Math.log(SPREAD[k].at(-1) + 1);
  const at = Math.max(0, STEPS.indexOf(min));
  return (
    <>
      <b className="f-title">{capped ? `Up to ${GEM_MAX} comments` : min ? `${min}+ ${k}` : `Any number of ${k}`}</b>
      <div className="f-sky" aria-hidden="true">
        {SPREAD[k].map((v, i) => <i key={i} className={capped ? (v <= GEM_MAX ? 'in' : undefined) : v >= min ? 'in' : undefined} style={{ height: `${Math.max(5, (Math.log(v + 1) / top) * 100)}%` }} />)}
      </div>
      <input type="range" min="0" max={STEPS.length - 1} value={at} style={{ '--p': `${(at / (STEPS.length - 1)) * 100}%` }}
        aria-label={`Minimum ${k}`} aria-valuetext={min ? `${min} or more` : 'Any'} onChange={(e) => set({ [k]: STEPS[e.target.value] })} />
      <div className="f-steps" aria-hidden="true">{STEPS.map((n) => <span key={n}>{n === 1000 ? '1k' : n || 'Any'}</span>)}</div>
    </>
  );
};

// Applied on Enter, on leaving the field or by picking a site, so half a name never searches.
const Site = ({ f, set, done, autoFocus }) => {
  const [text, setText] = useState(f.site);
  useEffect(() => setText(f.site), [f.site]);
  const pick = (d) => { const site = siteOf(d); if (site !== f.site) set({ site }); };
  const typed = siteOf(text);
  const list = SITES.filter((d) => typed === f.site || d.includes(typed));
  return (
    <>
      <input className="f-site" value={text} placeholder="Type a site, like github.com" aria-label="Only stories from this site" autoFocus={autoFocus}
        autoCapitalize="none" autoCorrect="off" spellCheck="false" enterKeyHint="search"
        onChange={(e) => setText(e.target.value)} onBlur={() => pick(text)} onKeyDown={(e) => { if (e.key === 'Enter') { pick(text); done(); } }} />
      <div className="f-opts">
        {list.map((d) => (
          <button key={d} type="button" className="f-opt" aria-pressed={f.site === d} onPointerDown={(e) => e.preventDefault()} onClick={() => { pick(d); setText(d); done(); }}>
            <span className="f-dot" style={{ background: siteColor(d) }} aria-hidden="true">{d[0].toUpperCase()}</span>{d}
          </button>
        ))}
        {typed && typed !== f.site && <p>Press Enter for every link from {typed}.</p>}
      </div>
    </>
  );
};

const Sort = ({ f, set, done }) => (
  <div className="f-opts" role="group" aria-label="Sort by">
    {SEARCH_SORTS.filter((k) => k !== 'best' || worded(f) || !isSearch(f)).map((k) => (
      <button key={k} type="button" className="f-opt" aria-pressed={sortKey(f) === k} onClick={() => { set({ sort: k }); done(); }}>{sortName(f, k)}</button>
    ))}
  </div>
);

const Control = ({ k, ...p }) => (k === 'days' ? <Time {...p} /> : k === 'site' ? <Site {...p} /> : k === 'sort' ? <Sort {...p} /> : <Slider {...p} k={k} />);

const Picks = ({ f, setF, count, after }) => (
  <div className="picks" role="group" aria-label="Quick picks">
    {PICKS.map((p) => {
      const on = f.pick === p.key;
      return (
        <button key={p.key} type="button" className="pick" aria-pressed={on} onClick={() => { setF(on ? BLANK : withPick(p.key)); after?.(); }}>
          <Face mood={p.mood} /><span><b>{p.label}</b><small>{on ? count : p.about}</small></span>{on && <Icon d={CLOSE} />}
        </button>
      );
    })}
  </div>
);

// Phones: every filter in one sheet from the bottom, one open at a time. A native modal dialog: focus stays inside and Esc closes it.
const Sheet = ({ f, setF, set, picks, count, none, onClose }) => {
  const ref = useRef(null);
  const [open, setOpen] = useState('');
  useEffect(() => { ref.current.showModal(); }, []);
  const close = () => ref.current.close();
  const rows = [...FILTERS, { key: 'sort', name: 'Sort', icon: SORT, value: () => (sorted(f) ? sortName(f, sortKey(f)) : '') }];
  return (
    <dialog ref={ref} className="f-sheet" aria-label="Filters" onClose={onClose} onKeyDown={(e) => e.stopPropagation()} onClick={(e) => e.target === ref.current && close()}>
      <div className="f-sheet-in">
        <div className="f-head"><b>Filters</b>{isSearch(f) && <button type="button" className="f-clear" onClick={() => setF(BLANK)}>Clear all</button>}</div>
        {picks && <Picks f={f} setF={setF} count={count} after={close} />}
        {rows.map(({ key, name, icon, value }) => {
          const v = value(f);
          return (
            <div key={key} className="f-sec">
              <button type="button" className="f-line" aria-expanded={open === key} onClick={() => setOpen(open === key ? '' : key)}>
                <Icon d={icon} />{name}<em className={v ? 'on' : undefined}>{v || (key === 'sort' ? sortName(f, sortKey(f)) : 'Any')}</em><Icon d={DOWN} />
              </button>
              {open === key && <div className="f-body"><Control k={key} f={f} set={set} done={() => {}} /></div>}
            </div>
          );
        })}
        <button type="button" className="f-go" onClick={close}>{!isSearch(f) ? 'Done' : none ? 'No stories match' : count === '…' ? 'Show stories' : `Show ${count}`}</button>
      </div>
    </dialog>
  );
};

// Search bar above the feed, with everything else behind its Filters button. Typing or any filter swaps the feed for
// Algolia results (App fetches them). n is how many it found, picks turns on the one-tap picks. It is an icon until
// used (style.css); children is the feed's name and the layout switch: right after it on computers, under it on phones.
export default function Search({ f, setF, busy = false, label, inputRef, n = 0, picks = false, children }) {
  const [show, setShow] = useState(false);
  const [menu, setMenu] = useState(null); // computers: { key, x } of the open filter
  const [phone, setPhone] = useState(PHONE.matches);
  const box = useRef(null);
  useEffect(() => {
    const on = () => { setPhone(PHONE.matches); setShow(false); setMenu(null); };
    PHONE.addEventListener('change', on);
    return () => PHONE.removeEventListener('change', on);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const off = (e) => { if (!box.current?.contains(e.target) || !e.target.closest('.f-menu, [data-menu]')) setMenu(null); };
    addEventListener('click', off, true);
    return () => removeEventListener('click', off, true);
  }, [menu]);
  const set = (o) => setF((x) => change(x, o));
  const drop = (off) => { setMenu(null); setF((x) => ({ ...x, pick: 'site' in off ? x.pick : '', ...off })); };
  const toggle = (key) => (e) => {
    const chip = e.currentTarget.parentElement;
    setMenu(menu?.key === key ? null : { key, x: Math.max(5, Math.min(chip.offsetLeft, box.current.clientWidth - 306)) });
  };
  const on = isSearch(f);
  const count = busy ? '…' : stories(n);
  const active = FILTERS.filter((x) => x.value(f)).length + (sorted(f) ? 1 : 0);
  const tiles = picks && !phone && (!on || f.pick);
  const about = [
    f.days ? '' : on ? 'all time' : '',
    ...FILTERS.map((x) => x.value(f)).map((v, i) => (i < 3 ? v.toLowerCase() : v)),
    f.pick === 'arguments' && 'more comments than points', gems(f) && 'over a day old',
    (worded(f) || sorted(f)) && !f.pick && sortName(f, sortKey(f)).toLowerCase(),
  ].filter(Boolean).join(' · ');
  const closeRow = () => { // the filter row folds shut before it goes
    const row = box.current.querySelector('.f-row');
    if (!row || still()) return setShow(false);
    row.animate([{ height: `${row.offsetHeight}px` }, { height: 0, marginBlock: 0, paddingBlock: 0, opacity: 0 }], { duration: 220, easing: 'cubic-bezier(.22, .8, .24, 1)', fill: 'forwards' }).onfinish = () => setShow(false);
  };
  const toggleRow = (e) => {
    setMenu(null);
    if (e.detail) inputRef?.current?.blur(); // a click, not the keyboard: done typing, so the tabs come back in narrow windows and a phone's keyboard goes
    if (show) closeRow(); else setShow(true);
  };
  const esc = (e) => { // Esc closes the menu, then the filters, then an empty search, before it means anything to the feed
    if (e.key !== 'Escape') return;
    if (!menu && !show) { if (e.target.type === 'search' && !e.target.value) { e.stopPropagation(); e.target.blur(); } return; }
    e.stopPropagation();
    if (menu) { box.current.querySelector(`[data-menu=${menu.key}]`)?.focus(); setMenu(null); } else closeRow();
  };
  return (
    <div className="search" role="search" aria-busy={busy || undefined} onKeyDown={esc}>
      {phone && children}
      <div className="f-box" ref={box}>
        <div className="f-q">
          <label title={phone ? undefined : 'Search and filters'}>
            <Icon d={SEARCH} />
            <input ref={inputRef} type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder={phone ? `Search ${label}` : 'Search'} aria-label={`Search ${label}`} />
          </label>
          {busy && <span className="spin" aria-hidden="true" />}
          <button type="button" className="f-btn" aria-expanded={show} aria-haspopup={phone ? 'dialog' : undefined} onMouseDown={(e) => e.preventDefault()} onClick={toggleRow}>
            <Icon d={FILTER} />Filters{active > 0 && <span className="sn">{active}</span>}
          </button>
        </div>
        {!phone && children}
        {show && !phone && (
          <div className="f-row" role="group" aria-label="Filters">
            {FILTERS.map(({ key, name, icon, off, value }) => {
              const v = value(f);
              return (
                <div key={key} className={v ? 'f-chip f-on' : 'f-chip'}>
                  <button type="button" data-menu={key} aria-expanded={menu?.key === key} onClick={toggle(key)}><Icon d={icon} /><span>{v || name}</span></button>
                  {v && <button type="button" className="f-x" aria-label={`Remove ${v}`} onClick={() => drop(off)}><Icon d={CLOSE} /></button>}
                </div>
              );
            })}
            <div className="f-chip f-sort"><button type="button" data-menu="sort" aria-label={`Sort: ${sortName(f, sortKey(f))}`} aria-expanded={menu?.key === 'sort'} onClick={toggle('sort')}><Icon d={SORT} /><span>{sortName(f, sortKey(f))}</span></button></div>
          </div>
        )}
        {menu && (
          <div className={menu.key === 'sort' ? 'f-menu f-sort' : 'f-menu'} style={menu.key === 'sort' ? undefined : { left: menu.x }}>
            <Control key={menu.key} k={menu.key} f={f} set={set} done={() => setMenu(null)} autoFocus />
          </div>
        )}
      </div>
      {tiles ? <Picks f={f} setF={setF} count={count} />
        : on && (
          <div className="f-stat">
            <Face mood={busy || n ? 'intrigued' : 'sad'} />
            <span role="status"><b>{busy ? 'Searching…' : stories(n)}</b>{label !== 'Hacker News' && ` in ${label}`} · {about}</span>
            <button type="button" className="f-reset" onClick={() => { setMenu(null); setF(BLANK); }}><Icon d={CLOSE} />Clear{!phone && (!active ? ' search' : f.q.trim() ? ' all' : active > 1 ? ' filters' : ' filter')}</button>
          </div>
        )}
      {show && phone && <Sheet f={f} setF={setF} set={set} picks={picks} count={count} none={!busy && !n} onClose={() => setShow(false)} />}
    </div>
  );
}
