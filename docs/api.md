# Zosto REST API

The new API is an independent implementation in this repository, not a verified migration of a separately hosted backend.

## Configuration

Copy server/.env.example to server/.env. Set MONGODB_URI and MONGODB_DB. The default host is loopback; use a reachable host only in controlled development or behind a TLS reverse proxy. CORS_ORIGINS is a comma-separated allowlist for browser clients. Native clients still require authentication; CORS is not authorization.

## Routes

| Method | Path (prefix /api) | Authentication | Body / query |
| --- | --- | --- | --- |
| GET | /health | No | MongoDB connectivity |
| POST | /auth/register | No | email, password (12+ characters, max 128 bytes), storeName |
| POST | /auth/login | No | email, password |
| POST | /auth/logout | Bearer | none |
| GET | /products | Bearer | after (optional cursor); 100 items per page |
| POST | /products | Bearer | name, sku, category (optional), quantity, price, lowStock (optional) |
| PUT | /products/:id | Bearer | product fields plus current revision |
| DELETE | /products/:id | Bearer | current revision |
| GET | /insights/summary | Bearer | Account-scoped inventory totals |
| GET | /insights/restock | Bearer | First 100 threshold-based recommendations; truncated flag |

Registration/login return a token, expiration timestamp and public user record. Send Authorization: Bearer TOKEN for protected routes. Do not log tokens or put them in URLs. Sessions are stored as token digests, expire after 24 hours and can be revoked by logout. Product IDs belonging to another account return 404. Duplicate normalized SKUs or stale revisions return 409. Quantities and thresholds must be non-negative integers; price must be a finite non-negative number. The API uses bounded payloads and rate limits.

## Persistence

Collections: users (unique email), sessions (unique token digest and TTL expiration), products (unique owner + normalized SKU). The server creates indexes on startup. No default demo data is imported into a live account.

## Validation

The tests use a temporary database and exercise registration, incorrect passwords, session expiry, tenant isolation, product CRUD, duplicate SKUs, stale revisions and insights. They require installed dependencies and a reachable MongoDB server. Deployment and tests must be verified separately.

## Known limitations

No password reset, email verification, refresh tokens, multi-user store roles, transaction-backed orders, persistent mobile session storage or production monitoring yet. Stock value uses JavaScript/MongoDB numeric arithmetic, not accounting-grade decimal money. Restocking is a rule-based baseline rather than ML.
