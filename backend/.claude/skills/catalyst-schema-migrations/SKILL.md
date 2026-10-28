---
name: catalyst-schema-migrations
description: >
  Teaches the two-stage drizzle-kit schema migration workflow — `drizzle-kit generate` (offline,
  diffs `*.schema.ts` against the last `snapshot.json`, NEVER against the database) and `migrate()`
  applied at boot by `DrizzleMigrationsRunner` (gated by `DATABASE_MIGRATE_ON_BOOT`, default
  `true`), which matches pending migrations by FOLDER NAME against
  `drizzle.__drizzle_migrations.name`, runs them all in ONE transaction with NO advisory lock. Also
  covers the `db:generate` / `db:migrate` / `db:check` / `db:query` scripts — the last one being the
  read-only path an agent uses to inspect the LIVE Postgres catalog with no `psql` in its
  environment — `generate` vs `migrate` vs `push` (push is prototyping-only, never point it at a
  shared database), the `DATABASE_MIGRATIONS_SCHEMA`/`_TABLE` journal location and its
  restricted-hosting gotcha, and verified failure modes (hand-edited `migration.sql` without a
  regenerated snapshot, worktrees sharing a dev database with migrate-on-boot, Postgres index-name
  collisions, the CLI distributing `.schema.ts` definitions but never migrations). Trigger: creating
  or editing any `*.schema.ts` under `src/@app/*/*/infrastructure/drizzle/`; running or reasoning
  about `drizzle-kit generate|migrate|push`, `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:check`,
  `pnpm db:query`; needing to read the live Postgres catalog or a row count from a headless session
  with no `psql`; a PR failing `schema-drift-check.yml`; touching `DrizzleMigrationsRunner`,
  `drizzle-migrations.module.ts`, or `drizzle-migrations-journal.config.ts`; deciding whether a
  database change needs a migration at all; the words "migration", "migración", "schema drift",
  "snapshot.json", "drizzle-kit", or "`__drizzle_migrations`" — EVEN IF the user only says "I added
  a field to the schema" or "the boot is applying migrations twice". Does NOT cover ad-hoc `ALTER`s
  or one-shot data backfills routed through the `tools` BC's declarative migrations table (see
  `catalyst-tools`), nor the Aurora YAML → `.schema.ts` codegen itself (see `catalyst-schema` in the
  monorepo root).
license: MIT
metadata:
  author: aurora
  version: '1.0'
---

## When to Use

- Adding, removing, or changing a column/table/index in any `*.schema.ts` (drizzle-kit owns full
  schema DDL for the app; see [Decision summary](#decision-summary)).
- Deciding whether to run `db:generate`, `db:migrate`, `db:check`, or (almost never) `push`.
- A teammate reports `drizzle-kit generate` asking interactive hints it shouldn't, or CI failing
  `schema-drift-check.yml`.
- Configuring `DATABASE_MIGRATE_ON_BOOT` or `DATABASE_MIGRATIONS_SCHEMA`/`_TABLE` for a new
  environment (especially a restricted-privilege hosting).
- Reviewing a PR that touches `backend/src/database/migrations/drizzle/**` by hand.

## When NOT to Use

- A one-shot data backfill, or an `ALTER` you want activated/rolled back independently of app
  deploys → that's the `tools` BC's own migrations table (`database/migrations/<NNN>_<slug>.sql`,
  flat layout, no drizzle-kit involved) — see `backend/.claude/skills/catalyst-tools/SKILL.md`.
- Editing the Aurora YAML that generates the `.schema.ts` in the first place → `catalyst-schema`
  (monorepo root). This skill starts once the `.schema.ts` already exists on disk.
- Local, throwaway prototyping where you'll `drop database` before anyone else looks at it → `push`
  is acceptable there and only there (see the table below).

## The two-stage mechanism

Aurora's database schema is DDL-only, driven exclusively by drizzle-kit — there is no runtime
auto-sync. Two independent moments:

1. **`drizzle-kit generate` (offline, author-time).** Diffs the `*.schema.ts` files matched by the
   `schema` glob in `backend/drizzle.config.ts` against the **last `snapshot.json`** written to
   `src/database/migrations/drizzle/<timestamp>_<name>/` — never against a live database. No DB
   connection is opened. Writes a new folder with `migration.sql` (the DDL) + `snapshot.json` (the
   new baseline for the _next_ diff). If the diff is ambiguous (e.g. a rename), it exits with
   interactive hints (exit code 2) instead of guessing.
2. **`migrate()` at boot (online, deploy-time).** `DrizzleMigrationsRunner`
   (`src/@config/drizzle/drizzle-migrations.module.ts`) calls
   `migrate(db, { migrationsFolder, ...journalConfig })` from `drizzle-orm/node-postgres/migrator`
   inside `OnModuleInit` — before any `OnApplicationBootstrap` seeder runs. It reads every migration
   folder on disk and decides what's pending by comparing the **folder name** against the `name`
   column of `drizzle.<schema>.__drizzle_migrations` (`getMigrationsToRun` in drizzle-orm
   `1.0.0-rc.5`, verified) — the sha256 hash is recorded but never consulted to decide. All pending
   migrations run in **one transaction**, but **without an advisory lock**: two replicas booting
   concurrently can both start applying, and the loser crashes its boot (no data corruption, just a
   failed boot). Gated by `DATABASE_MIGRATE_ON_BOOT` (absent or `'true'` → migrates; `'false'` →
   logs and no-ops).

The practical consequence: renaming a migration folder is safe (a DB that already applied it, under
the old name, will just get a new row — but `pnpm db:migrate`/boot on a DB that never applied it
runs the regenerated SQL, which describes the same end state). What is NOT safe is editing
`migration.sql` by hand without regenerating `snapshot.json` — see [Gotchas](#gotchas-verified).
When the MODEL itself does not change and only DDL/data must run (a data-only backfill, a
hand-written index tweak), `--custom` is the supported way in: see the table below.

## generate vs migrate vs push

| Command                                                                  | Diffs against                                        | Touches the DB?                                | Use it for                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `drizzle-kit generate` (`pnpm db:generate --name <x>`)                   | last `snapshot.json`                                 | No                                             | Authoring a new migration after editing `*.schema.ts`. The only path that produces a reviewable, committable `migration.sql`.                                                                                                                                                       |
| `drizzle-kit generate --custom` (`pnpm db:generate --name <x> --custom`) | nothing (no `*.schema.ts` diff)                      | No                                             | The MODEL doesn't change, only DDL/data must run. Creates the folder with an EMPTY `migration.sql` to fill in and a `snapshot.json` correctly CHAINED to the previous one (new `id`, `prevIds` pointing at it) — measured (T-6.1): never hand-copy or hand-edit a snapshot instead. |
| `migrate()` (`pnpm db:migrate`, or automatically at boot)                | `drizzle.__drizzle_migrations.name` on the target DB | Yes (DDL apply)                                | Applying already-generated, already-committed migrations. Never diffs schema — it only replays files that exist on disk.                                                                                                                                                            |
| `drizzle-kit push`                                                       | live DB schema directly                              | Yes (writes DDL immediately, no file produced) | **Local, disposable prototyping only.** It is interactive/destructive on renames and produces **no artifact** — nothing to review, commit, or replay elsewhere.                                                                                                                     |

**Never point `push` at a shared database** (dev, staging, prod). If the change is meant to survive
past your own machine, it has to become a migration — that is the entire reason this workflow
exists: a `migration.sql` you can read in a PR, and a `snapshot.json` that keeps the next `generate`
honest. This project deliberately does **not** wire `push` to any script or CI job.

## Scripts (`db:*`)

Defined in `backend/package.json`, proxied from the monorepo root (`pnpm db:generate` etc. delegate
to `pnpm --filter aurora-back db:<x>`).

| Script                                       | What it does                                                                                                                                                                                                                                                                                                                                        | When                                                                                                                                                                                                       |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:generate --name <descriptive-name>` | Wraps `drizzle-kit generate`; **`--name` is mandatory** — refuses to run without it. Bare `drizzle-kit generate` silently invents a random nickname (`busy_mystique`) instead of failing, which is exactly the gap that let an unreviewable, unnamed migration slip through in the incident this workflow repairs.                                  | After editing any `*.schema.ts`.                                                                                                                                                                           |
| `pnpm db:migrate`                            | Applies pending migrations **without starting the Nest app**, reusing the exact same `migrate()` call the boot runner uses (`backend/scripts/db/migrate.ts`), including the same journal-location resolution (`drizzle-migrations-journal.config.ts`). Loads `.env` with a minimal hand-rolled parser (no `dotenv` dependency in `backend/`).       | Deploys with `DATABASE_MIGRATE_ON_BOOT=false` (see below), or applying by hand without booting Nest.                                                                                                       |
| `pnpm db:check`                              | Runs a probe `generate --name db-check-drift-probe` in a try/finally, detects whether a new migration folder got created (or drizzle-kit asked for hints, exit 2) — either means drift — and **always deletes the probe folder** before exiting, success or failure. Fully offline, no DB needed. Exit 0 = no drift; exit ≠ 0 = drift or ambiguity. | CI (`schema-drift-check.yml`, runs on PRs touching `*.schema.ts` or the migrations folder) and locally before opening a PR.                                                                                |
| `pnpm db:query "<SQL>"`                      | Runs one read-only `SELECT`/`WITH` statement against the live database — rejects anything else (embedded `;`, multiple statements, any non-`SELECT`/`WITH` keyword) before opening a connection, then executes inside `BEGIN TRANSACTION READ ONLY` / `COMMIT`. Add `--json` for machine-readable output; default is a formatted table.             | Inspecting the live Postgres catalog or row data when `*.schema.ts` and the migrations journal don't answer the question — see [Catalog discovery with `db:query`](#catalog-discovery-with-dbquery) below. |

Implementation: `backend/scripts/db/{generate,migrate,check,query}.ts`, run via `tsx`.

## Catalog discovery with `db:query`

A headless worker has no `psql` (or any interactive database client) in its environment. `db:query`
is how an agent inspects the LIVE database when `*.schema.ts` and the migrations journal do not
answer the question — what a legacy column's real Postgres type is, whether an ENUM type is still
attached to anything, how many rows match a condition — without a client and without write access.

A worked case: `openspec/changes/archive/2026-09-08-normalize-legacy-native-enums/design.md`
(decision **D5**) hits exactly this wall. The `sap-integration` BC declares three `enum` columns in
its YAML, but the database has four `enum_sap_integration_*` types — the fourth can only be found by
querying the catalog:

```sql
-- 1. Tipos ENUM del esquema y la columna que los usa
SELECT c.relname AS tabla, a.attname AS columna, t.typname AS tipo
FROM pg_type t
JOIN pg_namespace n ON n.oid = t.typnamespace
LEFT JOIN pg_attribute a ON a.atttypid = t.oid AND a.attnum > 0 AND NOT a.attisdropped
LEFT JOIN pg_class c ON c.oid = a.attrelid
WHERE t.typtype = 'e' AND n.nspname = 'public'
ORDER BY t.typname;
```

Read-only is enforced by three layers. The **primary** control is the connecting role: `db:query`
connects with `DATABASE_QUERY_USER` / `DATABASE_QUERY_PASSWORD`, a dedicated role that must not be a
superuser. `runReadOnlyQuery()` in `query.ts` probes the live connection right after opening it and
aborts if the role turns out to be a superuser or a member of a server-file role
(`pg_read_server_files` / `pg_write_server_files` / `pg_execute_server_program`) — the property this
control depends on is measured against the actual connection, not trusted from configuration. There
is no fallback to `DATABASE_USER`: if `DATABASE_QUERY_USER` is absent, `db:query` refuses to run.

Set the role up once per environment:

```sql
CREATE ROLE catalyst_readonly LOGIN PASSWORD '<put it in SOPS, not here>';
GRANT CONNECT ON DATABASE <database> TO catalyst_readonly;
GRANT USAGE ON SCHEMA public TO catalyst_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO catalyst_readonly;
-- The migrations journal (`drizzle.__drizzle_migrations` by default — see
-- DATABASE_MIGRATIONS_SCHEMA/_TABLE below) lives in its OWN schema, not `public`. "Which
-- migrations has this database applied?" is the most obvious question this tool exists to
-- answer, and it fails with "permission denied for schema drizzle" without this grant.
GRANT USAGE ON SCHEMA drizzle TO catalyst_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA drizzle TO catalyst_readonly;
-- `FOR ROLE` is load-bearing, not decoration: migrations run as DATABASE_USER, not as the
-- superuser pasting this snippet. `ALTER DEFAULT PRIVILEGES` with no `FOR ROLE` only covers
-- tables the CURRENT role (the one running this statement) creates later — it says nothing
-- about tables DATABASE_USER creates. Without `FOR ROLE`, the very next `pnpm db:migrate`
-- creates a table catalyst_readonly cannot read, which is exactly what this line exists to
-- prevent.
ALTER DEFAULT PRIVILEGES FOR ROLE <the DATABASE_USER role, e.g. catalyst_app> IN SCHEMA public
  GRANT SELECT ON TABLES TO catalyst_readonly;
```

No grant is needed for `pg_catalog` — PostgreSQL grants `USAGE` on it to `PUBLIC` by default, which
is why catalog discovery (the D5 example above) works with nothing more than `SELECT` privileges on
`public`.

Two more layers back the role up, for the case where it turns out to be more privileged than
intended: `validateReadOnlyQuery()` rejects anything but a single `SELECT`/`WITH` statement — plus a
denylist of filesystem/host-reaching functions (`DENIED_SQL_FUNCTIONS` in `query.ts`) — before a
connection even opens. The query then still runs inside `BEGIN TRANSACTION READ ONLY`, which makes
Postgres refuse any statement whose plan modifies data — **writes only, not reads**.

The role fixes filesystem/host access, not column-level exposure: it still holds `SELECT` on every
table, so nothing above stops it from reading a `password`/`secret`/token column raw. See the
callout below for what does.

> **Use `db:query` for the catalog and for row counts — type names, column names, constraint names,
> `count(*)`. That is what it is for.**
>
> **Never paste result rows containing real data into a task note, a task comment, a commit message,
> or a PR body.** The repository is private, so the audience is repository collaborators, not the
> internet — but `scripts/backlog/close.ts`'s `composePrBody` splices a worker's Implementation
> Notes verbatim (through `sanitizeCommentBody`, which strips stray `---` lines and truncates — it
> does not redact) into the body of a GitHub pull request that every collaborator can read. Report a
> shape or a number ("4 columns still use a native enum", "1 340 rows"), never the rows themselves.
>
> `db:query` also reads columns RAW, bypassing the `@Format` masking that hides `password` /
> `secret` / token columns on every API read (`BR-IAM-USER-001`, `BR-IAM-USER-002`) — a `SELECT *`
> over `iam_user` or `o_auth_credential` returns exactly what the API refuses to return. Name the
> columns you need instead of `SELECT *`.

## Boot gating: `DATABASE_MIGRATE_ON_BOOT`

Default (absent, or `'true'`) preserves current behavior: `DrizzleMigrationsRunner.onModuleInit()`
migrates on every boot — fine for dev, and for single-instance deploys. Set
`DATABASE_MIGRATE_ON_BOOT=false` for **multi-replica production**: since `migrate()` has no advisory
lock, concurrent replica boots racing the same migration can crash the loser. The supported pattern
there is running `pnpm db:migrate` as an explicit, privileged deploy step **before** replicas start,
with the app itself running under the restricted runtime credentials.

### Restricted-hosting gotcha (Plesk-style, no `CREATE` privilege)

Verified empirically: `migrate()` executes `CREATE SCHEMA IF NOT EXISTS` **unconditionally** —
Postgres checks the `CREATE` privilege on the database _before_ checking whether the schema already
exists, so the statement is denied for a restricted user even when the target schema is already
there (including `public`). Configuring `DATABASE_MIGRATIONS_SCHEMA`/`_TABLE` does **not**, by
itself, make `migrate()` work under a restricted user. The supported pattern is the same one as
multi-replica prod: `DATABASE_MIGRATE_ON_BOOT=false` + `pnpm db:migrate` run with privileged
credentials at deploy time.

## Journal location: `DATABASE_MIGRATIONS_SCHEMA` / `DATABASE_MIGRATIONS_TABLE`

Both optional, defaulting to drizzle-orm's own defaults (`drizzle` / `__drizzle_migrations`) — when
the env var is absent, the key is omitted from the config object entirely rather than defaulted to
the literal string, so there is exactly one place (`drizzle-orm` itself) that owns the default
value. Resolved by `resolveDrizzleMigrationsJournalConfig()` in
`src/@config/drizzle/drizzle-migrations-journal.config.ts` — the **single shared point** consumed by
both `DrizzleMigrationsRunner` (via `ConfigService`) and `pnpm db:migrate` (via `process.env`). If
the two paths resolved this independently and diverged, each would track its own journal and
re-apply migrations the other one already ran.

**Gotcha: never change these after the first `migrate()` on an environment.** A DB that already has
migrations recorded in `drizzle.__drizzle_migrations` and then gets pointed at a different
schema/table sees an **empty** journal there — `migrate()` will replay every migration from scratch.
Decide once per environment, before the first boot.

## Gotchas (verified)

1. **Hand-edited `migration.sql` without regenerating `snapshot.json` → stale snapshot → phantom
   hints for the whole team.** This is the exact incident that motivated this workflow: someone
   edited a `migration.sql` by hand (renamed some indexes) without regenerating the accompanying
   `snapshot.json`, so every subsequent `drizzle-kit generate` anywhere on the team saw a schema
   that didn't match the recorded snapshot and produced dozens of interactive "rename or create?"
   hints. **Resync procedure** (full steps in `src/database/migrations/drizzle/README.md`): delete
   the corrupted folder, temporarily move out any in-flight `.schema.ts` that shouldn't enter this
   diff, regenerate with `db:generate` (must come out with **zero** hints), then rename the
   resulting folder back to the **exact original name** — `migrate()` matches by folder name against
   `__drizzle_migrations.name`, so a database that already applied the old name skips it after the
   rename; only a database that never applied it runs the (equivalent) regenerated SQL. **When the
   model doesn't change and you only need to add hand-written DDL/data, don't repeat this incident
   by hand-copying a snapshot** — `pnpm db:generate --name <x> --custom` produces a correctly
   chained `snapshot.json` plus an empty `migration.sql` for you to fill in (measured, T-6.1: a
   hand-copy without `cp` truncated a 432 KB snapshot to 167 bytes).
2. **Worktrees share the dev database, and migrate-on-boot runs automatically.** Booting a
   feature-branch worktree with `DATABASE_MIGRATE_ON_BOOT` at its default `true` applies that
   branch's unmerged migrations to the shared dev database immediately — before anyone reviewed the
   PR, and before the branch might even be finished. Treat this as a fact of the environment, not a
   bug: check `git status`/`git log` on `src/database/migrations/drizzle/` before assuming the dev
   DB only reflects `main`.
3. **Postgres index names share a namespace per schema.** Two unrelated migrations that both emit an
   index called `row_id_key` collide the moment both run against the same schema — Postgres index
   names are unique per schema, not per table. Always qualify: `<table>_<columns>_idx` (or similar),
   and keep it under 63 characters (Postgres identifier limit — anything longer gets silently
   truncated, which can itself cause an unexpected collision). A CLI template regression once
   emitted short, colliding index names across BCs — run something like `uniq -c` over the index
   names in any new `migration.sql` before committing it.
4. **The catalyst CLI distributes schema _definitions_, never migrations.** `catalyst generate`
   writes/updates `*.schema.ts` files; it does not run `drizzle-kit generate` for you. After
   installing or regenerating a module that touches `infrastructure/drizzle/*.schema.ts`, you still
   owe the repo a `pnpm db:generate --name <x>` — `db:check`/CI will catch it if you forget, but
   don't rely on that as your workflow.
5. **The Sequelize-era env vars are gone — there is no runtime auto-sync anymore.**
   `DATABASE_SYNCHRONIZE` / `DATABASE_SYNCHRONIZE_ALTER` (plus the unrelated dead
   `DATABASE_DIALECT`/`DATABASE_STORAGE`/`DATABASE_SOCKET`) have zero references in core-back and
   have been removed from `.env`. All schema DDL now arrives exclusively through committed
   migrations — if you're looking for "where does the schema get synced", the answer is "it doesn't;
   it gets migrated."

## Decision summary

| You need…                                                                                       | Reach for                                                        | Authored where                                                                           |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| A column/table/index change on any BC's aggregate                                               | drizzle-kit (`db:generate` → review `migration.sql` → commit)    | `*.schema.ts` (CLI-generated) + `src/database/migrations/drizzle/`                       |
| A one-shot data backfill or an `ALTER` you want to activate/roll back independently of a deploy | `tools` BC migrations                                            | `src/database/migrations/<NNN>_<slug>.sql` (flat, no drizzle-kit) — see `catalyst-tools` |
| Local throwaway prototyping, DB you're about to drop anyway                                     | `drizzle-kit push` (never scripted, never CI, never a shared DB) | n/a — no artifact produced                                                               |

## Commands

```bash
# Author a migration after editing *.schema.ts
pnpm db:generate --name add-invoice-line-items

# Apply pending migrations without booting Nest (deploy step / manual apply)
pnpm db:migrate

# Offline drift check — no DB required (what CI runs on schema-touching PRs)
pnpm db:check

# Read-only catalog lookup — no psql needed
pnpm db:query "SELECT typname FROM pg_type WHERE typtype = 'e'"

# Same, machine-readable
pnpm db:query "SELECT typname FROM pg_type WHERE typtype = 'e'" --json
```

## Resources

- **Operational source of truth**: `backend/src/database/migrations/drizzle/README.md` — full resync
  procedure, baseline-stamp procedure for pre-existing databases, and the known baseline limitation
  on a virgin DB.
- **Runner**: `backend/src/@config/drizzle/drizzle-migrations.module.ts`.
- **Journal config**: `backend/src/@config/drizzle/drizzle-migrations-journal.config.ts`.
- **drizzle-kit config**: `backend/drizzle.config.ts` (schema glob, output folder, credentials).
- **CI gate**: `.github/workflows/schema-drift-check.yml`.
- **`tools` BC migrations (different mechanism)**: `backend/.claude/skills/catalyst-tools/SKILL.md`.
