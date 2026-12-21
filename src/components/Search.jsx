import { useState } from 'react';
import { BLANK, PERIODS, MIN_POINTS, MIN_COMMENTS, SEARCH_SORTS, isSearch } from '../hn.js';
import { Icon, SEARCH, FILTER } from './ui.jsx';

// Search bar above the feed. Typing or any filter swaps the feed for Algolia results (App fetches them).
export default function Search({ f, setF, busy = false, label, inputRef }) {
  const [open, setOpen] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const n = [f.days, f.points, f.comments, f.sort !== 'best', f.site.trim()].filter(Boolean).length;
  const chips = (name, k, opts) => (
    <div className="chips" role="group" aria-label={name}>
      <span className="chips-k">{name}</span>
      {opts.map(([v, l]) => <button key={v} type="button" aria-pressed={f[k] === v} onClick={() => set(k, v)}>{l}</button>)}
    </div>
  );
  const plus = (v) => [v, v ? `${v}+` : 'Any'];
  return (
    <div className="search" role="search" aria-busy={busy || undefined}>
      <div className="search-row">
        <label className="sbox">
          <Icon d={SEARCH} />
          <input ref={inputRef} type="search" value={f.q} onChange={(e) => set('q', e.target.value)} placeholder={`Search ${label}`} aria-label={`Search ${label}`} />
          {busy && <span className="spin" aria-hidden="true" />}
          {isSearch(f) && <button type="button" className="sclear" onClick={() => setF(BLANK)}>Clear</button>}
        </label>
        <button type="button" className="sfilt" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon d={FILTER} />Filters{n > 0 && <span className="sn">{n}</span>}
        </button>
      </div>
      {open && (
        <div className="filters">
          {chips('Period', 'days', PERIODS)}
          {chips('Points', 'points', MIN_POINTS.map(plus))}
          {chips('Comments', 'comments', MIN_COMMENTS.map(plus))}
          {chips('Sort', 'sort', SEARCH_SORTS)}
          <div className="chips">
            <span className="chips-k">Site</span>
            <input className="site-in" value={f.site} onChange={(e) => set('site', e.target.value)} placeholder="e.g. github.com" aria-label="Only stories from this site" />
          </div>
        </div>
      )}
    </div>
  );
}
