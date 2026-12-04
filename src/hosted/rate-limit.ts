export class TokenRateLimiter {
  private readonly hits = new Map<string, number[]>();
  private nextPrune = 0;

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = () => Date.now(),
    private readonly maxKeys = 10_000,
  ) {
    if (![limit, windowMs, maxKeys].every((value) => Number.isSafeInteger(value) && value > 0)) {
      throw new Error("Rate limit, window and key capacity must be positive integers.");
    }
  }

  allow(key: string): boolean {
    const now = this.now();
    const cutoff = now - this.windowMs;
    if (now >= this.nextPrune || this.hits.size >= this.maxKeys) {
      for (const [entry, stamps] of this.hits) {
        if ((stamps.at(-1) ?? 0) <= cutoff) this.hits.delete(entry);
      }
      this.nextPrune = now + this.windowMs;
    }
    if (!this.hits.has(key) && this.hits.size >= this.maxKeys) return false;
    const previous = this.hits.get(key) ?? [];
    const recent = previous.filter((stamp) => stamp > cutoff);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }
}
