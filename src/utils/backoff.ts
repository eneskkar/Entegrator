export function computeNextRunAt(attempts: number, baseMs = 3000, factor = 3, maxMs = 10 * 60 * 1000, jitter = 0.2) {
  // attempts: 1 -> base, 2 -> base*factor, 3 -> base*factor^2 ...
  const expo = Math.min(baseMs * Math.pow(factor, Math.max(0, attempts - 1)), maxMs);
  const rand = 1 + (Math.random() * 2 - 1) * jitter; // ±jitter
  const delay = Math.floor(expo * rand);
  return new Date(Date.now() + delay);
}
