# Local MongoDB setup

The checked-in local startup helper connects only to `mongodb://127.0.0.1:27017/appointment-app-test`. It reads a generated JWT secret from `%LOCALAPPDATA%\ts-appointment\manual-test-credentials.json` and does not modify the existing root `.env` file.

Prerequisites: Node.js, dependencies installed from both lockfiles, and a local MongoDB server listening on port 27017. Then run:

```powershell
npm ci
npm --prefix CLIENT ci
npm run seed
npm run dev
```

`npm run seed` is additive and idempotent for the active sample schedule. The local-development MongoDB guard rejects remote hosts and any database except `appointment-app-test`. Do not use `NODE_ENV=production` for manual testing.

Verified URLs: client `http://localhost:3000`; API `http://localhost:9291`. Run `npm run smoke:local` for API workflow smoke checks and `npm run smoke:ui` to verify sample appointment rows in headless Microsoft Edge.

