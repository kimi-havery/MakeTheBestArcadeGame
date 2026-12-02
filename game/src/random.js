// A tiny seeded random generator (mulberry32) so a screenshot scene staged
// from a seed always plays out the same way. Game logic never calls
// Math.random: every roll goes through one of these, which keeps the
// deterministic ?shot= scenes reproducible.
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

/** Roll a float in [min, max). */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one entry of an array at random. */
export function pick(rng, array) {
  return array[Math.floor(rng() * array.length)];
}

/** Roll an integer in [min, max]. */
export function int(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
