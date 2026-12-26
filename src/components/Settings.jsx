import { useEffect, useState } from 'react';
import { FEEDS, siteColor } from '../hn.js';
import { Icon, Logo, CLOSE, DX, HIDE } from './ui.jsx';
import { InstallRow } from './InstallBar.jsx';

const STARTS = [['last', 'Where I left off'], ['dissected', 'Dissected', DX], ...FEEDS.map((f) => [f.key, f.label, f.icon])];

// Small drawings of what each choice looks like. The layout ones use the page's own colors, so they follow the theme.
const Rows = () => (
  <span className="mini" aria-hidden="true"><span className="mini-win">
    {['#8A2F4E', '#3D5A2A', '#2F4F8A', '#FF6600'].map((c) => <span className="mini-row" key={c}><i /><em style={{ background: c }} /><i /></span>)}
  </span></span>
);
const Card = () => (
  <span className="mini" aria-hidden="true"><span className="mini-win">
    <i className="mini-title" /><span className="mini-cover" /><span className="mini-bub"><i /><i /></span><i />
  </span></span>
);
const Eyes = ({ kind }) => <span className={`mini mini-${kind}`} aria-hidden="true"><Logo /></span>;

// One question, its choices as native radios (so arrow keys work).
const Pick = ({ title, name, className, value, set, children }) => (
  <fieldset className="set">
    <legend>{title}</legend>
    <div className={className}>
      {children.map(([v, body]) => (
        <label key={v}><input type="radio" name={name} value={v} checked={value === v} onChange={() => set(v)} />{body}</label>
      ))}
    </div>
  </fieldset>
);

const Clear = () => {
  const [sure, setSure] = useState(false);
  if (!sure) return <button type="button" className="btn" onClick={() => setSure(true)}>Clear everything</button>;
  return (
    <div className="set-sure" role="group" aria-label="Clear everything?">
      <button type="button" className="btn" autoFocus onClick={() => setSure(false)}>Keep it</button>
      <button type="button" className="btn set-wipe" onClick={() => { localStorage.clear(); location.assign('/'); }}>Yes, clear it all</button>
    </div>
  );
};

// /settings: everything is saved in this browser's localStorage, nowhere else. counts: { saved, read }. festive: undefined outside the holidays.
export default function Settings({ start, setStart, compact, setDensity, themePref, setTheme, festive, setFestive, hidden, setHidden, counts }) {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Settings · HNPeek';
    return () => { document.title = 'HNPeek'; };
  }, []);
  return (
    <section className="about">
      <div className="about-hero"><h1>Settings</h1></div>
      <div className="settings">
        <Pick title="Stories" name="layout" className="tiles two" value={compact ? 'compact' : 'cards'} set={(v) => setDensity(v === 'compact')}>
          {[['compact', <><Rows /><b>Compact</b><small>More stories at a glance</small></>], ['cards', <><Card /><b>Cards</b><small>Covers and top comments</small></>]]}
        </Pick>
        <Pick title="Theme" name="theme" className="tiles" value={themePref} set={setTheme}>
          {[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => [v, <><Eyes kind={v} /><b>{l}</b></>])}
        </Pick>
        {festive !== undefined && (
          <Pick title="Festive mode" name="holiday" className="starts" value={festive ? 'on' : 'off'} set={(v) => setFestive(v === 'on')}>
            {[['on', <span>Snow and hats</span>], ['off', <span>None</span>]]}
          </Pick>
        )}
        <Pick title="Open HNPeek on" name="start" className="starts" value={start} set={setStart}>
          {STARTS.map(([v, l, icon]) => [v, <span>{icon && <Icon d={icon} />}{l}</span>])}
        </Pick>
        <InstallRow />
        <section className="set">
          <h2>Hidden sites</h2>
          {hidden.length > 0 && (
            <ul className="hidden-list">
              {hidden.map((d) => (
                <li key={d}><i style={{ background: siteColor(d) }} aria-hidden="true">{d[0].toUpperCase()}</i><span>{d}</span>
                  <button type="button" aria-label={`Show stories from ${d} again`} data-tip="Show again" onClick={() => setHidden((h) => h.filter((x) => x !== d))}><Icon d={CLOSE} /></button></li>
              ))}
            </ul>
          )}
          <p className="fine">{hidden.length ? 'Stories from these sites never show up. Tap × to bring one back.' : <>None yet. Tap <Icon d={HIDE} /> next to a site’s name to stop seeing it.</>}</p>
        </section>
        <section className="set">
          <h2>Your data</h2>
          <dl className="set-stats">
            {[['saved', counts.saved], ['read', counts.read], [hidden.length === 1 ? 'site hidden' : 'sites hidden', hidden.length]].map(([l, n]) => <div key={l}><dt>{l}</dt><dd>{n}</dd></div>)}
          </dl>
          <div className="set-foot">
            <p className="fine">It all stays in this browser: no account, and nothing syncs between devices. Clearing removes your settings, saved stories and what you’ve read, for good.</p>
            <Clear />
          </div>
        </section>
      </div>
    </section>
  );
}
