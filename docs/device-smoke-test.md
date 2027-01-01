# Physical-device smoke test

Use this checklist before a release. Results are pending until executed on a real device.

## Setup

- [ ] Start the API with a dedicated test database and synthetic records.
- [ ] Configure EXPO_PUBLIC_API_URL with the development machine's reachable address and restart Expo.
- [ ] Verify device connectivity and use HTTPS for release testing.
- [ ] For local LAN testing only, set the API `HOST` to `0.0.0.0` in `server/.env` (the default is `127.0.0.1`), and set `EXPO_PUBLIC_API_URL` to `http://<development-machine-LAN-IP>:4000`. Keep the device and development machine on a trusted network; use synthetic credentials and do not expose the port publicly.
- [ ] Open `<API base URL>/api/health` from the device browser. Expect HTTP 200 and `{"status":"ok"}` when the API can reach MongoDB. If unreachable, check the API process, bind address, firewall and device network before testing inventory. Release builds require HTTPS.

## Inventory and sessions

- [ ] Register a test account and sign in through Live Inventory.
- [ ] Add, refresh, edit and delete a test product; verify persistence after reopening the app.
- [ ] Verify low-stock alerts and replenishment suggestions against known quantities.
- [ ] Sign in with a second test account and verify the first account's products are not visible.
- [ ] Sign out and verify authenticated operations require a new session.

## Expiry and resilience

- [ ] Add a batch within the seven-day expiry window and verify its alert.
- [ ] Close the batch and verify the alert disappears without changing inventory quantity.
- [ ] Disconnect the network during a request; verify errors are understandable. After reconnecting, refresh inventory before retrying a write: a timed-out client request may have completed on the server. Verify the refreshed state and avoid creating duplicate records.
- [ ] Verify demo records remain separate from live account records.

## Record results

Record the device model, OS version, tested commit, date, pass/fail status and reproducible steps for any defects. Redact credentials and session tokens from screenshots and logs.
