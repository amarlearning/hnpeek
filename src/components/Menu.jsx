import { useEffect, useRef, useState } from 'react';
import { GitHub, Icon, PREFS, BUBBLE } from './ui.jsx';
import { REPO } from '../track.js';
import { standalone } from './InstallBar.jsx';

const THEMES = [
  ['system', 'System', 'M4 5h16v11H4zM9 20h6M12 16v4'],
  ['light', 'Light', 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2'],
  ['dark', 'Dark', 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z'],
];

// The top bar's menu: everything about HNPeek itself, in one place. The links are in the page even while it's shut, for search engines.
// The button is also where a hidden site's icon flies (to-hidden): Settings lists them.
export default function Menu({ openId, toPage, themePref, setTheme, festive, setFestive }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); box.current.firstChild.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', esc); // before App's own keys, which listen on the window
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('focusin', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const page = (name) => ({ href: `/${name}`, 'aria-current': openId === name ? 'page' : undefined, onClick: (e) => { setOpen(false); if (openId === name) e.preventDefault(); else toPage(name)(e); } }); // already there: only the menu shuts
  return (
    <div className="mm" ref={box}>
      <button type="button" className="tool to-hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><Icon d="M4 8h16M4 16h16" /></button>
      <div className="mm-pop" hidden={!open}>
        <div className="mm-theme" role="group" aria-label="Theme">
          <Icon d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 3v18M12 8h7.5M12 12.5h9M12 17h7" /><span>Theme</span>
          <div className="mm-set" style={{ '--at': THEMES.findIndex(([k]) => k === themePref) }}>
            {THEMES.map(([k, name, d]) => <button key={k} type="button" title={name} aria-label={name} aria-pressed={themePref === k} onClick={() => setTheme(k)}><Icon d={d} /></button>)}
          </div>
        </div>
        {festive !== undefined && ( // only around Christmas and New Year; stays open, like Theme
          <button type="button" className="mm-fest" role="switch" aria-checked={festive} onClick={() => setFestive(!festive)}>
            <Icon d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500" />Festive mode<i />
          </button>
        )}
        <a {...page('settings')}><Icon d={PREFS} />Settings</a>
        {!standalone() && <a {...page('install')}><Icon d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14" />Get the app</a>}
        <hr />
        <a {...page('about')}><Icon d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01" />About HNPeek</a>
        <a href={REPO} target="_blank" rel="noopener" onClick={() => setOpen(false)}><GitHub />Read the code</a>
        <a href="mailto:hi@hnpeek.com?subject=HNPeek%20feedback" onClick={() => setOpen(false)}><Icon d={BUBBLE} />Send feedback</a>
      </div>
    </div>
  );
}
