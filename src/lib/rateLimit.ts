export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  backend: "memory" | "distributed";
  error?: string;
}

export interface RateLimitProvider {
  readonly backendName: "memory" | "distributed";
  consume(key: string, limit: number, windowMs: number): RateLimitResult;
}

export class InMemoryRateLimitProvider implements RateLimitProvider {
  readonly backendName = "memory" as const;
  private buckets = new Map<string, { count: number; resetAt: number }>();

  consume(key: string, limit: number, windowMs: number): RateLimitResult {
    const now = Date.now();
    const bucket = this.buckets.get(key);

    if (!bucket || now > bucket.resetAt) {
      const next = { count: 1, resetAt: now + windowMs };
      this.buckets.set(key, next);
      return {
        allowed: true,
        remaining: Math.max(0, limit - 1),
        resetAt: next.resetAt,
        backend: "memory",
      };
    }

    if (bucket.count >= limit) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: bucket.resetAt,
        backend: "memory",
      };
    }

    bucket.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, limit - bucket.count),
      resetAt: bucket.resetAt,
      backend: "memory",
    };
  }

  clear(): void {
    this.buckets.clear();
  }
}

/**
 * Fail-closed stub when RATE_LIMIT_BACKEND=distributed is requested without an external adapter.
 */
export class UnconfiguredDistributedRateLimitProvider implements RateLimitProvider {
  readonly backendName = "distributed" as const;

  consume(_key: string, _limit: number, _windowMs: number): RateLimitResult {
    return {
      allowed: false,
      remaining: 0,
      resetAt: Date.now() + 60_000,
      backend: "distributed",
      error: "Distributed rate-limit backend is not configured.",
    };
  }
}

const defaultMemoryProvider = new InMemoryRateLimitProvider();
const unconfiguredDistributedProvider = new UnconfiguredDistributedRateLimitProvider();

export function getRateLimitProvider(): RateLimitProvider {
  if (process.env.RATE_LIMIT_BACKEND === "distributed") {
    return unconfiguredDistributedProvider;
  }
  return defaultMemoryProvider;
}
