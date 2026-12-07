// Local randomness for the Free-Play Floor ONLY.
//
// The hash/word-based engines (Roulette, Mines, Plinko, Slots) derive their
// outcome from a supplied hash or VRF word. On the real-money pages that
// input comes from the chain; on this floor it comes from here — the
// browser's own randomness, generated at play time. Play chips only:
// nothing here is wagered, settled, or verifiable, and this helper must
// never be used to decide a real outcome.

/** Hex string of `bytes` random bytes (default 32). */
export function randomHash(bytes = 32): string {
  const buf = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < buf.length; i++) buf[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** A random 256-bit word, for engines that derive reels from a word. */
export function randomWord(): bigint {
  return BigInt(`0x${randomHash(32)}`);
}
