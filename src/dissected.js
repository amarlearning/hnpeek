// Dissected: precomputed AI output. HN picks the threads: the top BEST_TOP of /beststories
// (a ~48h window; ~4 new a day, all 786+ points and 338+ comments when measured 2026-12-20).
// Each teardown is stored once in D1 and redone only when the thread grows past REDO.
export const BEST_TOP = 10;
export const MIN_COMMENTS = 100;                 // skip quiet threads: nothing to dissect
export const REDO = { factor: 1.5, added: 100, max: 1 }; // >=1.5x and +100 comments, at most once

// Does a stored teardown need redoing? comments: now; row: { comments, regen } from D1.
export const needsRedo = (comments, row) =>
  row.regen < REDO.max && comments >= row.comments * REDO.factor && comments - row.comments >= REDO.added;
export const DISSECTED = [
  { id: 50957123, label: 'Cockroach closed', title: 'New versions of CockroachDB are going to be closed source', slides: [
    ['What it is', 'CockroachDB goes closed source', 'Future versions ship without public code. The company says open code became a security risk once AI made bug hunting cheap.'],
    ['The consensus', 'Nobody buys the security reason', 'Most read it as a business move, and note that decompiling makes closed code only slightly harder to study.'],
    ['Best pushback', 'Open code is the safer code', 'If anyone, outside LLMs included, can read it, more bugs get found and fixed.', 'glimshe'],
    ['The expert', 'Decompiled is nearly as good', 'Years of reverse engineering: decompiled output gets most of the original back, so the protection is shallow.', 'himata4113'],
    ['Nobody answered', 'Questions still open', 'Which AI risks, exactly?\nDoes it shrink the attack surface at all?\nWhat happens to existing open versions?'],
    ['Vibe check', 'Skeptical to angry', 'Dark humor throughout. No one defended the decision on its stated grounds.']
  ]},
  { id: 50948647, label: 'AI benchmarks', title: 'Lies, damned lies, and AI benchmarks', slides: [
    ['What it is', 'Benchmarks became an industry', 'The post argues AI benchmarks can’t be trusted now that a paid ecosystem has grown around them.'],
    ['The consensus', 'Don’t trust one leaderboard', 'Rankings rarely match day-to-day use, and labs look like they train for the test.'],
    ['Best pushback', 'Hard, not rigged', 'The flaws show measuring general intelligence is hard. Shared comparisons are still worth having.', 'jrflo'],
    ['The expert', 'The ceiling is close', 'Built their own benchmark: top models now pass most of it, so telling them apart keeps getting harder.', 'XCSme'],
    ['Vibe check', 'Skeptical, quietly curious', 'More shrugging than shouting.']
  ]},
  { id: 50958822, label: 'Rattle bugs', title: "Three bugs in Anthropic's verified Rattle parser", slides: [
    ['What it is', 'Bugs in a verified parser', 'modulovalue found three bugs in the parser of Rattle, a formally verified language.'],
    ['The consensus', 'Verifying software is messier than math', 'Specs are fuzzy and can be wrong. These bugs reject valid code, the safer way to fail.'],
    ['Best pushback', 'Not a real gotcha', 'The same gap exists for unit tests and all QA, and the README already flags the frontend as trusted.', 'vikramkr · pastel8739'],
    ['The expert', 'A creator shows up', 'Answered questions in the thread and asked for ideas on higher-level parser theorems.', 'sujayakar'],
    ['Vibe check', 'Technical, a little spicy', 'A few jabs about “verification theater”, mostly engaged.']
  ]},
  { id: 50975131, label: 'Canvas Browser', title: 'Show HN: A web browser for going down rabbit holes', slides: [
    ['What it is', 'Tabs, but on an infinite canvas', 'Pages open side by side on a zoomable board. Option+click a link and it lands next to its source.'],
    ['The consensus', 'People like the idea', 'Replies called it neat and a cool idea.'],
    ['Best pushback', 'Will it survive a real rabbit hole?', 'With many pages active, what happens to memory? Live or snapshotted?'],
    ['Vibe check', 'Curious, mildly skeptical', 'Warm reception, one real technical worry.']
  ]}
];
