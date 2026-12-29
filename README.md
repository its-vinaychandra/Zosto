<div align="center">

# ZOSTO

### Smart inventory. Smarter retail.

A cross-platform retail management project with a mobile demo and an authenticated, MongoDB-backed inventory API.

![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)
![React Native](https://img.shields.io/badge/React_Native-Mobile-61DAFB?logo=react&logoColor=black)
![Expo](https://img.shields.io/badge/Expo-Mobile-000020?logo=expo)
![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-REST_API-000000?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white)

</div>

## Overview

Zosto explores how digital inventory management can help retailers monitor stock, track expiry, organize orders and make better replenishment decisions. The goal is to reduce avoidable inventory waste and simplify everyday store operations.

**Development status:** an engineering prototype with an offline-style, in-memory demo and a separate live inventory and expiry implementation. Backend code is included; GitHub Actions passed clean installation, MongoDB integration tests and Android bundle export; physical-device testing and deployment remain necessary before production use.

## What it does

| Capability | Demo mode | Live inventory mode |
| --- | --- | --- |
| Product management | Local add, edit, delete and search | Authenticated MongoDB CRUD, pagination and revision checks |
| Stock insights | Calculated from local sample inventory | Account-specific stock totals and threshold alerts |
| Restocking | Rule-based recommendations | API-calculated replenishment suggestions |
| Expiry | Calendar-based tracking and validation | Persistent batch records, 7-day alerts, pagination and closure |
| Orders, customers, suppliers | Sample-data workflows | Planned |
| Sales analytics | Illustrative charts, not real sales | Planned |
| Authentication | Explicit demonstration access | Account registration, login and revocable sessions |
| Store separation | Single local demo | Owner-scoped product queries |

Restocking uses transparent stock thresholds, not a trained model or live LLM. Demand forecasting is a future milestone requiring historical sales data and backtesting.

## Technical stack

| Layer | Technologies |
| --- | --- |
| Mobile | React Native, React, Expo |
| Application | JavaScript, React Hooks, Context API |
| API | Node.js, Express, REST, JSON |
| Database | MongoDB, official Node.js driver, indexes |
| Authentication | Node.js crypto, salted scrypt password hashing, hashed opaque tokens, expiration and logout |
| API safeguards | Helmet, CORS allowlist, rate limiting, payload validation, owner scoping |
| Testing | Node.js test runner, assertions, MongoDB integration tests |
| Build and CI | npm, Expo EAS configuration, GitHub Actions |
| Documentation | Markdown, Mermaid |

Languages and formats: JavaScript (mobile, server and tests), JSON (configuration), YAML (CI), Markdown (documentation).

Netlify is part of the project owner's stated deployment history; a current deployment has not been verified. Expo ngrok is a development dependency.

## Architecture

```mermaid
flowchart LR
  A[Expo mobile app] --> D[Demo screens]
  D --> S[React Context / sample data]
  A --> L[Live Inventory screen]
  L --> C[REST API client]
  C --> E[Express API]
  E --> V[Validation and session authorization]
  V --> M[(MongoDB)]
  E --> R[Rule-based stock insights]
```

Demo and live inventory are deliberately separated so example records and demo identity never appear as a live account's data.

## Local setup

Prerequisites: Node.js 22+, npm, MongoDB 7 or compatible, and an Expo-compatible device/emulator.

```bash
git clone https://github.com/its-vinaychandra/Zosto.git
cd Zosto
npm ci
npm start
```

To start the API in a second terminal:

```bash
cd server
npm install
# Copy .env.example to .env and set MONGODB_URI and allowed origins
npm start
```

Create a root `.env.local` file with `EXPO_PUBLIC_API_URL=http://localhost:4000` for local web development, or use the development machine's reachable LAN address for a physical device. Configure the server HOST accordingly. Restart Expo after changing the API URL. HTTPS is required for release builds; never use real credentials over an unencrypted development network.

Open **More → Live Inventory** in the mobile app. The Live Expiry panel records batches and calculates risk using the UTC calendar. Closing a batch stops its alerts; it does not adjust inventory quantities. Create a test account, add a product, refresh, edit or delete it, and check the restocking suggestions. Returning to the demo clears the screen's in-memory session token; sign out first to revoke the server session.

See [API documentation](docs/api.md) for endpoints and configuration.

## Tests and CI

```bash
npm test
cd server
npm install
npm test
```

Set `TEST_MONGODB_URI` to a dedicated test MongoDB instance to enable the integration test. It creates and removes a randomly named test database. Without this variable the integration case is skipped.

GitHub Actions defines domain, MongoDB integration and Android bundle checks. The upgrade passed all three jobs in [CI run 9](https://github.com/its-vinaychandra/Zosto/actions/runs/49786870778). Check newer runs after subsequent changes. No production service or paid AI API is needed for the tests.

CI uses Node.js 22 and MongoDB 7. The Android bundle job runs `npm ci` and `npx expo export --platform android`; the API job installs dependencies in `server/` and runs its test suite against the dedicated MongoDB service. A passing Android bundle export does not establish physical-device usability. Follow the [physical-device smoke test checklist](docs/device-smoke-test.md) and record the tested commit and device before release.

## Project structure

```text
Zosto/
├── App.js
├── app.json / eas.json
├── src/
│   ├── api/          # Configurable REST client
│   ├── context/      # Demo application state
│   ├── domain/       # Shared retail calculations
│   ├── screens/      # Demo and live inventory interfaces
│   └── theme/
├── server/
│   ├── app.js        # API routes
│   ├── index.js      # MongoDB startup
│   ├── security.js   # Credential and session helpers
│   ├── validation.js # Request validation
│   └── tests/
├── tests/
├── docs/
└── .github/workflows/
```

## Roadmap

- [x] Shared product validation, expiry and restocking logic
- [x] Backend implementation and live inventory screen
- [x] Account-scoped inventory and revision checks
- [x] Unit and integration test definitions and CI configuration
- [x] Verify clean install, database tests and Android bundle in GitHub Actions
- [ ] Verify physical-device smoke test
- [x] Add owner-scoped live expiry tracking and alert summaries
- [ ] Extend live mode to orders, customers and suppliers
- [ ] Transaction-backed sales analytics and stock reconciliation
- [ ] Historical-demand forecasting, evaluation and AI explanations
- [ ] Production security review, monitoring, backups and deployment
- [ ] Real application screenshots and demonstration

## Data and security

Never commit database connection strings, API keys or real customer information. Use a dedicated test database and synthetic records. The API uses bearer sessions held in memory by the mobile screen; sessions expire after 24 hours. Production deployment still requires TLS, secret management, abuse monitoring, email verification/recovery, backups and security testing.

[Engineering audit](docs/engineering-audit.md) · [API reference](docs/api.md)

## Author

**Vinay Chandra** — [GitHub](https://github.com/its-vinaychandra)
