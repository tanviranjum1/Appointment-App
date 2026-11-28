# Project guide for future work

## Application overview

- This is a React 18 and Express 4 appointment scheduling application backed by MongoDB/Mongoose.
- The business roles are `admin`, `teacher`, and `student`.
- The backend is in the repository root (`server.js`, `routes/`, `controllers/`, `model/`); the React app is in `CLIENT/`.
- Mongoose models and indexes define the schema. This repository has no migration framework or migration files.

## Safe local development

- Start local MongoDB on `127.0.0.1:27017`.
- From the repository root, run `npm run seed` to add or update synthetic data in the isolated `appointment-app-test` database. The seeder is additive and refuses non-loopback or unexpected database targets. Do not add reset/drop behavior.
- Run `npm run dev` from the repository root. It starts the API at `http://localhost:9291` and the React app at `http://localhost:3000` with local-only database settings.
- The launcher scopes its local database URI and generated JWT secret to child processes. Do not modify `.env` to point at a development database or connect local test commands to production.
- Generated development passwords are stored outside the repository in `%LOCALAPPDATA%\ts-appointment\manual-test-credentials.json`. Never commit this file or copy its contents into documentation or chat.

## Verification commands

- Backend regression tests: `npm test`
- API workflow smoke test: `npm run smoke:local`
- Browser UI smoke test: `npm run smoke:ui` (requires the app and local MongoDB; uses headless Edge)
- Frontend production build: `npm --prefix CLIENT run build`

Run relevant tests and builds after code changes. The smoke scripts may create and remove test appointments in the isolated local database; they must not be pointed at any other database.

## Business and security invariants

- Public registration may create only student or teacher accounts. Pending users cannot log in until an admin approves them.
- Admin user-management APIs require admin authorization. Never return password hashes from user APIs.
- Appointment creation derives the student from the authenticated session, validates the teacher/course/availability relationship, and atomically claims an available slot. A booking request must not choose its own status or impersonate another user.
- Only the owning teacher can approve or reject a pending appointment. Rejection releases the associated availability slot.
- Keep role checks and validation in the backend even when the UI also restricts actions.

## Data and repository handling

- Never commit `.env` files, generated credential files, local databases, logs, build output, or real user records. Synthetic seed records only.
- The root `.gitignore` contains local secrets and data patterns; do not force-add ignored local files.
- The workspace may not contain local Git metadata. Confirm the repository and branch before publishing; make changes on a dedicated fix branch and do not merge or deploy without explicit authorization.
- The public upstream history previously contained a deleted `.env`. Treat its credentials as exposed and rotate them; do not restore the file or rewrite history as part of routine work.

