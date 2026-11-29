# Demo data and manual acceptance testing

## Setup and reset

Use the local demo database only. Follow [README](../README.md), set MONGO_URI to mongodb://127.0.0.1:27017/campus_appointments_demo?replicaSet=rs0&directConnection=true and EMAIL_WORKER_ENABLED=false. Run npm run seed:demo before starting npm run dev. The script refuses non-local/non-demo URLs and refuses to reset unmarked data. Stop the application before running npm run seed:demo -- --reset. This replaces the two marked named demo institutions and resets their settings, users, appointments, notifications and email queues. Other institutions and the default workspace are not deleted. Run once per testing session when relative dates need refreshing.

All names, IDs and email addresses below are fictional fixtures. Do not reuse these passwords for live accounts or expose the seeded application publicly.

## Test accounts

Both institutions use the same credentials intentionally, to test isolation. Login at /login?institution=demo-alpha (Demo Alpha College) or /login?institution=demo-beta (Demo Beta University).

**Password for all demo institution accounts: CampusDemo!2026**

| Role | Email | Name | Initial approval |
| --- | --- | --- | --- |
| Institution admin | admin@demo.example.test | Institution Admin | Approved |
| Teacher 1 | teacher1@demo.example.test | Amina Rahman | Approved |
| Teacher 2 | teacher2@demo.example.test | Karim Ahmed | Approved |
| Student 1 | student1@demo.example.test | Nadia Islam | Approved |
| Student 2 | student2@demo.example.test | Rafi Hasan | Approved |
| Student 3 | student3@demo.example.test | Sadia Chowdhury | Approved |
| Pending student | pending@demo.example.test | Pending Student | Awaiting approval |

Platform operator: /platform, use your own generated PLATFORM_ADMIN_KEY from root .env. There is no seeded platform password or JWT account.

## Fixtures per institution

Times are relative to the instant of seeding. All slots last 30 minutes. Both teachers have four additional free slots (+24h, +25h, +120h, +121h); the cancelled future slot is also free.

| Teacher | Student | Status | Start relative to seed | Agenda |
| --- | --- | --- | --- | --- |
| Amina | Nadia | Pending | +48h | Assignment review |
| Amina | Nadia | Approved | +2h | Project consultation |
| Amina | Rafi | Approved (past) | -2h | Meeting awaiting outcome |
| Amina | Nadia | Completed | -48h | Completed project review |
| Amina | Rafi | Rejected | -24h | Declined consultation |
| Karim | Nadia | Cancelled | +72h | Cancelled consultation |
| Karim | Rafi | No-show | -72h | Missed consultation |
| Karim | Sadia | Approved | +96h | Career guidance |

Amina teaches Software Engineering / Computer Science. Karim teaches Business Communication / Business. Completed project review has a shared summary and follow-up. Each record has linked slot and history, with eight initial unread notifications across participants.

Before changing data, set Reports date range from at least four days before today to six days after today, with all filters cleared. Initial admin totals: 8 records, Pending 1, Approved 3, Completed 1, Rejected 1, Cancelled 1, No-show 1. Completion 12.5%, attendance 50%, cancellation 12.5%. Future confirmed reminders show the +2h appointment until its start passes.

## Test execution

Use separate browser profiles for simultaneous users, or sign out between roles. Choose demo-alpha for tests 1–6. Test reports before mutating fixtures or reset first. The cases are a manual checklist; automated integration tests cover many backend rules but are not a substitute for executing these UI steps.

### 1. Student

| Case | Steps | Expected result |
| --- | --- | --- |
| S01 | Login Nadia; open Appointments | Only her four initial records appear |
| S02 | Find a teacher → Amina → choose a free +24h slot → Software Engineering → agenda "Help with assignment" → submit | New pending record and teacher notification |
| S03 | Login Sadia in another profile and try the same slot | Slot no longer offered; stale request rejected without double booking |
| S04 | Open Nadia's +48h pending record → Reschedule to another free Amina slot | Same record ID, updated time, pending status, previous slot freed |
| S05 | Cancel a future pending or approved Nadia booking | Cancelled status, linked slot available again |
| S06 | Open completed project review | Shared summary and follow-up visible; no edit action |
| S07 | Open future approved appointment before changing its status → download ICS / Google Calendar | Event time matches; generic title; no agenda or student name |
| S08 | Calendar month/week → select meeting date; Reports → filter own teacher/course → CSV | Correct list and only own records |

### 2. Teacher

| Case | Steps | Expected result |
| --- | --- | --- |
| T01 | Login Amina → Courses → add "Database Systems", department "Computer Science" | New course visible to students |
| T02 | Availability → publish a free future slot, repeat 3 weeks | Three slots published; no overlap |
| T03 | Try another batch that overlaps a published slot | Whole batch rejected; no partial inserts |
| T04 | Open Assignment review if still pending → Approve | Approved, student notification |
| T05 | Have student create another request; Reject | Rejected, slot released, student notified |
| T06 | Open Meeting awaiting outcome → Mark completed; then Edit meeting notes and save | Completed and shared notes visible to Rafi |
| T07 | Reset or create another ended approved fixture; mark No-show | No-show status, retained history |
| T08 | Try removing a reserved future slot | Remove disabled or API conflict |
| T09 | Open Reports → student breakdown | Only assigned appointments; no unrelated teacher records |

### 3. Administrator

| Case | Steps | Expected result |
| --- | --- | --- |
| A01 | Before any mutations, login admin → Reports → wide dates | Initial totals and rates above |
| A02 | Login pending student before approval | Access denied |
| A03 | Admin Users → filter Awaiting approval → approve Pending Student; sign in as pending student | Login succeeds after approval |
| A04 | Admin Create user → teacher or student (use a new fictional email such as newteacher@demo.example.test) | Approved account created |
| A05 | Settings → change institution name; refresh another role | Updated branding |
| A06 | Add a holiday matching a free future slot; student search and try booking that slot | New booking blocked; existing appointments retained |
| A07 | Enable max active bookings = 1; Nadia already has multiple active bookings | Further new booking rejected |
| A08 | Disable teacher approval; create a new eligible request as Sadia after clearing limits/holiday | Immediately approved |
| A09 | Reports → filter status Completed → export CSV / Print | Correct filtered counts; CSV all rows; print current page |
| A10 | Edit a teacher's approval off with account approval enforced | Subsequent login/protected requests blocked; history retained |

### 4. Platform operator and isolation

| Case | Steps | Expected result |
| --- | --- | --- |
| P01 | Open /platform with no/incorrect key | Cannot unlock |
| P02 | Unlock using local platform key | Two named institutions listed |
| P03 | Compare Alpha and Beta with same admin credentials; change Alpha branding and add an Alpha-only booking | Beta branding and records unchanged |
| P04 | Suspend Alpha from platform, attempt its login/API, then reactivate | Alpha blocked while suspended, Beta remains usable |
| P05 | Set Beta cap to its current 7 users; attempt new user creation | Rejected; existing 7 accounts retained |
| P06 | Provision demo-gamma (max users 10), with a unique admin email and password | Independent empty institution with initial administrator; approval on by default |
| P07 | Attempt cross-tenant token reuse through integration tests | 401; unrelated appointment reads 404 |
| P08 | Lock platform screen | Credential cleared from page memory |

The demo reset targets Alpha and Beta only; a manually created Gamma remains in the demo registry. Use a unique code for repeated provisioning tests.

### 5. Notification, calendar and safety

Check bell refresh within approximately 30 seconds; mark read/all; confirm direct appointment navigation; ensure cancelled/changed appointments no longer appear in upcoming reminders. Email is disabled for all seeded accounts; use fake provider tests rather than sending to example addresses. Test an expired reminder and retries in the automated suite. Try invalid working hours, invalid holiday and mismatched institution; verify helpful errors. Verify mobile layouts and keyboard navigation manually.

## Recording test results

For each case record date, Git commit, browser/device, role, test case, Pass/Fail, actual result and bug reference. Repeat failed cases after fixes and before merging. Do not mark the manual suite passed solely because CI is green.
