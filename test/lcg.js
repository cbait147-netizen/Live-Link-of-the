/* One seeded random for the tests that need a repeatable tape or repeatable dice.
   The shim draws its faces, its prices and its crits from Math.random, so a
   suite that pins the window's dice to this generator steps the same way on
   every run without changing a single threshold. */

function LCG(seed) {
  let z = seed >>> 0;
  return () => {
    z = (Math.imul(z, 1664525) + 1013904223) >>> 0;
    return z / 4294967296;
  };
}

/* Swap a window's dice for a seeded stream while fn runs, then put the real ones
   back, whatever fn does. */
async function withSeed(win, seed, fn) {
  const real = win.Math.random;
  win.Math.random = LCG(seed);
  try {
    return await fn();
  } finally {
    win.Math.random = real;
  }
}

module.exports = { LCG, withSeed };
