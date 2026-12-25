// The top bar logo's holiday looks, drawn around its 32x32 square. By the reader's own calendar, every year:
// 15 to 30 December one of three at random on each load, 31 December to 2 January a party hat.
// No <circle> in here: the logo's pupils are found by counting circles (watch in ui.jsx, "git pull?" in style.css).
const XMAS = ['santa', 'reindeer', 'snow'];
export const lookOf = (d, random) => {
  const day = (d.getMonth() + 1) * 100 + d.getDate();
  return day >= 1231 || day <= 102 ? 'party' : day >= 1215 ? XMAS[Math.floor(random * XMAS.length)] : undefined;
};

const EDGE = { stroke: '#121211', strokeOpacity: .22, strokeWidth: .7 };
export const BEHIND = {
  reindeer: <path d="M9 2C8-3 6-6 2.5-9M7.4-3.2C4.6-3 2-3.6 0-5.4M5.8-6C6.6-8 6.8-9.6 6.6-11.6M23 2c1-5 3-8 6.5-11M24.6-3.2c2.8.2 5.4-.4 7.4-2.2M26.2-6c-.8-2-1-3.6-.8-5.6" fill="none" stroke="#A06A3C" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />,
};
export const FRONT = {
  santa: (
    <g transform="rotate(-7 16 2)">
      <path d="M5.5 2C6.5-7 12.5-14 20-13.2c6 .6 9.6 5.4 10.6 11-2.4-2.4-4.6-3.4-6.6-3.2C25.6-3 26.4-.4 26.5 2z" fill="#D3222A" />
      <ellipse cx="30.8" cy="-1" rx="3.1" ry="3.1" fill="#fff" {...EDGE} />
      <rect x="2.6" y="-1.6" width="26.8" height="6.4" rx="3.2" fill="#fff" {...EDGE} />
    </g>
  ),
  reindeer: (
    <g>
      <ellipse cx="16.6" cy="24.2" rx="3.3" ry="2.9" fill="#D3222A" />
      <ellipse cx="15.6" cy="23.2" rx=".9" ry=".7" fill="#fff" fillOpacity=".75" />
    </g>
  ),
  snow: (
    <g>
      <path d="M-.8 7.5C-1.8 1.5 2-2 7-1.8 10-4.6 15-4.4 17.5-2.2 21-4 26-3.4 28-1c4 .4 5.6 4 4.8 8.2-.6 2-3 2-3.6 0-.4-1.6-2.6-1.6-3 0-.6 3-4 3-4.6 0-.4-1.8-3-1.8-3.4 0-.4 1.6-3 1.6-3.4 0-.6-2-3.4-2-4 0-.6 3.6-4.4 3.6-5 .4-.4-1.4-2-1.4-2.4 0-.6 1.8-3.6 1.8-4.2-.1z" fill="#fff" {...EDGE} strokeOpacity=".32" />
      {[[-5, 6], [37, 0], [36, 16]].map(([x, y]) => <ellipse key={x} className="flake" cx={x} cy={y} rx="1.5" ry="1.5" fill="#A9C4DB" />)}
    </g>
  ),
  party: (
    <g transform="rotate(9 16 2)">
      <path d="M8 3.6 16-14l8 17.6q-8 2.8-16 0z" fill="#FFD45C" />
      <path d="M13.5-8.5 18.5-8.5 20.3-4.5 11.7-4.5zM10.2-1.2h11.6l1.4 3.1H8.8z" fill="#D3222A" />
      <ellipse cx="16" cy="-14.5" rx="2.9" ry="2.9" fill="#fff" {...EDGE} />
    </g>
  ),
};
