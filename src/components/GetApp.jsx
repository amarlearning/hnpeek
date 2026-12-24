import { useEffect, useState } from 'react';
import { Icon, BACK, Logo, LINK, DOWN } from './ui.jsx';
import { useInstall, standalone } from './InstallBar.jsx';

const DESK_ICO = 'M3 4.5h18a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM8.5 20h7M12 16.5V20';
const PHONE_ICO = 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM10.5 17.5h3';
const INSTALL_DESK = 'M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM9 20h6M12 16v4M12 8v5M9.5 10.5 12 13l2.5-2.5';
const IOS_SHARE = 'M12 15V4M8.5 7.5 12 4l3.5 3.5M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7';
const PLUS_SQ = 'M12 8v8M8 12h8M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z';
const STAR = 'M12 4l2.3 4.7 5.2.8-3.8 3.6.9 5.2L12 15.8 7.4 18.3l.9-5.2-3.8-3.6 5.2-.8z';
const CHEV_L = 'M15 6l-6 6 6 6';
const CHEV_R = 'M9 6l6 6-6 6';

const detect = () => {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const ios = /iP(hone|od|ad)/.test(ua) || (/Macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const mac = /Macintosh/.test(ua) && !ios;
  const safari = mac && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua);
  const key = ios ? 'ios' : android ? 'android' : safari ? 'safari' : 'chrome';
  return { ios, android, mac, safari, mobile: ios || android, key };
};

const TAB_MAP = {
  chrome: ['chrome', 'Chrome / Edge', DESK_ICO],
  safari: ['safari', 'Safari (Mac)', DESK_ICO],
  ios: ['ios', 'iPhone & iPad', PHONE_ICO],
  android: ['android', 'Android', PHONE_ICO],
};
const tabsFor = (key) => ({
  ios: ['ios', 'android', 'chrome', 'safari'],
  android: ['android', 'ios', 'chrome', 'safari'],
  safari: ['safari', 'chrome', 'ios', 'android'],
  chrome: ['chrome', 'safari', 'ios', 'android'],
}[key] || ['chrome', 'safari', 'ios', 'android']).map((k) => TAB_MAP[k]);

// Miniature UI illustrations showing the exact browser toolbar or menu item to look for.
const CUE = {
  bar: (
    <div className="ga-ui ga-ui-bar" aria-hidden="true">
      <span className="ga-ui-dots"><i /><i /><i /></span>
      <span className="ga-ui-omnibox">
        <span className="ga-ui-url">hnpeek.com</span>
        <span className="ga-ui-spot"><Icon d={INSTALL_DESK} /></span>
        <Icon d={STAR} />
      </span>
    </div>
  ),
  menu: (
    <div className="ga-ui ga-ui-menu" aria-hidden="true">
      <div className="ga-ui-pop">
        <span>New tab</span>
        <span className="ga-ui-sub">Cast, save, and share <em>›</em></span>
        <span className="ga-ui-active ga-ui-nested"><Icon d={INSTALL_DESK} />Install HNPeek…</span>
      </div>
    </div>
  ),
  macfile: (
    <div className="ga-ui ga-ui-mac" aria-hidden="true">
      <div className="ga-ui-menubar">
        <span>Safari</span>
        <span className="ga-ui-mb-on">File</span>
        <span>Edit</span>
        <span>View</span>
      </div>
      <div className="ga-ui-pop ga-ui-mac-pop">
        <span>New Window</span>
        <span className="ga-ui-active">Add to Dock…</span>
        <span className="ga-ui-sub">Share <em>›</em></span>
      </div>
    </div>
  ),
  dock: (
    <div className="ga-ui ga-ui-dock" aria-hidden="true">
      <span className="ga-dock-bar">
        <i /><i />
        <span className="ga-dock-app"><Logo /><em /></span>
        <i /><i />
      </span>
    </div>
  ),
  open: (
    <div className="ga-ui ga-ui-iosbar" aria-hidden="true">
      <span className="ga-ui-url">hnpeek.com</span>
    </div>
  ),
  iosshare: (
    <div className="ga-ui ga-ui-toolbar" aria-hidden="true">
      <span><Icon d={CHEV_L} /></span>
      <span><Icon d={CHEV_R} /></span>
      <span className="ga-ui-spot"><Icon d={IOS_SHARE} /></span>
      <span><Icon d="M4 6h16M4 12h16M4 18h10" /></span>
      <span><Icon d="M8 8h10v10H8zM5 15V5h10" /></span>
    </div>
  ),
  iosadd: (
    <div className="ga-ui ga-ui-sheet" aria-hidden="true">
      <div className="ga-sheet-top"><Logo /><span><b>HNPeek</b><small>hnpeek.com</small></span></div>
      <div className="ga-ui-active"><Icon d={PLUS_SQ} />Add to Home Screen</div>
    </div>
  ),
  dots: (
    <div className="ga-ui ga-ui-androidbar" aria-hidden="true">
      <span className="ga-ui-url">hnpeek.com</span>
      <span className="ga-tab-sq">1</span>
      <span className="ga-ui-spot"><Icon d="M12 6h.01M12 12h.01M12 18h.01" /></span>
    </div>
  ),
  androidadd: (
    <div className="ga-ui ga-ui-menu" aria-hidden="true">
      <div className="ga-ui-pop">
        <span>Share…</span>
        <span>Find in page</span>
        <span className="ga-ui-active"><Icon d={DOWN} />Install app</span>
      </div>
    </div>
  ),
};

const K = ({ children }) => <kbd className="ga-key">{children}</kbd>;

const GUIDES = {
  chrome: [
    ['1', 'bar', 'Click the install icon in your address bar', 'Look at the right side of the address bar in Chrome, Edge, Brave, or Arc.'],
    ['2', 'menu', 'Or install from the three-dot menu', <>In Chrome, open <K>Cast, save, and share</K> then <K>Install HNPeek</K>. In Edge, open <K>Apps</K> then <K>Install HNPeek</K>. If it is already installed, Chrome shows <K>Open in HNPeek</K> instead.</>],
  ],
  safari: [
    ['1', 'macfile', 'Open File, then Add to Dock', <>In Safari on macOS Sonoma or newer, open <K>File</K> or click <K>Share</K>, then pick <K>Add to Dock</K>.</>],
    ['2', 'dock', 'Confirm to pin HNPeek', <>Click <K>Add</K>. HNPeek will sit in your Dock and open in its own window.</>],
  ],
  ios: [
    ['1', 'open', 'Open hnpeek.com on your phone', 'Safari works best, and Chrome or other iOS browsers work the same way.'],
    ['2', 'iosshare', 'Tap the Share button', <>Look for <K>Share</K> (the square with an arrow pointing up) in your browser toolbar.</>],
    ['3', 'iosadd', 'Tap Add to Home Screen', <>Scroll down in the share sheet, tap <K>Add to Home Screen</K>, then tap <K>Add</K>.</>],
  ],
  android: [
    ['1', 'dots', 'Open the browser menu', <>Visit hnpeek.com in Chrome, Edge, or Brave and tap the <K>⋮</K> menu in the top corner.</>],
    ['2', 'androidadd', 'Tap Install app', <>Choose <K>Install app</K> (or <K>Add to Home screen</K>) and confirm.</>],
  ],
};

// /install: compact platform switcher at top, with the installation steps as the hero.
export default function GetApp({ onBack }) {
  const [can, ask] = useInstall();
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const d = detect();
  const [tab, setTab] = useState(d.key);
  const isApp = standalone();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Get the app · HNPeek';
    return () => { document.title = 'HNPeek'; };
  }, []);

  const installNow = async () => {
    if (await ask()) setDone(true);
  };

  const copyLink = () => {
    navigator.clipboard?.writeText('https://hnpeek.com').then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  const showDirect = can && !isApp && !done && ((tab === 'chrome' && !d.mobile) || (tab === 'android' && d.android));
  const isMobileTab = tab === 'ios' || tab === 'android';

  return (
    <section className="about ga-page">
      <div className="disc-top">
        <button type="button" className="x" aria-label="Back" onClick={onBack}><Icon d={BACK} /></button>
        <span className="disc-title">Get the app</span>
      </div>

      <div className="about-hero">
        <Logo />
        <div className="about-hero-copy">
          <h1>HNPeek for desktop and mobile</h1>
          <p>HNPeek is not on the App Store or Google Play. You install it straight from your browser onto your computer or phone as a web app.</p>
          <div className="ga-avail">
            <span><Icon d={DESK_ICO} />Desktop: Mac, Windows, Linux</span>
            <span><Icon d={PHONE_ICO} />Mobile: iPhone, iPad, Android</span>
          </div>
        </div>
      </div>

      <div className="about-body ga-body">
        {(isApp || done) && (
          <div className="ga-installed" role="status">
            <b>{done ? 'HNPeek is installed.' : 'You are already in the app.'}</b>
            <span>Pick another device below if you want it there too.</span>
          </div>
        )}

        <div className="ga-bar">
          <div className="ga-tabs" role="tablist" aria-label="Choose device">
            {tabsFor(d.key).map(([k, label, ico]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
                <Icon d={ico} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {showDirect && (
          <div className="ga-direct">
            <div>
              <b>Ready to install</b>
              <p>Your browser can add HNPeek in one click.</p>
            </div>
            <button type="button" className="ga-btn" onClick={installNow}><Icon d={DOWN} />Install app</button>
          </div>
        )}

        <ol className="ga-steps">
          {GUIDES[tab].map(([num, cue, title, desc]) => (
            <li className="ga-step" key={num}>
              <span className="ga-step-n">{num}</span>
              <div className="ga-step-body">
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
              {CUE[cue]}
            </li>
          ))}
        </ol>

        {isMobileTab && !d.mobile && (
          <div className="ga-copy">
            <span>Need the link on your phone? Open <b>hnpeek.com</b></span>
            <button type="button" className="btn" onClick={copyLink}><Icon d={LINK} />{copied ? 'Copied' : 'Copy link'}</button>
          </div>
        )}
      </div>
    </section>
  );
}
