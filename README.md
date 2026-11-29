# Campus Appointments

Teacher–student scheduling built with React, Material UI, Express and MongoDB.

## Run locally (Windows/macOS/Linux)
1. Install Node.js (20+) and start MongoDB.
2. Copy .env.example to .env, and CLIENT/.env.example to CLIENT/.env. Replace the JWT secret.
3. From the repository root run npm ci, then npm --prefix CLIENT ci.
4. Run npm run dev. Open http://localhost:3001.
5. Run npm test for the appointment policy tests; npm --prefix CLIENT run build for the frontend build.

## Workflow
- Teacher: publish courses and non-overlapping availability; review, approve, reject, cancel, complete or mark no-show.
- Student: search teachers by name/course/department/date, choose a slot, submit an agenda, track and cancel future active appointments.
- Administrator: read all appointments and manage users. Admin accounts must be provisioned securely; public registration accepts only teacher or student.
- Calendar: month/week views, day selection, status filters and appointment details. Dates are stored as UTC and displayed in the device time zone.

## Review before production
Existing records are retained. Older appointments lack reservation IDs and full activity history; legacy booked slots are not automatically released. Review these records and reconcile them manually before rollout. The new slot claim is atomic on the teacher document, but appointment creation and release are separate MongoDB writes; crash recovery, cross-teacher concurrent student conflicts and integration tests remain important follow-ups. Existing public account approval behavior is unchanged (registration flags are not enforced on login). New student accounts collect their student ID and department during registration; admin-created accounts are marked registered. Use a test database and do not enter real student information in a demo.

## Manual acceptance checks
- Student cannot read or modify another student's appointments; teacher cannot manage another teacher's appointments.
- Concurrent requests for the same teacher slot: one succeeds; the other receives a conflict.
- Rejection or cancellation releases a newly reserved slot; completed and no-show records remain in history.
- Overlapping and past availability is refused; a reserved slot cannot be removed.
- Calendar and list agree on dates/statuses; filter, refresh and direct route navigation work on desktop and mobile.
- Test student registration, administrator user management and course management before production.
