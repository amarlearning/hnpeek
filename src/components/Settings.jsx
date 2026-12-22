import { useEffect } from 'react';
import { FEEDS } from '../hn.js';
import { Icon, BACK } from './ui.jsx';
import { InstallRow } from './InstallBar.jsx';

// /settings: everything is saved in this browser's localStorage, nowhere else.
export default function Settings({ start, setStart, compact, setDensity, themePref, setTheme, hidden, setHidden, onBack }) {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Settings · HNPeek';
    return () => { document.title = 'HNPeek'; };
  }, []);
  const seg = (name, value, opts, set) => (
    <div className="set-row">
      <b>{name}</b>
      <div className="seg" role="group" aria-label={name}>
        {opts.map(([v, l]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => set(v)}>{l}</button>)}
      </div>
    </div>
  );
  return (
    <section className="about">
      <div className="disc-top">
        <button type="button" className="x" aria-label="Back" onClick={onBack}><Icon d={BACK} /></button>
        <h1>Settings</h1>
      </div>
      <div className="settings">
        <label className="set-row">
          <b>Start on</b>
          <select value={start} onChange={(e) => setStart(e.target.value)}>
            <option value="last">Last feed used</option>
            <option value="dissected">Dissected</option>
            {FEEDS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
          </select>
        </label>
        {seg('Layout', compact ? 'compact' : 'cards', [['cards', 'Cards'], ['compact', 'Compact']], (v) => setDensity(v === 'compact'))}
        {seg('Theme', themePref, [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']], setTheme)}
        <InstallRow />
        <div className="set-block">
          <b>Hidden sites</b>
          {hidden.length
            ? <ul className="hidden-list">{hidden.map((d) => <li key={d}><span>{d}</span><button type="button" onClick={() => setHidden(hidden.filter((x) => x !== d))}>Show again</button></li>)}</ul>
            : <p className="fine">None yet. The hide button on a post stops showing stories from its site.</p>}
        </div>
        <div className="set-block">
          <b>Saved in this browser only</b>
          <p className="fine">Your settings, hidden sites, saved stories and what you’ve read stay in this browser. No account, nothing sent anywhere, and nothing syncs between devices. Clearing your browser data removes them too.</p>
          <button type="button" className="btn" onClick={() => { localStorage.clear(); location.assign('/'); }}>Clear everything</button>
        </div>
      </div>
    </section>
  );
}
