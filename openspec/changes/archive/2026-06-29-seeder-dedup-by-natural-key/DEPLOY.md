# DEPLOY — seeder-dedup-by-natural-key

**There is NO production data, so there is NO destructive migration.** The root-cause fix (natural-key `conflictAttributes` + backing UNIQUE indexes + deterministic v5 ids) makes a fresh database correct by construction.

---

## Fresh database (the normal case)

Deploy the application code (regenerated models + seeders) and boot it. No extra steps:

- The `IamPermissionModel` carries `{ fields: ['name'], unique: true }` and the `IamBoundedContextModel` carries `{ fields: ['root'], unique: true }`. On a clean database these UNIQUE indexes are created when Sequelize syncs the model — no duplicates exist to block them.
- The regenerated seeders use `conflictAttributes: ['name']` (permissions) / `conflictAttributes: ['root']` (bounded contexts) and deterministic UUID v5 ids for each bounded context and its `.access` permission. The id never rotates between regenerations, so the seeder never inserts a duplicate.

Result: clean boot, no `ON CONFLICT` error, no duplicate `name`/`root` rows.

---

## Environment that already has duplicate rows

Any non-production environment that still holds duplicate `iam_permission` (by `name`) or `iam_bounded_context` (by `root`) rows from the old `conflictAttributes: ['id']` behavior is **rebuilt clean** — drop and recreate the database, then deploy as above. It is NOT migrated in place; no destructive dedup script is run.

This is safe because the only such environments are local/dev databases (no production data exists), and the root cause — `id` churn between regenerations — is already fixed, so the rebuilt database stays duplicate-free.

---

## Files delivered by this change

| File | Purpose |
|------|---------|
| `backend/src/@app/iam/permission/infrastructure/sequelize/iam-sequelize-permission.model.ts` | Adds `{ fields: ['name'], unique: true }` index. |
| `backend/src/@app/iam/bounded-context/infrastructure/sequelize/iam-sequelize-bounded-context.model.ts` | Adds `{ fields: ['root'], unique: true }` index. |
| `backend/src/@api/{bc}/{bc}.seeder.ts` (9 files) | Regenerated with `conflictAttributes: ['name'/'root']`. |
| `backend/src/@app/{bc}/{bc}.seed.ts` (9 files) | BC id and `.access` permission id are deterministic UUID v5. |
