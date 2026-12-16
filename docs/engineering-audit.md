# Engineering audit and development plan

## Scope

Static review of the connected mobile repository: application shell, context, product creation, inventory, expiry, orders, dashboard, sales/recommendations, authentication and package/build configuration. The separately described Node.js/Express/MongoDB backend and Netlify deployment were not accessible. No production credentials or customer data are needed for this review.

## Improvements on this branch

- Shared pure JavaScript domain functions for inventory validation, calendar dates and stock thresholds.
- Product creation validates quantity, price and unique SKU; the per-product threshold preserves zero.
- Expiry uses the device's current calendar date, validates input and rejects impossible dates.
- Orders validate numeric inputs and use actual creation dates.
- Dashboard totals, stock indicators and alert counts derive from current local state.
- Restocking suggestions use a transparent threshold-based baseline; they are not ML forecasts.
- Authentication screen clearly identifies demo access and no longer collects passwords.
- Environment-file ignore rules and a dependency-free domain test suite.

## Remaining risks and acceptance criteria

| Priority | Risk | Acceptance criterion |
| --- | --- | --- |
| Critical | In-memory records are lost on restart | Verified persistent API operations and restart/reload tests |
| Critical | No verified authentication or authorization | Backend identity verification, securely stored tokens, tenant isolation and negative authorization tests |
| High | Sample sales data and exchange offers | Real transaction-backed calculations; empty and failure states |
| High | Sample contact details in fixtures | Replace with explicitly synthetic records; do not enter real customer data |
| High | Unverified deployment and platform dependencies | Successful clean install, Android/iOS smoke tests and web deployment verification |
| High | No actual demand forecasting | Historical sales validation, baseline comparison and backtesting before introducing ML |
| High | No end-to-end testing | Integration tests covering API failures, stock changes, orders and access control |
| Medium | Incomplete error/loading/offline states | Explicit offline, retry and empty-state behaviour with accessibility checks |

## Proposed target architecture (not implemented here)

Mobile client -> authenticated REST API (Node.js/Express) -> MongoDB. Keep all provider keys and database credentials server-side. Use a deterministic replenishment baseline, then evaluate demand forecasts against historical data. If an LLM is introduced, use it to explain verified calculations rather than invent stock or sales figures.

## Validation

Run `npm test` for the pure domain suite and `npm ci` followed by `npm start` for app smoke testing. These are separate checks; passing domain tests does not establish device compatibility, secure authentication or production readiness.
