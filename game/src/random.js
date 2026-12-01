// A tiny seeded generator so one seed always replays the same game.
// Mulberry32: small, fast, and good enough for spawn and drift randomness.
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

// Roll a value inside [min, max) from a generator.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one element of an array with a generator.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

// A stable 0..1 wobble for drifting motion, driven by absolute time.
export function sway(time, phase, speed) {
  return Math.sin(time * speed + phase);
}
