# Zosto

**Smart inventory. Smarter retail.**

Zosto is a cross-platform retail inventory and business-management application designed around the everyday workflows of shopkeepers, retailers and suppliers.

> Project status: mobile prototype. This repository currently demonstrates the user interface and in-memory business workflows using sample data. A live backend, persistent database, secure authentication and AI inference are not verified in this repository.

## Features

| Module | Current implementation |
| --- | --- |
| Dashboard | Business overview, calculated inventory KPIs and notification counts |
| Inventory | Product listing, adding, editing and deleting through local state |
| Expiry alerts | Calendar-based expiry tracking and validated dates using sample records |
| Stock exchange | Stock movement and transfer interface |
| Orders | Order management interface |
| Sales analytics | Charts and metrics clearly labeled as sample data |
| Restocking suggestions | Rule-based suggestions from current inventory and stock thresholds; not live AI |
| Customers and suppliers | Management screens backed by local state |
| Authentication | Explicit demo profile and access; no password collection or secure authentication |
| Store settings | Store profile, location and notification preferences |

## Technology stack

- **Mobile:** React Native, React, Expo, JavaScript
- **State management:** React Context API and React Hooks
- **Build configuration:** Expo EAS, including an Android APK preview profile
- **Development:** npm, Git, GitHub, Expo ngrok dependency

The project owner also identifies Node.js, Express.js, MongoDB, REST APIs and Netlify as part of the broader project stack. Their implementation and deployment are not included or verified in this mobile repository.

## Languages and implementation

- JavaScript: application screens, React components, shared state and domain logic.
- JSON: package metadata, dependency lockfile and Expo build configuration.
- Markdown: project documentation and engineering audit.
- CommonJS JavaScript: dependency-free Node.js domain tests.

## Architecture

```mermaid
flowchart TD
    A[Expo / React Native app] --> B[App shell and navigation]
    B --> C[Retail screens]
    C --> D[React Context provider]
    D --> E[In-memory state and sample records]
    C --> F[Pure domain logic: validation, expiry, restocking]
```

The next architectural milestone is to connect the mobile client to validated, authenticated API endpoints backed by persistent storage.

## Getting started

Install a Node.js version compatible with the project's Expo SDK and npm. Then:

```bash
git clone https://github.com/its-vinaychandra/Zosto.git
cd Zosto
npm ci
npm start
```

Use the Expo development interface to open the app on a compatible device or emulator. The repository also provides:

```bash
npm run android
npm run ios
npm run web
```

Platform-specific tooling and compatible web dependencies may be required. These commands have not been executed as part of this documentation review.

## Project structure

```text
Zosto/
├── App.js                  # Application shell and navigation
├── index.js                # Entry point declared in package.json
├── app.json                # Expo configuration
├── eas.json                # EAS build profiles
├── package.json
├── assets/
└── src/
    ├── context/            # Shared application state
    ├── screens/            # Retail workflows and screens
    └── theme/              # Shared visual theme
```

## Tests

Run `npm test` with a compatible Node.js installation. The suite covers date validation, expiry, stock thresholds, restocking and duplicate SKUs. Device smoke tests and backend integration tests remain outstanding.

## Roadmap

- [ ] Verify the backend source and API contracts.
- [ ] Persist inventory, customers and orders using MongoDB.
- [ ] Implement secure authentication and store-level authorization.
- [ ] Replace hardcoded analytics and notification values with calculated data.
- [ ] Implement and evaluate a deterministic restocking baseline before adding AI forecasting.
- [x] Introduce shared domain validation and unit test suite.
- [ ] Add continuous integration and end-to-end tests.
- [ ] Verify deployment and publish screenshots and a demonstration.

## Security and data

The current mobile implementation is a prototype, not a production system. Do not enter real customer information or credentials. Do not commit API keys, database connection strings, passwords or environment files. See [Engineering audit](docs/engineering-audit.md) for the initial improvement priorities.

## Author

Vinay Chandra — [GitHub](https://github.com/its-vinaychandra)
