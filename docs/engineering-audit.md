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

Four additional expiry unit cases and batch isolation/closure integration assertions were added. GitHub Actions run 9 completed successfully, including the domain, MongoDB API and Android bundle jobs.

The [CI run](https://github.com/its-vinaychandra/Zosto/actions/runs/49786870778) verified MongoDB integration against a test database and Android bundle export. The upgrade was merged into master. The user's live MongoDB instance, physical-device behavior and production deployment remain unverified.

## Release checklist

| Priority | Remaining requirement | Acceptance criterion |
| --- | --- | --- |
| Critical | Database and HTTP integration verification | CI integration tests passed; test restart persistence and deployed database connectivity |
| Critical | Mobile build and device testing | CI clean install and bundle passed; verify device smoke test and live CRUD |
| Critical | Production identity and security | TLS, email verification, recovery, rate-limit review, account abuse prevention and independent security review |
| High | Live orders, customers, suppliers and expiry-stock reconciliation | Authenticated endpoints, persistent UI workflows and tenant isolation tests |
| High | Sales analytics and reconciliation | Actual transaction-backed totals and stock changes; no fabricated metrics |
| High | Demand forecasting | Real historical data, time-based backtesting and baseline comparison |
| High | Release operations | Dependency lockfile for server, CI results, deployment, logging, backups and monitoring |
| Medium | UI accessibility and offline behavior | Screen-reader, contrast, device and failure-state tests |

No live AI or paid model is used. Recommendations are a transparent stock-threshold baseline. The existing demo's sales charts and stock exchange offers remain sample data. Actual forecasting and an AI explanation layer should only be added after reliable historical data and evaluated business logic are available.
