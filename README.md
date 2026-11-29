# Campus Appointments

A responsive teacher–student appointment management application for schools, colleges and universities. The same application supports multiple institutions, with a separate MongoDB database for each named institution.

**Development status:** All eight initial feature phases are implemented. This is a functional development release, not a production-certified service. The last pre-cleanup SaaS commit passed GitHub Actions (backend unit tests, frontend tests/build and MongoDB integration tests). Check [Actions](https://github.com/tanviranjum1/Appointment-App/actions) for the current commit before merging or deploying.

## Documentation

- [User manual](docs/USER_MANUAL.md): platform operator, administrator, teacher and student workflows.
- [Demo data and acceptance testing](docs/TEST_DATA.md): demo credentials, fixtures, reset instructions and role-by-role expected results.
- [Operations and limitations](docs/OPERATIONS.md): environment, email, database safety, deployment and production checklist.
- [Development instructions](AGENTS.md): contribution and verification rules.

## Implemented features

| Module | Current capabilities |
| --- | --- |
| Authentication | Institution-scoped sign-in, teacher/student registration, optional administrator account approval, role-based API access |
| Student workspace | Search teachers by name/course/department/date, request appointments, view status, cancel or reschedule future active bookings |
| Teacher workspace | Manage courses and availability, publish weekly recurring slots, approve/reject, cancel, complete, mark no-show, add shared meeting summaries and follow-up actions |
| Appointment management | Pending, approved, rejected, cancelled, completed and no-show statuses, activity history, transactional slot reservations, teacher/student conflict checks |
| Calendar | Month/week views, selected-day details, filters, upcoming meetings; single and bulk ICS export and Google Calendar event creation |
| Notifications | In-app activity, unread counts, mark read/all read, 24-hour confirmed meeting reminders, overdue outcome prompts |
| Reports | Date/status/participant/course filters, role-scoped breakdowns, completion/attendance/cancellation rates, CSV export and browser print/PDF |
| Institution settings | Name, HTTPS logo, email, time zone, office hours, working days, holidays, suggested duration, booking/cancellation notice, active booking limits, approval policies |
| Email | Optional Resend integration, transactional outbox, reminders, limited retries and delivery counts; credentials and live provider validation required |
| SaaS foundation | Platform operator screen, create institutions and initial administrators, separate databases, tenant-bound tokens, manual packages, user caps and activation/suspension |
| Demo and validation | Local fictional two-institution seed, reset guard, backend/frontend tests, integration tests and GitHub Actions |

## Technology

React 18, Material UI, Redux (authentication state), Express, Mongoose/MongoDB 7 replica set, JWT, bcrypt, Docker Compose (local database), GitHub Actions. Node.js 20+; use a supported LTS release for deployment.

## Quick start: Windows, macOS or Linux

Install Node.js, Git and Docker Desktop. Start Docker Desktop, clone this repository and switch to the development branch if the pull request is not yet merged:

~~~bash
git clone https://github.com/tanviranjum1/Appointment-App.git
cd Appointment-App
git switch feature/appointment-calendar-workflow
npm ci
npm --prefix CLIENT ci
docker compose up -d --wait
~~~

Copy the root .env.example to .env and CLIENT/.env.example to CLIENT/.env. On macOS/Linux use cp; in PowerShell use Copy-Item. Do not overwrite an existing configuration without backing it up.

For a **new local demo**, set these values in root .env:

~~~dotenv
MONGO_URI=mongodb://127.0.0.1:27017/campus_appointments_demo?replicaSet=rs0&directConnection=true
JWT_SECRET=replace-with-a-long-random-secret
REACT_APP_FRONTEND_URL=http://localhost:3001
PORT=9291
EMAIL_WORKER_ENABLED=false
PLATFORM_ADMIN_KEY=replace-with-a-different-random-key
~~~

Generate each secret separately using:

~~~bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
~~~

CLIENT/.env:

~~~dotenv
REACT_APP_BACKEND_URL=http://localhost:9291/api
PORT=3001
~~~

Then:

~~~bash
npm run seed:demo
npm run dev
~~~

Open [Demo Alpha](http://localhost:3001/login?institution=demo-alpha) or [Demo Beta](http://localhost:3001/login?institution=demo-beta). The demo seed uses relative appointment times and supplies 7 accounts, 2 teachers, 8 appointments and 8 notifications per institution. See [test data](docs/TEST_DATA.md) for credentials. Use the generated platform key at http://localhost:3001/platform.

To restart after shutdown, start Docker Desktop, run docker compose up -d --wait, then npm run dev. No need to seed again. To restore the initial demo scenario, stop the app and run npm run seed:demo -- --reset. This erases changes within the two marked demo institutions only; it refuses normal database URLs. Do not run it on real data. The original default workspace is preserved.

## Appointment workflow

Teacher publishes availability → student submits request → teacher approves or rejects → confirmed meeting → completed or no-show → shared notes/follow-up. Students can cancel or reschedule eligible future active appointments. Rescheduling retains the same appointment ID and history, and re-requests approval when required. Institutions may enable automatic confirmation instead.

Pending and approved appointments reserve a slot. Rejection or cancellation releases a linked slot. Completed/no-show appointments remain in history. Dates are stored in UTC; screens display device-local time while institutional holidays and office hours use the configured institution time zone.

## Verification

~~~bash
npm test
npm --prefix CLIENT test -- --watchAll=false --runInBand
npm --prefix CLIENT run build
~~~

Integration tests need a disposable replica-set database ending in _test, not your demo or production database. They drop the test database and their named test-tenant databases. On macOS/Linux:

~~~bash
TEST_MONGO_URI='mongodb://127.0.0.1:27017/campus_appointments_test?replicaSet=rs0&directConnection=true' npm run test:integration
~~~

PowerShell:

~~~powershell
$env:TEST_MONGO_URI='mongodb://127.0.0.1:27017/campus_appointments_test?replicaSet=rs0&directConnection=true'
npm run test:integration
~~~

GitHub Actions also runs demo seed and reset checks. Manual browser acceptance tests are in docs/TEST_DATA.md.

## Remaining roadmap (not yet implemented or independently verified)

| Priority | Future work |
| --- | --- |
| Critical | Independent security audit, rate limits, session/token revocation, verified email addresses, password reset, platform identity/MFA and audit logs |
| Critical | Production deployment configuration, TLS, secrets management, monitoring, backup/restore drills per institution, legacy slot reconciliation |
| High | End-to-end browser automation, accessibility/mobile review, load testing and final regression/UAT |
| High | Full-stack production Docker images, deployment guide for hosted demos, client installation and operational health checks |
| High | Subscription billing, renewal/expiry, payment collection, feature entitlements, usage dashboard and institution lifecycle management |
| Medium | True two-way calendar synchronization, email delivery/bounce tracking, optional browser/mobile push notifications |
| Medium | Meeting location/online links, attachments, recurring student appointments and advanced report export, only as client needs justify |
| Medium | Self-service account recovery, stronger account lifecycle controls and tenant administrator delegation |

The eight initial phases describe feature coverage, not a measured percentage of production readiness. Manual packages are labels plus user quotas, not paid subscriptions. Calendar exports are independent copies, not synchronization. Email is optional and unverified live. Legacy appointments without reservation links need review before migration. See [operations](docs/OPERATIONS.md).

## Repository layout

~~~text
CLIENT/               React application
controllers/ routes/  HTTP API
model/ services/      Tenant-aware data and business policies
scripts/              Guarded demo seeding
tests/                Backend unit and integration checks
docs/                 User and operations documentation
compose.yaml          Local MongoDB replica set
.github/workflows/    CI
~~~
