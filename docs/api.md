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

## Expiry tracking

| Method | Path (prefix /api) | Body / query |
| --- | --- | --- |
| GET | /expiry | Optional after cursor; returns items, nextCursor, summary and UTC asOf date |
| POST | /expiry | name, batch, expiryDate (YYYY-MM-DD), positive integer quantity |
| PATCH | /expiry/:id/close | current revision |

All three endpoints require a bearer session and scope records to the authenticated owner. Expiry alerts count active batches whose date is before today (expired) or today through seven days ahead (expiring soon), using the UTC calendar. Closed batches remain visible but no longer trigger alerts. Closing a batch does not change product stock or represent a sale or disposal transaction. The expiryBatches collection has owner/cursor and owner/closure/date indexes. Batch-to-inventory reconciliation is not implemented yet.

## Pagination and concurrent writes

- Start `GET /api/products` or `GET /api/expiry` without an `after` parameter. Each response contains up to 100 records in ascending ID order.
- If `nextCursor` is not null, pass that value as the next request's `after` parameter on the same endpoint, with the same account's bearer token. Stop when `nextCursor` is null. The cursor is an ID, not a page number. These requests do not provide a consistent snapshot across concurrent writes.
- The expiry response's `summary` counts active batches across the account, not just the current page. Do not sum the summary values from successive pages.

New products and batches start at revision 1. For product updates, send the full product fields plus the revision from the latest read. For product deletion and batch closure, send a JSON object containing the current revision. Successful product updates and batch closures return the updated record with an incremented revision; successful product deletion returns HTTP 204 with no response body.

If a write returns HTTP 409 because the record changed, refresh the relevant list and review the current record before retrying. A batch that is already closed should not be closed again. After a network timeout, refresh before retrying: the server may already have applied the write. Do not blindly replay writes.

## Persistence

The API creates the following MongoDB indexes at startup (see `server/app.js`):

| Collection | Index fields | Purpose |
| --- | --- | --- |
| `users` | `email` (unique) | Prevent duplicate accounts |
| `sessions` | `tokenHash` (unique); `expiresAt` (TTL, 0 seconds) | Token lookup and expiry cleanup |
| `products` | `ownerId, skuKey` (unique); `ownerId, _id` | Account-scoped SKU uniqueness and cursor pagination |
| `expiryBatches` | `ownerId, _id`; `ownerId, closed, expiryDate` | Account-scoped batch pagination and expiry alert queries |

No default demo data is imported into a live account. MongoDB TTL cleanup is asynchronous; session expiration is not a promise that the stored document disappears immediately.

## Validation

The tests use a temporary database and exercise registration, incorrect passwords, session expiry, tenant isolation, product CRUD, duplicate SKUs, stale revisions and insights. They require installed dependencies and a reachable MongoDB server. Deployment and tests must be verified separately.

## Known limitations

No password reset, email verification, refresh tokens, multi-user store roles, transaction-backed orders, persistent mobile session storage or production monitoring yet. Stock value uses JavaScript/MongoDB numeric arithmetic, not accounting-grade decimal money. Restocking is a rule-based baseline rather than ML.
