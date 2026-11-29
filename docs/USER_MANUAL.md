# Campus Appointments — User manual

This guide describes the implemented interface. Illustrations are not required; use the actual application screens. For practice accounts and exact test cases, see [Demo data](TEST_DATA.md).

## 1. Getting started

Open the institution's sign-in link supplied by your administrator. The login page shows the current institution code. To switch, enter the code and click Switch, then sign in. Switching clears the current login. The original workspace uses default. For a new account, click Create an account, choose Teacher or Student, enter name, email and password (at least 8 characters), and for students also enter student ID and department. If approval is enabled, wait for your institution administrator to approve the account. You cannot sign in until approval is granted.

The navigation bar shows only the relevant pages for your role. Use Sign out when sharing a computer. A notification bell shows unread activity; notifications can be marked individually or all at once.

## 2. Student workflow

1. Open Dashboard for upcoming meetings, pending, approved and completed counts. Use Appointments to search and filter your own records.
2. Open Find a teacher. Filter by teacher name, course, department or date. Choose an available time from the teacher card. Only free, future slots satisfying institution rules are returned.
3. Review the appointment time, choose the course and enter an agenda (1–1000 characters). Submit request. The appointment becomes Pending unless the institution enables automatic approval.
4. Open Appointments → Details. Check status, activity history and notifications. An approved appointment is confirmed; a rejected or cancelled record remains visible.
5. To change a future active appointment, open Details → Reschedule, select another available time with the same teacher/course, and submit. If approval is required, the new time returns to Pending. The original reservation is released only if the new reservation succeeds. If no suitable slot is available, choose another time later.
6. To cancel, open Details → Cancel appointment → Confirm. The institution may enforce a minimum cancellation/rescheduling notice.
7. After the meeting is completed, open Details to view the teacher's shared summary and follow-up actions.
8. Open Calendar for Month/Week views. Select a date to see appointments. Confirmed current/upcoming meetings can be added to Google Calendar or downloaded as ICS files. Use Export confirmed calendar for multiple meetings. External calendar changes are manual, not synchronized.
9. Open Reports, select a date range and optional status, then Apply. Filter by teacher/course, view metrics and export CSV or use Print / PDF.

## 3. Teacher workflow

1. Sign in as a teacher. Open Courses and add course title and department. Remove obsolete courses when appropriate; deleting a course does not delete appointment history.
2. Open Availability. Choose a future date and start/end time. Use the suggested duration button if helpful. Choose Repeat weekly to publish up to 12 occurrences. Click Publish. If any occurrence overlaps existing availability or violates institution hours/holidays, the batch is rejected. Remove only unreserved slots.
3. Dashboard shows pending and upcoming appointments. Open Appointments and filter Pending. Select Details to read the student's agenda.
4. Click Approve or Reject and Confirm. The student receives an in-app notification. A future approved slot cannot be booked by another student. A rejection frees the linked slot.
5. If the meeting cannot take place, use Cancel appointment and confirm. The student can make a new request subject to booking rules.
6. After an approved meeting ends, open Details → Mark completed or Mark no-show → Confirm. Dashboard alerts show approved meetings that have ended but have not yet been resolved.
7. For a completed meeting, open Details → Edit meeting notes. Enter the shared summary (up to 2,000 characters) and follow-up actions (up to 1,000). Save. The student and administrator can read these notes; do not include sensitive information that should be private.
8. Use Calendar and Notifications to track the schedule; use Reports for your own appointment history, student/course breakdowns and CSV/PDF printing.

## 4. Institution administrator workflow

1. Sign in with the administrator account for your institution. Administrators can read all appointments in their institution; appointment status decisions remain with the assigned teacher/student, not the administrator.
2. Open Users. Search name/email, filter role or approval status, and click Approve for a pending account. Create user allows teacher/student account creation; those accounts start approved.
3. Open Edit to update name, email or approval status. Existing user roles and administrator accounts cannot be edited here. User deletion is disabled to retain appointment history.
4. Open Settings. Set institution name, optional HTTPS logo, contact email and IANA time zone (e.g. Asia/Dhaka).
5. Set working days/hours and optionally enforce office hours. Add holiday dates. Holidays always block new scheduling. Existing appointments are not automatically cancelled by changes.
6. Configure suggested slot duration, advance booking window, minimum booking notice, minimum student cancellation/reschedule notice and active booking limit. Zero disables the corresponding limit. Choose whether teacher approval is required.
7. Enable account approval only after reviewing existing accounts. When enabled, unapproved teacher/student accounts cannot log in or use protected APIs. Removing approval is not permanent deletion. Keep approved administrative access secure.
8. Optional email: configure the backend first (see [operations](OPERATIONS.md)), then enable email notifications and choose reminder minutes. Delivery counts show provider acceptance, not guaranteed inbox delivery. Do not enable real delivery for demo users.
9. Open Reports to see institution-wide totals and group by teachers, students or courses. Date range is inclusive in the device's time zone. CSV includes every matching record (UTC timestamps); browser PDF/print includes summaries and the current register page only. Meeting notes and agendas are excluded.

## 5. Platform operator workflow

1. The server operator configures PLATFORM_ADMIN_KEY as a random secret of at least 32 characters. Open /platform, enter that key and select Unlock platform. This is separate from institution login, not a named super-admin account.
2. Create institution: enter name, unique lowercase code, initial administrator name/email/password (12–72 bytes), package and user cap. Provision institution. The code determines the sign-in URL.
3. Send the institution code and initial credentials securely to the administrator. Each named institution starts with account approval enabled.
4. Edit package or user cap in the institution list. The cap includes administrators and pending accounts. Reducing a cap does not remove existing users; it prevents further registrations when at/over the cap.
5. To suspend, select Suspended and Save changes, then confirm. New requests are blocked, and the email worker skips that institution. Already in-flight requests may finish. Reactivate to restore access.
6. Select Lock when done. The key is kept in page memory only. The original default workspace is not listed as a named institution. Packages are manual; billing and renewals are not implemented.

## 6. Status definitions

| Status | Meaning |
| --- | --- |
| Pending (Submitted in API) | Awaiting teacher approval; time reserved |
| Approved | Confirmed appointment |
| Rejected | Teacher declined; linked slot released |
| Cancelled | Appointment cancelled; linked slot released |
| Completed | Teacher recorded a completed meeting after its end |
| No-show | Teacher recorded a missed meeting after its end |

## 7. Troubleshooting

- Sign-in fails: check the institution code, credentials, account approval and institution activation. Contact the institution administrator.
- No slots: teacher may have no free future slots, filters may exclude them, or institution rules may block them.
- Booking conflict: refresh the teacher list and choose another slot; another user may have reserved it first.
- Reschedule blocked: check status, notice period and alternative slots. Legacy appointments without a linked slot require administrative reconciliation.
- Incorrect time: check device time zone; office hours/holidays are evaluated in the institution's configured zone.
- No email: in-app notifications work independently; email requires server credentials, institution opt-in and a running worker.
- Report empty: widen date range or clear filters. Reports include the appointment's scheduled start, not creation date.
- Local app unavailable: check Docker, backend terminal, frontend terminal and environment files. Refer to README.
