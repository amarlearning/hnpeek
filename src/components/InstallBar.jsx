import { useEffect, useState } from 'react';
import { Logo, Icon, CLOSE } from './ui.jsx';

// Phones only: a small bar above the bottom tab bar offering to add HNPeek to the home screen.
// Chrome on Android hands over its own install prompt; iPhone browsers have no such API, so "How"
// shows the two Share-sheet steps (worded for any browser: we don't know which one it is). Shown from the second visit, never inside the installed app,
// and never again after × or installing (localStorage.install).
let deferred = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; dispatchEvent(new Event('hnpeek-installable')); });
addEventListener('appinstalled', () => { localStorage.install = 'done'; });
if (!sessionStorage.counted) { sessionStorage.counted = '1'; localStorage.visits = String((+localStorage.visits || 0) + 1); }

const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iphone = () => /iP(hone|od|ad)/.test(navigator.userAgent);

export default function InstallBar() {
  const [can, setCan] = useState(!!deferred);
  const [how, setHow] = useState(false);
  const [gone, setGone] = useState(!!localStorage.install);
  useEffect(() => {
    const on = () => setCan(true);
    addEventListener('hnpeek-installable', on);
    return () => removeEventListener('hnpeek-installable', on);
  }, []);
  if (gone || standalone() || +localStorage.visits < 2 || !matchMedia('(max-width: 700px)').matches || !(can || iphone())) return null;

  const close = () => { localStorage.install = 'dismissed'; setGone(true); };
  const install = async () => {
    if (!can) return setHow(true);
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    if (outcome === 'accepted') { localStorage.install = 'done'; setGone(true); } else setCan(false);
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
