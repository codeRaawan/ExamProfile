# Batch 11 — Rate-Limiting & Redis Readiness Report

**Implementation:** `src/lib/rateLimit.ts` + `src/lib/security.ts`  
**Redis Infrastructure Status:** `BLOCKED` (No `redis`/`ioredis` package or `REDIS_URL` configured in this environment).

---

## 1. Route Matrix & Provider Behavior

| Endpoint Group | Threshold | Provider | Fail-Closed Behavior (`RATE_LIMIT_BACKEND=distributed`) |
| --- | --- | --- | --- |
| `/api/auth/login` | `15 / 15m` per IP | `InMemoryRateLimitProvider` (dev/single-instance) | Returns `allowed: false` (`429`) when distributed backend unconfigured |
| `/api/auth/register` | `10 / 15m` per IP | `InMemoryRateLimitProvider` | Same |
| `/api/auth/reset-password` | `10 / 15m` per IP | `InMemoryRateLimitProvider` | Same |
| `/api/auth/forgot-password` | `8 / 15m` per IP | `InMemoryRateLimitProvider` | Same |
| `/api/auth/verify-email` | `3 / 15m` per user | `InMemoryRateLimitProvider` | Same |
| `/api/v1/me/*` (`GET` / `POST`) | `120 / 1m` (`GET`), `30 / 1m` (`POST`) | `InMemoryRateLimitProvider` | Same |

- **Honest Limitation:** In-memory `Map` is suitable only for single-instance deployments; multi-replica production deployments require installing a Redis client and implementing a Redis `RateLimitProvider` adapter.
