// Rewind's stickers: they replace the timeline dot on a few big moments, by story id. Drawn by hand, no company logos.
// Keep it to a handful, never two in a year. Deaths get a quiet tribute, no eyes; every election gets the same badge.
const Peek = ({ x = 32, y, r, look: [dx, dy] }) => [-1, 1].map((side) => (
  <g key={side} transform={`translate(${x + side * r * 1.03} ${y})`}>
    <circle r={r} fill="#fff" /><circle cx={dx} cy={dy} r={r * 0.48} fill="#121211" />
  </g>
));

const star = 'm0-5 1.2 3.4 3.6.1-2.9 2.2 1 3.5L0 2.2l-2.9 2 1-3.5-2.9-2.2 3.6-.1z';
// The flag as a round campaign badge
const VOTE = (
  <>
    <circle cx="32" cy="32" r="28" fill="#fff" /><path d="M4 32a28 28 0 0 1 56 0z" fill="#2B4C9B" />
    <path d="M4.3 36h55.4a28 28 0 0 1-3 9H7.3a28 28 0 0 1-3-9zM12 51.5h40a28 28 0 0 1-40 0z" fill="#D23B3B" />
    {[[15, 24], [32, 14], [49, 24]].map(([x, y]) => <path key={x} d={star} transform={`translate(${x} ${y}) scale(1.15)`} fill="#fff" />)}
  </>
);

export const STICKERS = {
  // Dropbox, "Throw away your USB drive": the drive takes it badly
  8863: [7, (
    <>
      <rect x="23" y="5" width="18" height="16" rx="2.5" fill="#C4CAD2" /><path d="M27 10h3.6v4.6H27zM33.4 10H37v4.6h-3.6z" fill="#5B6470" />
      <rect x="16" y="19" width="32" height="40" rx="8" fill="#3E63C9" />
      <Peek y={35} r={6.6} look={[0, 2.8]} />
      <path d="M27.5 50q4.5-4.6 9 0" fill="none" stroke="#121211" strokeWidth="2.4" strokeLinecap="round" />
    </>
  )],
  // Steve Jobs: an old computer saying hello
  3078128: [-5, (
    <>
      <rect x="10" y="4" width="44" height="50" rx="6" fill="#E6DCC3" /><path d="M14 54h36v5H14z" fill="#C9BD9F" />
      <rect x="15" y="9" width="34" height="27" rx="4" fill="#1D2A38" /><path d="M33 45h15" stroke="#8F8468" strokeWidth="3" strokeLinecap="round" />
      <path d="M18 28C21 25 24.5 17 22.5 14.5 20.5 13 20 22 20 28 20.5 23.5 24 21 24 24 24 26 23.5 28 25 28 27 28 29.5 24 28 22.5 26.3 21.5 25.5 28 28.5 28 31 28 34 16.5 32 14.5 30 13.5 29.8 28 32.5 28 35 28 38 16.5 36 14.5 34 13.5 33.8 28 36.5 28 38.5 28 38.3 22 41 22 44.5 22 44 28 41 28 38.5 28 38.8 23 42 23.5L45.5 23" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  )],
  // Show HN: This up votes itself
  3742902: [6, <><path d="M32 9.5 57 52H7z" fill="#FF6600" stroke="#FF6600" strokeWidth="9" strokeLinejoin="round" /><Peek y={39} r={8} look={[0, -3.4]} /></>],
  // 2048
  7373566: [-6, <><rect x="6" y="6" width="52" height="52" rx="9" fill="#EDC22E" /><text x="32" y="39.5" textAnchor="middle" fontWeight="800" fontSize="20" letterSpacing="-.6" fill="#fff">2048</text></>],
  12907201: [6, VOTE], // US election, 2016
  // The first image of a black hole
  19624226: [8, (
    <>
      <radialGradient id="stk-hole"><stop offset=".5" stopColor="#FFD9A0" /><stop offset=".7" stopColor="#FF7A1A" /><stop offset="1" stopColor="#7A2400" /></radialGradient>
      <circle cx="32" cy="32" r="28" fill="url(#stk-hole)" /><circle cx="32" cy="31" r="16.5" fill="#121211" />
      <Peek y={31} r={6.4} look={[1.8, 0]} />
    </>
  )],
  25015967: [-6, VOTE], // US election, 2020
  // ChatGPT
  33804874: [-7, <><path d="M17 8h30a11 11 0 0 1 11 11v18a11 11 0 0 1-11 11H31L18.5 58.5V48H17A11 11 0 0 1 6 37V19A11 11 0 0 1 17 8z" fill="#12A37F" /><Peek y={28} r={8.4} look={[2.4, -2.2]} /></>],
  // Bram Moolenaar, who made Vim: saved, and out
  37011324: [5, <><rect x="4" y="12" width="56" height="40" rx="8" fill="#121211" /><text x="31" y="40" textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fontSize="23" letterSpacing="-1" fill="#5BD67F">:wq</text></>],
  // CrowdStrike: the blue screen
  41002195: [6, (
    <>
      <path d="M24 46h16v9H24z" fill="#9AA3AE" /><rect x="17" y="53" width="30" height="5" rx="2.5" fill="#C4CAD2" />
      <rect x="4" y="9" width="56" height="39" rx="6" fill="#2B2F36" /><rect x="8" y="13" width="48" height="31" rx="3" fill="#0A78D6" />
      <circle cx="25" cy="24" r="2.6" fill="#fff" /><circle cx="25" cy="34" r="2.6" fill="#fff" />
      <path d="M39 20q-7 9 0 18" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" />
    </>
  )],
};

export default function Sticker({ id }) {
  if (!STICKERS[id]) return null;
  const [tilt, art] = STICKERS[id];
  return <svg className="stk" viewBox="0 0 64 64" style={{ rotate: `${tilt}deg` }} aria-hidden="true">{art}</svg>;
}
