# Engineering audit and release checklist

## Scope and decisions

The connected repository originally contained the Expo mobile demo, not the separately described backend or deployment. This branch adds an independent Express/MongoDB API and a separate Live Inventory screen rather than claiming to migrate an inaccessible backend. Existing demo workflows remain intact and are labeled as demo functionality.

## Implemented

- Shared JavaScript domain logic for product validation, expiry dates, stock thresholds and rule-based restocking.
- Inventory-driven dashboard and alert counts, actual order timestamps, explicit demo authentication and synthetic contact fixtures.
- New API with salted scrypt passwords, random hashed session tokens, expiry, logout, owner-scoped inventory CRUD, normalized SKU indexes, pagination and revision checks.
- Live inventory screen, configurable API URL, timeouts, loading/error handling and separate demo/live identities.
- API setup and endpoint documentation, README, automated test definitions and GitHub Actions workflow.

- Persistent expiry batches, UTC alert summaries, revision-aware closure and live mobile panel; independent of inventory quantities.

## Verification

On the development branch, 21 dependency-free Node.js unit tests passed locally (15 retail tests and 6 security/validation tests). The five source/test files used for that run were verified against the GitHub blob SHA values. This result does not establish mobile build, database connectivity or production readiness.

Four additional expiry unit cases and batch isolation/closure integration assertions have been written; their execution has not been verified.

The MongoDB integration suite and Android bundle are defined in CI but not verified as passing. The local execution environment cannot resolve GitHub and does not have access to the user's MongoDB instance. A production deployment has not been attempted.

## Release checklist

| Priority | Remaining requirement | Acceptance criterion |
| --- | --- | --- |
| Critical | Database and HTTP integration verification | Run integration tests against an isolated MongoDB database, test restart persistence |
| Critical | Mobile build and device testing | Successful clean install, bundle, device smoke test and live CRUD |
| Critical | Production identity and security | TLS, email verification, recovery, rate-limit review, account abuse prevention and independent security review |
| High | Live orders, customers, suppliers and expiry-stock reconciliation | Authenticated endpoints, persistent UI workflows and tenant isolation tests |
| High | Sales analytics and reconciliation | Actual transaction-backed totals and stock changes; no fabricated metrics |
| High | Demand forecasting | Real historical data, time-based backtesting and baseline comparison |
| High | Release operations | Dependency lockfile for server, CI results, deployment, logging, backups and monitoring |
| Medium | UI accessibility and offline behavior | Screen-reader, contrast, device and failure-state tests |

No live AI or paid model is used. Recommendations are a transparent stock-threshold baseline. The existing demo's sales charts and stock exchange offers remain sample data. Actual forecasting and an AI explanation layer should only be added after reliable historical data and evaluated business logic are available.
