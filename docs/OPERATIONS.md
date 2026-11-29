# Operations and deployment notes

## Local development

Use README quick start. Docker Compose currently provisions MongoDB only, not production frontend/backend containers. It binds port 27017 to localhost without database authentication for development. Do not expose it publicly. A replica set is required for transactions. Use separate environment and database per environment, secure credentials and TLS for production.

The original default workspace remains in the configured root database. Named institutions are registered there and use deterministic separate database names on the same cluster. The service credential can access all tenant databases; database separation is application isolation, not independent security principals. Back up the registry and all tenant databases together. Do not rename the root database without a migration plan. Legacy appointments without linked reservation IDs require manual review; do not automatically release guessed reservations. Never use docker compose down -v on a database you want to keep.

## Environment

| Variable | Scope | Purpose |
| --- | --- | --- |
| MONGO_URI | Backend | Replica-set URI |
| JWT_SECRET | Backend | Random signing secret |
| REACT_APP_FRONTEND_URL | Backend | Exact allowed frontend origin |
| PORT | Backend | API port (9291) |
| PLATFORM_ADMIN_KEY | Backend | Optional random operator key, at least 32 characters |
| EMAIL_WORKER_ENABLED | Backend | Optional email worker, false by default |
| RESEND_API_KEY | Backend | Optional provider secret |
| EMAIL_FROM | Backend | Verified sending address |
| APP_PUBLIC_URL | Backend | Public frontend URL for emails |
| REACT_APP_BACKEND_URL | Frontend | API base URL including /api |
| PORT | Frontend | Development port (3001) |

Keep secrets out of Git and frontend builds. Use a supported Node LTS, MongoDB replica set, HTTPS and appropriate credential permissions for hosted deployment. The frontend uses browser routing, so the host must serve index.html for application routes. The email worker needs an always-running backend.

## Optional email

Use Resend only after validating its current quotas, pricing and sender requirements. Verify sending domain/address and recipient email ownership through operational procedures; the app does not verify recipient ownership. Set server-only EMAIL_WORKER_ENABLED=true, RESEND_API_KEY, EMAIL_FROM and APP_PUBLIC_URL. Restart the backend, enable email in institution Settings, and choose 0–1440 reminder minutes. Both switches are required. Keep disabled for demos or real addresses without consent.

The queue stores events in the transaction, checks reminders every minute, retries transient failures up to a limit, uses leases and idempotency keys, and expires pending jobs after 12 hours. No historical events are backfilled. Delivery is not guaranteed while the server sleeps. Reminders are rechecked before sending, but a simultaneous change may still produce an outdated notification. Sent means provider accepted; no bounce or inbox delivery verification is implemented. Only generic status, scheduled time and sign-in link are sent; no participant names, agendas or notes. Provider credentials/live sending have not been tested in CI.

## Report definitions

Completion = completed / all filtered records; cancellation = cancelled / all filtered records; attendance = completed / (completed + no-show). Empty denominators show a dash. Filters apply to scheduled date, not creation date. Max ~1 year and 5,000 records per query; narrow the date range if necessary. CSV includes all filtered records, UTC times and formula escaping; PDF uses browser printing and shows current register page only.

## Before production

- Review independent security tests, platform key restrictions/rotation, rate limits, password recovery, token revocation, email verification and admin audit trail. Restrict /platform and its API at the reverse proxy; platform operator authentication currently uses a single shared credential.
- Validate cross-tenant requests, concurrency, quota races, account approval, suspension and legacy records.
- Set up TLS, database authentication, least privilege, secret rotation, monitoring, logs, alerts, automated backups and tested restores. Back up platform registry, original workspace and all named databases. Establish retention and privacy requirements for student records.
- Deploy built frontend and backend with correct API URL/CORS, production routing and health checks. Verify mail provider in a controlled environment with consenting test recipients.
- Run CI and manual role-based acceptance tests. Check desktop/mobile/accessibility and run load tests. Ensure no known demo credentials or demo fixtures are deployed publicly.
- Document a rollback plan and database migrations before merging/releasing.

No automated billing, payment collection, subscription renewal or per-feature entitlements are implemented. No two-way Google Calendar sync. No production deployment, external security certification or real email delivery is claimed.
