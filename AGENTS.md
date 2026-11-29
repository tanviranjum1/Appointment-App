# Development instructions
- Keep React/MUI/Redux, Express and MongoDB; use existing API conventions.
- Read README.md before changes. Keep appointment ownership and status rules server-side.
- Do not delete or rewrite historical appointments or commit .env files.
- Run npm test and npm --prefix CLIENT run build before merging; use a seeded disposable MongoDB for integration tests.
- Verify same-slot concurrency, failed booking recovery, role permissions and legacy records before deploying.
