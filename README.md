# Campus Appointments

Teacher–student scheduling built with React, Material UI, Express and MongoDB.

## Run locally (Windows/macOS/Linux)
1. Install Node.js (20+) and Docker Desktop. Run docker compose up -d --wait to start the local MongoDB replica set. Alternatively use a managed MongoDB replica set. Standalone MongoDB does not support the scheduling transactions.
2. Copy .env.example to .env, and CLIENT/.env.example to CLIENT/.env. Replace the JWT secret.
3. From the repository root run npm ci, then npm --prefix CLIENT ci.
4. Run npm run dev. Open http://localhost:3001.
5. Run npm test for the appointment policy tests; npm --prefix CLIENT run build for the frontend build.

## Workflow
- Teacher: publish courses and non-overlapping availability, including batches of up to 12 weekly occurrences; review, approve, reject, cancel, complete or mark no-show.
- Student: search teachers by name/course/department/date, choose a slot, submit an agenda, track, cancel or reschedule future active appointments. Rescheduling preserves the appointment ID and returns the request to pending for teacher approval.
- Administrator: read all appointments and manage users. Admin accounts must be provisioned securely; public registration accepts only teacher or student.
- Calendar: month/week views, day selection, status filters and appointment details. Dates are stored as UTC and displayed in the device time zone.

## Review before production
Existing records are retained. Older appointments lack reservation IDs and full activity history; legacy booked slots are not automatically released. Review these records and reconcile them manually before rollout. New bookings, cancellations, rejections and rescheduling use MongoDB transactions. A student-document write serializes simultaneous bookings across teachers. Existing legacy records lacking linked slots still require manual reconciliation. Back up existing databases before switching to replica-set configuration; the Docker volume is a new local database, not a migration. Account approval can now be enforced through institution settings; it is off by default to preserve existing account access. Review and approve existing users before enabling. New student accounts collect their student ID and department during registration; admin-created accounts are marked registered. Use a test database and do not enter real student information in a demo.

## Manual acceptance checks
- Student cannot read or modify another student's appointments; teacher cannot manage another teacher's appointments.
- Concurrent requests for the same teacher slot: one succeeds; the other receives a conflict.
- Rejection or cancellation releases a newly reserved slot; completed and no-show records remain in history.
- Overlapping and past availability is refused; a reserved slot cannot be removed.
- Calendar and list agree on dates/statuses; filter, refresh and direct route navigation work on desktop and mobile.
- Test student registration, administrator user management and course management before production.

## Phase 2 verification
- Publish 1–12 weekly slots in one batch; verify an overlapping date rejects the entire batch.
- Reschedule a future pending or approved appointment from the details dialog; verify the original reservation is released and the new request is pending. A failed move must retain the original reservation.
- Run `npm run test:integration` with `TEST_MONGO_URI` pointing to a disposable replica-set database whose name ends in `_test`. The test suite deletes that database. GitHub Actions runs the unit tests, client build and integration suite.

## Phase 3: notifications and meeting follow-up
- Notification bell refreshes every 30 seconds while signed in, and the inbox provides read/unread controls. Appointment events create persistent notifications for the other participant in the same database transaction.
- Confirmed meetings starting within 24 hours appear as live in-app reminders. This is not an email, push or background-delivery service.
- Teachers can record shared meeting summaries and follow-up actions after marking an appointment completed. Students and administrators can view these notes; they are not private teacher notes. Teachers see past confirmed meetings awaiting an outcome.
- Notification links open the appointment details directly. The inbox shows the latest 50 activity records.

## Phase 5: reports
- Reports are scoped to the signed-in teacher or student; administrators see all authorized institution records in this single-institution application.
- Filter by scheduled date (inclusive local dates), status, teacher, student and course. Date ranges are limited to approximately one year and 5,000 records; larger results require a narrower range.
- Completion and cancellation rates divide by all filtered appointments; attendance divides completed by completed plus no-show. A zero denominator displays a dash.
- CSV exports every filtered record, uses UTC timestamps, and neutralizes spreadsheet formula injection. Print / PDF uses the browser print dialog; the detailed register prints only the currently visible page. Summary and grouping cover all filtered rows. Reports omit agendas and meeting notes.

## Phase 6: institution settings
- Admin can configure institution name, optional HTTPS logo, contact email, time zone, working days/hours, holidays, suggested slot duration, booking window, booking/cancellation notice, active booking limit, manual or automatic teacher approval and optional account approval.
- Rules are validated on the server. Holidays always block new slots and bookings; hours are optional. Booking-window and notice rules apply to bookings rather than publishing availability. The default duration is a suggestion, not a mandatory slot length.
- Existing appointments are preserved; changing a rule does not cancel them. Teachers may resolve existing appointments even outside new booking rules. Existing account approval flags are respected only when enforcement is switched on. User deletion and role changes are disabled to protect history. Review any unapproved accounts before enabling.
- Settings use the institution time zone (default Asia/Dhaka) for hours and holidays; appointment screens continue to display device-local times. The logo is loaded directly from the configured HTTPS host by the browser.

## Phase 7: calendar and optional email
- Teachers and students can add confirmed upcoming appointments to Google Calendar using an event creation link, or download single/multiple .ics events for Apple Calendar, Outlook and other compatible calendars. The export uses UTC and stable appointment IDs, with generic titles and no agendas, notes or participant names. External calendar copies are not synchronized; manually update or remove them after changes.
- Optional email uses the Resend HTTPS API (no additional npm dependency). Verify a sending domain/address with the provider and check its current quotas and pricing. Configure server-only `EMAIL_WORKER_ENABLED=true`, `RESEND_API_KEY`, `EMAIL_FROM` and `APP_PUBLIC_URL` in `.env`. Never put the key in CLIENT/.env or commit it. Keep disabled for demo accounts or unverified recipients; the app does not verify ownership of email addresses. Then enable email in administrator Settings and choose reminder lead time (0–1440 minutes). Both the environment and the admin switch must be enabled. The provider receives recipient email, generic status and appointment time, not meeting notes or names.
- A MongoDB-backed queue stores activity notifications transactionally, and the running Node server checks confirmed upcoming appointments every minute. Atomic leases, limited retries, stable reminder IDs and provider idempotency keys reduce duplicates. Queued delivery expires after 12 hours; older queue records are retained temporarily. Reminders are rechecked before sending; a status change racing with a send may still deliver an outdated email, so recipients should check the current app status. No delivery is guaranteed while the server is offline or asleep. No historical event emails are backfilled. Admin can see aggregate delivery counts (sent means provider accepted, not confirmed inbox delivery). No actual provider credentials or live email are used in tests.

## Phase 8: multi-institution foundation
- Existing data stays in the original default workspace and requires no migration. Named institutions are provisioned into separate databases on the configured MongoDB cluster. All tenant models, settings, appointments, users, reports, notifications and email queues resolve through the request's institution context; JWTs include the institution code. Legacy JWTs are valid only in the default workspace. A named institution may have the same email address as another institution.
- Set a strong random `PLATFORM_ADMIN_KEY` (at least 32 characters, e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) server-side and restart. Open `/platform` in the frontend, unlock using that key, then create an institution and its initial administrator. Use HTTPS, restrict access to this operator screen/API at the reverse proxy in production, and rotate the key if exposed. This is a single shared operator credential, not a full platform identity/MFA system.
- Share `/login?institution=CODE` or ask users to enter their institution code at sign-in. Switching codes clears local login state. Named institutions default to admin-approved accounts. Institution admins configure their own branding and rules. The original default workspace is deliberately not managed through the named-tenant list.
- Starter/standard/custom are manually assigned package labels with an enforceable total user cap including pending accounts and administrators. Registration uses a transactional quota lock. No automated billing, subscription expiry, payment integration or per-feature entitlements are included. Suspension blocks new tenant requests and worker scans; in-flight operations may finish. The platform does not delete databases or migrate old data.
- A single MongoDB cluster and service credential are shared; separate databases provide application-level isolation, not separate infrastructure/security principals. Production requires independent penetration testing, per-tenant backups/restores, monitoring and appropriate data protection controls. Integration tests cover tenant-scoped reads, same email in separate institutions, token replay, user caps and suspension. Email worker scans active tenants and links include their institution code.
