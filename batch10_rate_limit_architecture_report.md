# Batch 10 — Rate-Limiting Architecture Report

**Branch:** `remediation/batch-10-seo-production-readiness`  
**Implementation:** `src/lib/rateLimit.ts` + `src/lib/security.ts`

---

## 1. `checkRateLimit` Usage Inventory

| Route | Method | Purpose | Threshold | Storage | Auth Required | Abuse Impact |
| --- | --- | --- | --- | --- | --- | --- |
| `/api/auth/login` | `POST` | Brute-force login protection | `15 / 15m` per IP | In-memory (`InMemoryRateLimitProvider`) | No | Credential stuffing |
| `/api/auth/register` | `POST` | Account creation spam | `10 / 15m` per IP | In-memory | No | Fake account flooding |
| `/api/auth/reset-password` | `POST` | Token guessing protection | `10 / 15m` per IP | In-memory | No | Reset abuse |
| `/api/auth/forgot-password` | `POST` | Email trigger throttling | `8 / 15m` per IP | In-memory | No | Email spam |
| `/api/auth/verify-email` | `POST` | Verification resend throttling | `3 / 15m` per user | In-memory | Yes | Verification email spam |

## 2. Provider-Neutral Interface & Infrastructure Limitation

- Defined `RateLimitProvider` (`InMemoryRateLimitProvider` for single-instance/dev, `UnconfiguredDistributedRateLimitProvider` failing closed when `RATE_LIMIT_BACKEND=distributed` is set without an external backend).
- **Production Limitation:** No Redis/Upstash dependency was added (requires explicit owner approval). Multi-instance horizontal scaling requires plugging a distributed `RateLimitProvider` adapter (e.g., Redis) before scaling beyond 1 Node.js instance.
