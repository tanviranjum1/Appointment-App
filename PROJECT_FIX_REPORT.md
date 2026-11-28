# Project Fix Report

## Scope and environment

This is a React 18 and Express 4 application for university appointment scheduling. MongoDB/Mongoose stores users, teacher profiles (courses and availability), student profiles, and appointments. The three roles are admin, teacher, and student. There is no Git repository in this directory, so changes were made in place. The existing `.env` was not modified; its target was identified as remote and was never contacted. Read-only inspection confirmed the isolated local `appointment-app-test` database did not exist before setup. There are no migration files; models and Mongoose indexes define the schema.

The prior `docs/IMPROVEMENTS.md` described many features as complete without evidence in the implementation. Its unsupported claims have been replaced with this report. There were no existing test suites or prior audit reports.

## Verified problems and fixes

| Priority | Finding | Root cause and repair |
|---|---|---|
| Critical | Unauthenticated callers could list, read, edit, and delete users, create/update/delete appointments, or approve requests. Public registration accepted the `admin` role. | Added authentication and role checks to protected routes; public registration is limited to student/teacher; admin account creation has a separate protected endpoint; appointment reads are restricted to an admin or the appointment's participants. |
| Critical | Appointment creation trusted submitted student, teacher, time, status, and slot values and did not prevent concurrent bookings. | The API now derives the student from the JWT, checks the requested teacher/course/slot relationship, atomically claims only an unbooked slot, takes the time from that slot, and always creates a `Submitted` appointment. A competing request receives HTTP 409. Failed appointment writes release the claim. |
| High | A student could mark an arbitrary teacher availability slot as booked without creating an appointment. | Removed the obsolete availability mutation endpoint/action. Booking and slot claiming now happen together in appointment creation. |
| High | Rejecting a request left its time permanently marked booked. | Appointments now retain the availability slot ID; teacher rejection releases that slot. Legacy appointments without a slot ID can still be updated. |
| High | Teacher appointment status updates lacked ownership checks and accepted arbitrary status values. | Only the owning teacher can transition a pending request to `Approved` or `Rejected`. |
| High | Admin user management API operations had no role enforcement, and user reads could expose password hashes. | User management requires the admin role; user detail/list and mutation responses exclude passwords. User deletion also removes its profiles and related appointments. |
| High | Student self-registration's effect recursively called the registration action with a profile object, and the page navigated to the admin user list after registration. | Student profile details are submitted as part of registration and the backend creates the profile; the page now confirms pending registration. Student registration validates its required ID and department. |
| High | `isRegistered` existed with an admin approval operation, but pending registrations could log in and use protected APIs. | Pending accounts cannot log in until an admin approves them. Approval is available through the admin user edit form; admin-created accounts are active immediately. |
| High | A failed Redux booking action was swallowed, so the form navigated to appointment history as if booking succeeded. | Create/update actions now return results or throw; the form displays API errors and navigates only after successful appointment creation. |
| Medium | The teacher-search booking link did not provide slot/date/course state expected by the appointment form. | The button now selects the first free slot and supplies the associated teacher user/profile, time, and courses. |
| Medium | The sidebar linked to `/student-calendar`, but no route existed. | Mounted the existing `StudentCalendar` component at that route and corrected its teacher user ID mapping. It now carries its agenda/course values to the booking form. |
| Medium | Student search returned teacher email addresses and was available without authentication despite the UI requiring a student login. | Search now requires a student token. |
| Medium | Admin-created student profile requests did not send an authorization token. | The profile action now sends the current token; the endpoint permits admin-created profiles and a student creating their own profile. |
| Medium | User edit/detail calls did not send auth headers, so they stopped working after user API protection. | Added the admin token to both calls. Admin-created users now use the protected endpoint. |
| Medium | Appointment history and request tables left date and duration cells blank. | Both lists display appointment date/time and duration. Approval/rejection refreshes the teacher's list. |
| Medium | Server began listening before MongoDB connected and continued after database connection failure. | Server startup waits for MongoDB and exits with an error if database connection or `JWT_SECRET` setup fails. CORS preflight requests receive a response. |
| High | Existing seed script deleted all records and reused fixed passwords. | Replaced it with an additive upsert seeder restricted to loopback `appointment-app-test`. It preserves existing users and profile data, creates generated role passwords and JWT secret outside Git, and seeds consistent appointments and slot state. No reset command remains. |
| High | Local startup inherited the API port into CRA and the existing `.env` points to remote MongoDB. | Added a local launcher that scopes the DB URI and JWT secret to the child process, starts the API on 9291 and client on 3000, and leaves `.env` untouched. Development database config rejects non-local hosts and any DB other than `appointment-app-test`. `npm run dev` now uses this launcher. |
| Medium | Root client command used the wrong folder name/argument form; frontend startup hard-coded a Windows-only environment assignment. | Root client script now targets `CLIENT`; CRA uses its default port. Root `npm test` runs the Node regression suite. |

## Feature checklist

`PASS` means exercised in this local setup. `NOT TESTED` means the behavior was not exercised in the current verification.

| Feature | Implementation | Verification |
|---|---|---|
| Local startup and DB isolation | `npm run dev` starts the UI/API against local `appointment-app-test`; dev guard refuses remote targets | PASS: API connected at `127.0.0.1`; remote-target guard test passed |
| Additive sample seeding | 7 users, 3 teacher profiles, 3 student profiles, 4 related appointments | PASS: ran twice with unchanged counts; all 4 appointments link to a teacher slot |
| Admin user access | Admin login and seeded user list; unauthenticated access denied | PASS: API smoke test |
| Teacher profile and appointment workflow | Teacher login/profile, request list, rejection, slot release | PASS: API smoke test |
| Student search and appointment history | Student login, 3 teacher search results, existing history | PASS: API smoke test |
| Appointment creation | Validated booking claims a slot and derives identity/time from authenticated data | PASS: API smoke test created a request; regression tests cover a concurrent claim conflict |
| Seeded data in the frontend | Student appointment history rendered in the actual React UI | PASS: headless Edge browser smoke test |
| Public registration approval flow | Registration form, pending login denial, admin approval | NOT TESTED against live API; unit tests cover pending login and token denial |
| Notifications, recurring calendar availability, analytics | UI components/claims exist, but complete persistence/behavior was not verified in this repair | NOT TESTED |
| Video calling, file sharing, email reminders, mobile app | Identified as future ideas in the prior documentation; not implemented because they are outside current workflows | UNIMPLEMENTED |

## Test and build results

- `npm test`: PASS, 7/7 Node regression tests. Covers role authorization, pending account login/token denial, authenticated student identity/status derivation, atomic slot claim conflict handling, and slot release on rejection.
- Backend `node --check` for server, DB config, controllers, middleware, seeder, and tests: PASS.
- `npm --prefix CLIENT run build`: PASS after warning cleanup. CRA still prints upstream notices that its Browserslist dataset is old and `babel-preset-react-app` has an undeclared Babel dependency; these do not fail the build.
- Local DB inspection: `appointment-app-test` did not exist before setup. Remote URI host was inspected but never contacted. The existing `.env` remains unchanged.
- Generated credentials: temporary passwords for all 7 accounts and the local JWT secret are in `%LOCALAPPDATA%\ts-appointment\manual-test-credentials.json`, outside the repository. Sample role emails are `admin@university.edu`, `sarah.johnson@university.edu`, and `alex.thompson@student.university.edu`.
- Seeder: PASS, ran twice; final counts are 7 users, 3 teachers, 3 students, 4 appointments (2 submitted, 1 approved, 1 rejected), all appointments linked to teacher availability slots. A non-local seed URI was rejected before connecting.
- `npm run smoke:local`: PASS. Verified frontend/API response, unauthenticated denial, admin/teacher/student login, admin list, teacher profile, student search/history, booking, teacher request visibility/rejection, slot release, and cleanup of the temporary smoke appointment.
- `npm run smoke:ui`: PASS. Headless Microsoft Edge rendered the seeded student appointment history rows.
- `npm run dev`: PASS. Both services are running locally at `http://localhost:3000` and `http://localhost:9291`.
- Development DB guard: PASS; rejected a non-local Mongo URI before attempting a connection.
- Dependency installation had already completed from both lockfiles. CRA prints old dependency/Browserslist notices and Node deprecation warnings; frontend compilation succeeds.

## Modified files

- Backend: `server.js`, `config/db.js`, `middlewares/authMiddleware.js`, `middlewares/errorMiddleware.js`, all four route files, all four controllers, `model/User.js`, `model/Teacher.js`, `model/Student.js`, `model/Appointment.js`, `seeder.js`.
- Frontend: `CLIENT/src/App.js`, `CLIENT/src/actions/userActions.js`, `CLIENT/src/actions/studentActions.js`, `CLIENT/src/actions/teacherActions.js`, `CLIENT/src/actions/appointmentActions.js`, `CLIENT/src/components/StudentCalendar.js`, `CLIENT/src/pages/Register.js`, `CLIENT/src/pages/AppointmentSubmit.js`, `CLIENT/src/pages/StudentSearch.js`, `CLIENT/src/pages/AppointmentRequestList.js`, `CLIENT/src/pages/StudentAppointmentList.js`.
- Tests, scripts and docs: `.gitignore`, `test/security-and-booking.test.js`, `scripts/start-local.ps1`, `scripts/smoke-local.js`, `scripts/ui-smoke.js`, `README.md`, `docs/SEEDER-README.md`, `docs/setup-mongodb.md`, `docs/IMPROVEMENTS.md`, `PROJECT_FIX_REPORT.md`.
- Package scripts changed in root `package.json` and `CLIENT/package.json`. Dependency lockfiles were not intentionally changed.

## Remaining issues and limitations

- The existing `.env` still contains a remote MongoDB target. Local launch overrides it safely and development startup rejects remote targets; keep using `npm run dev` for manual testing.
- The public GitHub repository history contains a previously committed, now-deleted `.env` with credentials. No credentials were included in this repair branch; rotate the exposed credentials. History was not rewritten.
- The admin dashboard still contains hard-coded demo statistics, and some legacy unused action creators target routes that do not exist. They are not part of the current rendered flows.
- CRA 5 and several locked dependencies are outdated; dependency modernization was not attempted to avoid an unrelated migration.
- The UI smoke uses headless Edge and checks student appointment history; it is not a full interactive cross-browser E2E suite.

## Manual verification

1. Confirm local MongoDB is running on port 27017. Do not change `.env`; the app launcher overrides it for this local workflow.
2. Run `npm run seed`. It safely adds sample users, profiles, and appointments to `appointment-app-test`. Generated passwords are in `%LOCALAPPDATA%\ts-appointment\manual-test-credentials.json`.
3. Run `npm run dev`. Verified URLs are `http://localhost:3000` and `http://localhost:9291`.
4. Sign in as the sample admin. Verify user list, create, edit, and delete, then confirm non-admin accounts cannot use those APIs.
5. Sign in as a teacher. Add a course and availability, inspect appointment requests, approve one request, and reject another. Confirm a rejected slot becomes bookable again.
6. Sign in as a student. Search teachers, open both card and calendar booking paths, book an open slot, and inspect appointment history. Try submitting the same slot from another browser/session; it should show a conflict and create no second appointment.
7. Register a new student with a unique student ID and department; confirm login is refused while pending. As admin, edit the user and mark it registered; then confirm login works. Verify registration as `admin` is rejected.

