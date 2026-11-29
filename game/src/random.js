// Ember Clash — tiny deterministic RNG (mulberry32) so staged screenshot
// scenes and CPU behaviour replay the same way every time.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one of `choices` with the seeded RNG. */
export function pick(rng, choices) {
  return choices[Math.floor(rng() * choices.length)];
}
