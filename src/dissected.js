// Dissected: precomputed AI output. HN picks the threads: the top BEST_TOP of /beststories
// (a ~48h window; ~4 new a day, all 786+ points and 338+ comments when measured 2026-12-20).
// Each teardown is written once (Claude API), stored in D1, and never redone.
// The feed lists them newest dissection first, 10 at a time.
export const BEST_TOP = 10;
export const MIN_COMMENTS = 100; // skip quiet threads: nothing to dissect
export const FIRST_ID = 50957517; // the oldest story ever dissected: older threads have no teardown to ask for
