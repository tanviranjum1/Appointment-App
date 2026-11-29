# Development instructions

- Read README.md, docs/OPERATIONS.md and docs/TEST_DATA.md before changing the application.
- Preserve React/MUI/Redux authentication state, Express and MongoDB. Use tenant-aware models and request context; platform registry is separate. Never accept a client-supplied tenant claim as authorization.
- Keep booking ownership, slot reservation, status transitions, quota enforcement and settings validation server-side. Preserve appointment history and avoid destructive database migrations.
- Keep secrets out of Git. Do not enable real email for demo accounts. Demo seed may run only against the guarded local demo database. Integration tests require a disposable _test database.
- Run npm test, npm --prefix CLIENT test -- --watchAll=false --runInBand, npm --prefix CLIENT run build, npm run test:integration with the disposable test URI, and demo seed/reset in a local demo database before merging.
- Use docs/TEST_DATA.md for manual user workflows. Distinguish verified tests from unrun checks. Update README and the manual when capabilities change. Do not reintroduce superseded frontend modules or legacy slot-booking endpoints.
