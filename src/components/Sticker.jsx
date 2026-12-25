// Rewind's stickers, by story id: one a year, on the year's drawer and on its thread (Cabinet.jsx). Drawn by hand, no company logos.
// Deaths get a quiet tribute, no eyes; every election gets the same badge.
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
  // Startup Ideas We'd Like to Fund: a bright idea
  250704: [-8, <><path d="M32 4a21 21 0 0 1 12 38c-2 2-2 4-2 6H22c0-2 0-4-2-6A21 21 0 0 1 32 4z" fill="#F5C52B" /><rect x="22" y="48" width="20" height="5" rx="2.5" fill="#8B929B" /><rect x="25" y="54.5" width="14" height="5" rx="2.5" fill="#5B6470" /><Peek y={25} r={7.2} look={[1, -3]} /></>],
  // The Go Programming Language, "Doubt it will be successful, no beards": here is one
  934142: [5, <><circle cx="32" cy="27" r="21" fill="#F0BE93" /><path d="M10 26c2 5 5 8 9 8 5 0 8-4 13-4s8 4 13 4c4 0 7-3 9-8 3 18-7 35-22 35S7 44 10 26z" fill="#6B4024" /><path d="M27 41q5 4.5 10 0" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /><Peek y={22} r={6.6} look={[1.8, 0]} /></>],
  // Firesheep
  1827928: [-5, <><path d="M22 46v11M42 46v11" stroke="#121211" strokeWidth="5" strokeLinecap="round" />{[[17, 30, 11], [28, 20, 12], [43, 22, 12], [49, 34, 10], [36, 40, 13], [21, 40, 10]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#F2E9D8" />)}<path d="M32 3c1 5 7 7 5 13-1 4-9 4-10 0-1-3 1-4 1-7 2 1 3 3 3 4 1-3 0-6 1-10z" fill="#FF6600" /><ellipse cx="32" cy="33" rx="13" ry="11" fill="#2B2A28" /><Peek y={31} r={5.4} look={[-1.4, .6]} /></>],
  // Hyperloop: the pod in its tube
  6201586: [-6, <><rect x="3" y="17" width="58" height="30" rx="15" fill="#A9C3D6" /><rect x="11" y="21" width="44" height="22" rx="11" fill="#fff" /><path d="M44 21a11 11 0 0 1 0 22c-5-6-5-16 0-22z" fill="#D23B3B" /><path d="M14 53h9M41 53h9" stroke="#5B6470" strokeWidth="5" strokeLinecap="round" /><circle cx="22" cy="32" r="6" fill="#DDE6EC" /><circle cx="35" cy="32" r="6" fill="#DDE6EC" /><circle cx="24" cy="32" r="2.9" fill="#121211" /><circle cx="37" cy="32" r="2.9" fill="#121211" /></>],
  // Announcing Rust 1.0: a rusty nut
  9551937: [9, <><path d="M32 4 56 18v28L32 60 8 46V18z" fill="#B7532A" /><path d="M32 4 56 18v7L32 11 8 25v-7z" fill="#D97A45" /><circle cx="32" cy="33" r="16" fill="#5E2A15" /><Peek y={33} r={7} look={[0, 2.6]} /></>],
  // Is S3 down?: a poorly cloud
  13755673: [-4, <><path d="M17 50a13 13 0 0 1-1-26 17 17 0 0 1 32-3 14.5 14.5 0 0 1-1 29z" fill="#8FB4DE" /><Peek y={33} r={6.6} look={[0, 2.8]} /><path d="M27 46q5-4 10 0" fill="none" stroke="#121211" strokeWidth="2.4" strokeLinecap="round" /><g transform="rotate(28 47 18)"><rect x="35" y="13.5" width="24" height="9" rx="4.5" fill="#F0BE93" /><rect x="43" y="13.5" width="8" height="9" fill="#DDA173" /></g></>],
  // Falcon Heavy
  16319505: [14, <><path d="M26 50h12l-6 13z" fill="#FF6600" /><path d="M13 52h7l-3.5 9zM44 52h7l-3.5 9z" fill="#F5C52B" /><path d="M12 24q4.5-9 9 0v28h-9zM43 24q4.5-9 9 0v28h-9z" fill="#C4CAD2" /><path d="M22 18Q32-6 42 18v33H22z" fill="#F4F4F0" /><path d="M22 41h20v5H22z" fill="#2B2F36" /><Peek y={24} r={4.7} look={[0, -1.9]} /></>],
  // "They introduce kernel bugs on purpose"
  26887670: [-10, <><path d="M12 26 4 20M10 37H2M13 47l-7 7M52 26l8-6M54 37h8M51 47l7 7M26 10l-5-7M38 10l5-7" stroke="#121211" strokeWidth="3.4" strokeLinecap="round" /><ellipse cx="32" cy="38" rx="21" ry="22" fill="#D23B3B" /><path d="M32 24v36" stroke="#121211" strokeWidth="3" />{[[20, 39], [44, 39], [23, 51], [41, 51]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.6" fill="#121211" />)}<path d="M15 24a17.5 15 0 0 1 34 0q-17 8-34 0z" fill="#121211" /><Peek y={18} r={5.6} look={[1, 1.6]} /></>],
  // An open-source laptop, made from scratch
  42797260: [5, <><rect x="9" y="9" width="46" height="34" rx="5" fill="#3E6B57" /><rect x="13" y="13" width="38" height="26" rx="2.5" fill="#14241D" /><Peek y={26} r={7} look={[2.2, 0]} /><path d="M5 45h54l3 8a3 3 0 0 1-3 4H5a3 3 0 0 1-3-4z" fill="#C4CAD2" /><path d="M25 50h14" stroke="#8B929B" strokeWidth="3" strokeLinecap="round" /></>],
  // HN is for conversation between humans
  47340079: [-5, <><path d="M12 6h24a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8H20l-9 8v-8.200A8 8 0 0 1 4 26V14a8 8 0 0 1 8-8z" fill="#FF6600" /><path d="M30 26h22a8 8 0 0 1 8 8v11a8 8 0 0 1-7 8v8l-9-8H30a8 8 0 0 1-8-8V34a8 8 0 0 1 8-8z" fill="#2B2A28" /><Peek x={24} y={17} r={5.2} look={[1.5, 1.5]} /><Peek x={41} y={39} r={5.2} look={[-1.5, -1.5]} /></>],
};

export default function Sticker({ id }) {
  if (!STICKERS[id]) return null;
  const [tilt, art] = STICKERS[id];
  return <svg className="stk" viewBox="0 0 64 64" style={{ rotate: `${tilt}deg` }} aria-hidden="true">{art}</svg>;
}
