# Local test database seeder

The seeder is additive and idempotent for the active sample schedule. It uses upserts and never clears collections. It refuses non-local hosts or database names other than `appointment-app-test`.

Run with local MongoDB listening on port 27017:

```powershell
npm run seed
```

The seeder does not use the application's `.env` `MONGO_URI`. It creates development passwords and a local JWT secret in `%LOCALAPPDATA%\ts-appointment\manual-test-credentials.json`, outside the repository. The script does not print passwords. Keep that file private; `npm run dev` reads it automatically.

The current sample set contains 1 admin, 3 teachers with courses and availability, 3 students with profiles, and 4 related appointments in submitted, approved, and rejected states. Appointment slots are in the next few days. Re-running the seed in the same sample window leaves the sample counts unchanged.

For testing outside the app, inspect the external credentials file for the account email/password pairs. Never copy it into the repository.

