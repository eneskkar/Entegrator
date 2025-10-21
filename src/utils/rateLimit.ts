type Bucket = { capacity: number; tokens: number; refillMs: number; lastRefill: number };
const buckets = new Map<string, Bucket>();

function getBucket(key: string, capacity: number, refillMs: number): Bucket {
  let b = buckets.get(key);
  if (!b) { b = { capacity, tokens: capacity, refillMs, lastRefill: Date.now() }; buckets.set(key, b); }
  // refill
  const now = Date.now();
  const elapsed = now - b.lastRefill;
  if (elapsed >= b.refillMs) {
    const n = Math.floor(elapsed / b.refillMs);
    b.tokens = Math.min(b.capacity, b.tokens + n);
    b.lastRefill = now;
  }
  return b;
}

/** Kanal için rate limit uygula. Örn: 5 r/s için (cap=5, refillMs=1000). */
export async function withRateLimit<T>(channel: string, fn: () => Promise<T>, cap = 5, refillMs = 1000): Promise<T> {
  const key = `rl:${channel}`;
  const b = getBucket(key, cap, refillMs);
  while (b.tokens <= 0) {
    await new Promise(r => setTimeout(r, 100)); // kısa bekleme
    getBucket(key, cap, refillMs);
  }
  b.tokens -= 1;
  return fn();
}
