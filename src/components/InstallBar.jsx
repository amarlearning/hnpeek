import { useEffect, useState } from 'react';
import { Logo, Icon, CLOSE, DOWN } from './ui.jsx';
import { track } from '../track.js';

// Phones only: a small bar above the bottom tab bar offering to add HNPeek to the home screen.
// Chrome on Android hands over its own install prompt; iPhone browsers have no such API, so "How"
// shows the two Share-sheet steps (worded for any browser: we don't know which one it is). Shown from the second visit, never inside the installed app,
// and never again after × or installing (localStorage.install).
let deferred = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; dispatchEvent(new Event('hnpeek-installable')); });
addEventListener('appinstalled', () => { track('App installed'); localStorage.install = 'done'; deferred = null; dispatchEvent(new Event('hnpeek-installable')); });
if (!sessionStorage.counted) { sessionStorage.counted = '1'; localStorage.visits = String((+localStorage.visits || 0) + 1); }

export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const computer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const iphone = () => /iP(hone|od|ad)/.test(navigator.userAgent);

// can: the browser has an install prompt ready (never in the installed app). ask() shows it once and says whether it was accepted.
export const useInstall = () => {
  const [can, setCan] = useState(!!deferred);
  useEffect(() => {
    const on = () => setCan(!!deferred);
    addEventListener('hnpeek-installable', on);
    return () => removeEventListener('hnpeek-installable', on);
  }, []);
  const ask = async () => {
    const e = deferred;
    deferred = null; // a prompt works once; the browser sends a new one if it can be offered again
    setCan(false);
    if (!e) return false; // already used by the other button
    e.prompt();
    const ok = (await e.userChoice).outcome === 'accepted';
    track('Install prompt', { answer: ok ? 'yes' : 'no' });
    if (ok) localStorage.install = 'done';
    return ok;
  };
  return [can, ask];
};

// The line in Settings, on computers only, and only when the browser can install (Chrome, Edge).
export const InstallRow = () => {
  const [can, ask] = useInstall();
  if (!can || !computer()) return null;
  return (
    <div className="set set-row">
      <div><b>Get HNPeek as an app</b><p className="fine">Its own window and icon, no app store.</p></div>
      <button type="button" className="btn" onClick={ask}>Install</button>
    </div>
  );
};

// The pill in the corner of the feed, on computers only: the logo peeks over it. Same rules as the phone bar:
// from the second visit, and never again after × or installing. off: another page is open (kept mounted so the logo peeks only once).
export const InstallPill = ({ off }) => {
  const [can, ask] = useInstall();
  const [gone, setGone] = useState(!!localStorage.install);
  if (gone || !can || !computer() || +localStorage.visits < 2) return null;
  return (
    <div className={off ? 'getapp off' : 'getapp'} role="region" aria-label="Install HNPeek">
      <span className="getapp-peek"><Logo /></span>
      <button type="button" className="getapp-go" onClick={ask}>Get the app<span className="getapp-ic"><Icon d={DOWN} /></span></button>
      <button type="button" className="getapp-x" aria-label="Don’t show this again" onClick={() => { track('Install offer closed'); localStorage.install = 'dismissed'; setGone(true); }}><Icon d={CLOSE} /></button>
    </div>
  );
};

export default function InstallBar() {
  const [can, ask] = useInstall();
  const [how, setHow] = useState(false);
  const [gone, setGone] = useState(!!localStorage.install);
  if (gone || standalone() || +localStorage.visits < 2 || !matchMedia('(max-width: 700px)').matches || !(can || iphone())) return null;

  const close = () => { track('Install offer closed'); localStorage.install = 'dismissed'; setGone(true); };
  const install = async () => {
    if (!can) { track('Install steps opened'); return setHow(true); }
    if (await ask()) setGone(true);
  };

  return (
    <div className="install" role="region" aria-label="Add HNPeek to your phone">
      {how ? (
        <div className="install-how">
          <b>Add to your Home Screen</b>
          <ol><li>Tap <span className="install-key">Share</span> in your browser</li><li>Choose <b>Add to Home Screen</b></li></ol>
        </div>
      ) : (
        <>
          <span className="install-ic"><Logo /></span>
          <span className="install-t"><b>Get HNPeek as an app</b><span>Full screen, no app store</span></span>
          <button type="button" className="install-go" onClick={install}>{can ? 'Install' : 'How'}</button>
        </>
      )}
      <button type="button" className="x" aria-label="Don’t show this again" onClick={close}><Icon d={CLOSE} /></button>
    </div>
  );
}
