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
  consumeAsync?(key: string, limit: number, windowMs: number): Promise<RateLimitResult>;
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
 * Distributed Redis REST rate-limit adapter (Upstash-compatible).
 * Uses atomic INCR + PEXPIRE pipeline and fails closed on network/backend errors.
 */
export class UpstashRedisRestRateLimitProvider implements RateLimitProvider {
  readonly backendName = "distributed" as const;

  constructor(
    private readonly restUrl: string,
    private readonly restToken: string,
    private readonly fetchImpl: typeof fetch = fetch
  ) {}

  consume(): RateLimitResult {
    return {
      allowed: false,
      remaining: 0,
      resetAt: Date.now() + 60_000,
      backend: "distributed",
      error: "Use consumeAsync for distributed Redis rate limiting.",
    };
  }

  async consumeAsync(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    const redisKey = `rl:${key}`;
    const now = Date.now();
    try {
      const res = await this.fetchImpl(`${this.restUrl.replace(/\/+$/, "")}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.restToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", redisKey],
          ["PTTL", redisKey],
        ]),
      });

      if (!res.ok) {
        return {
          allowed: false,
          remaining: 0,
          resetAt: now + windowMs,
          backend: "distributed",
          error: `Distributed rate-limit backend returned HTTP ${res.status}.`,
        };
      }

      const data = (await res.json()) as Array<{ result?: number; error?: string }>;
      const count = Number(data?.[0]?.result ?? 0);
      let pttl = Number(data?.[1]?.result ?? -1);

      if (count === 1 || pttl < 0) {
        await this.fetchImpl(`${this.restUrl.replace(/\/+$/, "")}/pexpire/${encodeURIComponent(redisKey)}/${windowMs}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${this.restToken}` },
        });
        pttl = windowMs;
      }

      const resetAt = now + Math.max(0, pttl);
      if (count > limit) {
        return {
          allowed: false,
          remaining: 0,
          resetAt,
          backend: "distributed",
        };
      }

      return {
        allowed: true,
        remaining: Math.max(0, limit - count),
        resetAt,
        backend: "distributed",
      };
    } catch {
      return {
        allowed: false,
        remaining: 0,
        resetAt: now + windowMs,
        backend: "distributed",
        error: "Distributed rate-limit backend unreachable (fail-closed).",
      };
    }
  }
}

/**
 * Fail-closed stub when RATE_LIMIT_BACKEND=distributed is requested without an external adapter.
 */
export class UnconfiguredDistributedRateLimitProvider implements RateLimitProvider {
  readonly backendName = "distributed" as const;

  consume(): RateLimitResult {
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
    const restUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
    const restToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
    if (restUrl && restToken) {
      return new UpstashRedisRestRateLimitProvider(restUrl, restToken);
    }
    return unconfiguredDistributedProvider;
  }
  return defaultMemoryProvider;
}

export async function consumeRateLimitAsync(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const provider = getRateLimitProvider();
  if (provider.consumeAsync) {
    return provider.consumeAsync(key, limit, windowMs);
  }
  return provider.consume(key, limit, windowMs);
}
