# Teacherâ€“Student Appointment App

React client and Express/MongoDB API for teacher courses and availability, student appointment requests, and admin account management.

## Local setup

1. Install Node.js and run a local MongoDB server.
2. Keep the existing `.env` unchanged. The local launcher supplies a loopback URI and generated development `JWT_SECRET` without using a remote URI.
3. Run `npm ci` and `npm --prefix CLIENT ci`.
4. Run `npm run seed` to populate the isolated local database. The seeder refuses remote databases and preserves existing records.
5. Run `npm run dev`. The API listens on port 9291 and the client uses port 3000.

Sample account credentials and the manual test walkthrough are in [docs/SEEDER-README.md](docs/SEEDER-README.md) and [PROJECT_FIX_REPORT.md](PROJECT_FIX_REPORT.md).

## Useful commands

- `npm run server` â€” API with nodemon
- `npm run client` â€” React development server
- `npm run dev` â€” start both services using local-only configuration
- `npm run build --prefix CLIENT` â€” production client build
- `npm test` â€” backend regression tests
- `npm run seed` â€” add sample data to the guarded local test database
- `npm run smoke:local` â€” API workflow smoke check
- `npm run smoke:ui` â€” verify seeded history renders in headless Edge

Generated login passwords are stored outside the repository in `%LOCALAPPDATA%\ts-appointment\manual-test-credentials.json`.

Public registrations require admin approval before login. Admin-created accounts are active immediately.

