import { useEffect, useState } from 'react';
import { Icon, BACK, Face, State } from './ui.jsx';
import { findThread, sharedFrom } from '../hn.js';
import { track } from '../track.js';

// /share: what the installed app opens when a link is shared to it (share_target and web+hn: in the manifest).
// Goes straight on to the link's thread; stays only when there is none.
export default function Shared({ onFound, onBack }) {
  const [link] = useState(() => sharedFrom(location.search));
  const [state, setState] = useState('looking');
  const look = () => {
    setState('looking');
    findThread(link).then((t) => { track('Link shared to HNPeek', { found: t ? 'yes' : 'no' }); return t; }).then((t) => (t ? onFound(t.id, t.focus) : setState('none')), () => setState('failed'));
  };
  useEffect(look, []);
  return (
    <section className="disc">
      <div className="disc-top">
        <button type="button" className="x" aria-label="Back" onClick={onBack}><Icon d={BACK} /></button>
        <h1>Shared link</h1>
      </div>
      {state === 'looking' && <State title={<><Face mood="intrigued" />Finding the thread…</>} />}
      {state === 'failed' && <State title="Couldn’t reach Hacker News"><button type="button" className="btn" onClick={look}>Try again</button></State>}
      {state === 'none' && (link.url
        ? <State title={<><Face mood="sad" />Not on Hacker News yet</>}><span>Nobody has posted this link.</span><a className="btn" href={`https://news.ycombinator.com/submitlink?${new URLSearchParams({ u: link.url, t: link.title })}`} target="_blank" rel="noopener">Post it on HN ↗</a></State>
        : <State title={<><Face mood="sad" />{link.id ? 'This story isn’t here' : 'No link in there'}</>}><span>Share an article or a Hacker News thread to open its comments.</span></State>)}
    </section>
  );
}
