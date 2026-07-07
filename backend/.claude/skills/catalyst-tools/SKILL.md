---
name: catalyst-tools
description: >
  Platform tooling provided by the `tools` bounded context — three reusable capabilities you should
  reach for instead of reinventing them: key-value (runtime application-wide config / feature flags /
  encrypted secrets), procedures (lifecycle of Postgres FUNCTIONs / PROCEDUREs / TRIGGERs), and
  migrations (DDL/DML schema evolution with activation + rollback). Trigger: whenever a design needs
  to STORE OR READ configuration at runtime, persist a feature flag, keep an encrypted credential,
  SEED a BC's configuration keys at bootstrap, INSTALL OR VERSION a stored procedure / function /
  trigger, or EVOLVE THE DATABASE SCHEMA / run a one-shot data migration — EVEN IF the user does not
  name the `tools` BC. Also fires when you see `TOOLS_KEY_VALUE_CONFIG`, `IToolsKeyValueConfig`,
  `TOOLS_KEY_VALUE_SEEDER`, `IToolsKeyValueSeeder`, files under `database/migrations/` or
  `database/procedures/`, or `run-scripts` endpoints. Does NOT cover the webhook module (not yet
  implemented) and does NOT replace `catalyst-cross-bounded-context-ports` for the wiring mechanics —
  it points there.
license: MIT
metadata:
  author: aurora
  version: '1.0'
---

## When to Use

Reach for this skill at **design time**, before hand-rolling infrastructure. The `tools` BC already
provides three battle-tested capabilities. Ask yourself, while shaping any feature:

- "Does this need a value that changes without a redeploy?" → **key-value**
- "Does this need DB-side logic (a function, trigger, heavy calc in SQL)?" → **procedures**
- "Does this change the schema, or backfill/transform existing data?" → **migrations**

The decisive difference is **how each is consumed**, and it changes how you design:

| Need                                                                     | Tool           | Nature                         | How you consume it                                                                 |
| ------------------------------------------------------------------------ | -------------- | ------------------------------ | ---------------------------------------------------------------------------------- |
| Config modifiable without redeploy, feature flag, encrypted credential   | **key-value**  | **Runtime** (you call it)      | Inject the port `TOOLS_KEY_VALUE_CONFIG` and call `getKeyValue` / `setKeyValue`    |
| Install / version a Postgres FUNCTION, PROCEDURE or TRIGGER              | **procedures** | **Declarative (boot) + API**   | Drop a `.sql` file on disk; the boot seeder registers it; activate + `run-scripts` |
| Add/alter a column, create a table, one-shot data migration             | **migrations** | **Declarative (boot) + API**   | Drop a `.sql` file on disk; the boot seeder registers it; activate + `run-scripts` |

`tools` is a pure infrastructure provider: it depends on no other BC and is consumed by all of them.
Its only cross-BC surface is the key-value port (see [Critical: cross-BC access](#critical-cross-bc-access)).

> The **webhook** module is declared in YAML but has **no backend implementation yet** — out of
> scope. Do not assume it works.

---

## key-value — runtime configuration store

**What it is.** A typed, application-wide configuration store. Any BC can read or write a value by
key without coupling to env vars or hardcoded constants. Aggregate: `ToolsKeyValue`
(`cliter/tools/key-value.aurora.yaml`).

**When to choose it.** SMTP settings, feature toggles, third-party API base URLs, integration
config objects, and — crucially — **secrets** (type `SECRET` is encrypted at rest with the Aurora
private key and decrypted on read). Prefer it over env vars when the value should change at runtime
without a redeploy.

### Critical: cross-BC access

key-value is reached **only** through its hexagonal port — never by injecting the service. The token
`TOOLS_KEY_VALUE_CONFIG` is registered globally via `BridgesModule`, so any module can inject it with
no extra imports. This is the canonical cross-BC pattern; the mechanics (why a port, where the
adapter lives) are in `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` — read
it before wiring.

```ts
// In any consumer service — inject the PORT, not ToolsKeyValueConfigService.
import { Inject, Injectable } from '@nestjs/common';
import {
  IToolsKeyValueConfig,
  TOOLS_KEY_VALUE_CONFIG,
} from '@bridges/tools/key-value/ports';
import { ToolsKeyValueTypeEnum } from '@api/graphql'; // canonical codegen enum

@Injectable()
export class SendEmailService {
  constructor(
    @Inject(TOOLS_KEY_VALUE_CONFIG)
    private readonly config: IToolsKeyValueConfig,
  ) {}

  async resolveHost(): Promise<string | null> {
    // Returns null (not a throw) when the key is missing or isActive=false.
    const host = await this.config.getKeyValue('email.smtp.host');
    return host as string | null;
  }

  async enableFeature(): Promise<void> {
    await this.config.setKeyValue('features.new-checkout.enabled', true, ToolsKeyValueTypeEnum.BOOLEAN);
  }
}
```

Port surface:

```ts
getKeyValue(key: string): Promise<unknown>;
setKeyValue(key: string, value: unknown, type: ToolsKeyValueTypeEnum): Promise<void>;
```

### Bootstrap seeding: `TOOLS_KEY_VALUE_SEEDER` (write port, boot-time)

When a BC needs its configuration keys to **exist from boot** (seeded with `value: null` and a
`description`, so operators can fill them via the admin UI), do NOT loop `setKeyValue` in the
seeder — use the dedicated seeder port, the exact same pattern as the IAM seeder ports
(`IAM_BOUNDED_CONTEXT_SEEDER` / `IAM_PERMISSION_SEEDER`):

```ts
// In a BC seeder (OnApplicationBootstrap) — e.g. business-partner-portal.seeder.ts
import {
  type IToolsKeyValueSeeder,
  TOOLS_KEY_VALUE_SEEDER,
} from '@bridges/tools/key-value/ports';

constructor(
  @Inject(TOOLS_KEY_VALUE_SEEDER)
  private readonly keyValueSeeder: IToolsKeyValueSeeder,
) {}

async onApplicationBootstrap(): Promise<void> {
  // keyValues: ToolsCreateKeyValueInput[] exported from <bc>.seed.ts —
  // fixed UUIDs, value: null, isCached, isActive, description.
  void this.keyValueSeeder.seedAll(keyValues, {
    conflictTarget: ['id'],
    conflictUpdateFields: ['key', 'type', 'description'], // NEVER 'value': preserves operator-set values
  });
}
```

Port surface: `seedAll(items: ToolsCreateKeyValueInput[], options: RepositoryOptions): Promise<void>`
(DTO reused verbatim from `@api/graphql`). Idempotent upsert; excluding `value` from
`conflictUpdateFields` is what makes re-boots safe after an operator sets real values. Adapter:
`@bridges/tools/key-value/adapters/tools-key-value-seeder.adapter.ts` (wraps
`ToolsCreateKeyValuesHandler`); wiring: `@bridges/providers/tools-key-value-seeder.bridge.ts`.
Reference consumer: `backend/src/@api/business-partner-portal/business-partner-portal.seeder.ts`.

Rule of thumb: **runtime read/write → `TOOLS_KEY_VALUE_CONFIG`; declaring a BC's config keys at
boot → `TOOLS_KEY_VALUE_SEEDER`.**

**Types.** `ARRAY | BOOLEAN | DATE | NUMBER | OBJECT | SECRET | STRING | TIME | TIMESTAMP`. Values are
always stored as text; `type` drives parse/serialize. `SECRET` is transparently encrypted/decrypted.

### Gotchas

- **NOT multi-tenant** (`hasTenant: false`). Keys are global per app instance. For per-tenant config
  you need a different design — do not abuse key-value for it.
- **Missing or `isActive=false` returns `null` silently**, never throws. The consumer decides what
  `null` means.
- **SECRETs are never cached** (security invariant). Don't design a hot-path that reads a secret on
  every request expecting cache speed.
- **Key ≤ 64 chars**; use dot notation for namespacing (`app.feature.enabled`).
- **Bulk `update` (without id) is excluded** from the API; only `updateById`.

---

## procedures — Postgres procedural objects lifecycle

**What it is.** Lifecycle management for DB-side FUNCTIONs, PROCEDUREs and TRIGGERs: register what is
installed, detect drift (the live object's hash vs. what you shipped), deploy/rollback idempotently
and transactionally. Aggregate: `ToolsProcedure` (`cliter/tools/procedure.aurora.yaml`).

**When to choose it.** A heavy calculation better expressed in SQL, an audit trigger on a critical
table, any procedural object you want **versioned with rollback and drift detection** instead of
applied by hand.

### Workflow (declarative + operational)

1. **Author** the SQL on disk: `backend/src/database/procedures/<name>/<N>.sql`, with `-- @up` /
   `-- @down` sections. `<N>` is a correlative revision (1, 2, 3…), not semver.
2. **Boot** — `ToolsLoadProceduresService` (`OnApplicationBootstrap`) upserts a record per file,
   born `isActive=false`, `isExecuted=false`. Conflict key: `(name, version)`.
3. **Activate** — operator sets `isActive=true` (`toolsUpdateProcedureById`).
4. **Deploy** — `POST /tools/procedure/run-scripts` (or `toolsRunScriptsProcedure`): deploys all
   pending (`isActive && (!isExecuted || isUpdated)`) in ONE all-or-nothing transaction. Only the
   **highest version per name** is deployed.
5. **Drift check** — `POST /tools/procedure/check-script`: recomputes the live object's hash
   (`pg_get_functiondef` / `pg_get_triggerdef`); sets `isUpdated=true` if it diverged.
6. **Rollback** — `POST /tools/procedure/down-script`.

```sql
-- backend/src/database/procedures/calculate_order_total/1.sql
-- @up
CREATE OR REPLACE FUNCTION calculate_order_total(order_id uuid) RETURNS numeric AS $$ ... $$ LANGUAGE plpgsql;
-- @down
DROP FUNCTION IF EXISTS calculate_order_total(uuid);
```

### Gotchas

- **No `create` via API** — records enter only through the boot seeder reading a `.sql` file. You
  cannot create a procedure "from scratch" at runtime.
- `upScript` / `downScript` are **readonly from the API** (seeder-only) — security hardening.
- **Highest version wins**: older versions are git history, not selectively activatable.
- `isActive` is **opt-in**; new records are inactive until someone enables them.
- **Postgres-only** (hash via `pg_get_functiondef`); **NOT multi-tenant** (global to the DB).
- `run-scripts` is one transaction: one failure rolls back the whole batch.

---

## migrations — schema evolution

**What it is.** In-platform DDL/DML migrations with activation, ordering, idempotency and rollback —
an alternative to Flyway/Liquibase living inside Aurora. Aggregate: `ToolsMigration`
(`cliter/tools/migration.aurora.yaml`). Same shape as procedures but simpler: **no hash, no
versioning** (migrations are one-shot; idempotency comes from the `isExecuted` flag).

**When to choose it.** Add/alter a column, create a table, or backfill/transform existing data, with
controlled order and safe rollback.

### Workflow

1. **Author**: `backend/src/database/migrations/<NNN>_<slug>.sql` — **flat layout, no subdirs**
   (differs from procedures). The numeric prefix sets `executionOrder`; the slug becomes `name`.
   Example: `0001_create_users_table.sql` → `executionOrder=1`, `name="create_users_table"`.
2. **Boot** — `ToolsLoadMigrationsService` upserts (`isActive=false`, `isExecuted=false`). Conflict
   key: `name`. Fails fast in boot on a malformed file or missing numeric prefix.
3. **Activate** — `toolsUpdateMigrationById` with `isActive=true`.
4. **Run** — `POST /tools/migration/run-scripts`: executes all pending (`isActive && !isExecuted`)
   in `executionOrder ASC`, one all-or-nothing transaction.
5. **Rollback** — `POST /tools/migration/down-script`: sets `isExecuted=false`, re-runnable after a
   fix.

```sql
-- backend/src/database/migrations/0002_add_phone_to_users.sql
-- @up
ALTER TABLE "users" ADD COLUMN "phone" varchar(32);
-- @down
ALTER TABLE "users" DROP COLUMN "phone";
```

### Gotchas

- **No `create` via API** — seeder-only, like procedures.
- **Order is by numeric prefix**, not date/semver; equal prefixes have undefined relative order.
- **DDL is transactional in Postgres, but `CREATE INDEX CONCURRENTLY` / `VACUUM` are NOT** — they
  break the `run-scripts` transaction. Keep those out of a batched migration.
- **NOT multi-tenant**, **Postgres-only** — executed via Drizzle's `sql` tag (`sql.raw(ddl)` inside
  `tx.execute(...)`, wrapped in a `db.transaction(...)`), not a Sequelize raw query.

---

## Decision summary

| You need…                                                | Use            | Authored where                              | Triggered how                          |
| -------------------------------------------------------- | -------------- | ------------------------------------------- | -------------------------------------- |
| A runtime config value / flag / secret                   | **key-value**  | n/a (data in DB)                            | Inject port, call get/set              |
| A Postgres function / procedure / trigger                | **procedures** | `database/procedures/<name>/<N>.sql`        | Boot seed → activate → `run-scripts`   |
| A schema change or one-shot data migration               | **migrations** | `database/migrations/<NNN>_<slug>.sql`      | Boot seed → activate → `run-scripts`   |

## Commands

```bash
# Operate procedures / migrations after boot (auth: tools.<module>.update)
POST /tools/procedure/run-scripts     # deploy all pending procedures (one TX)
POST /tools/procedure/check-script    # recompute live hash, flag drift
POST /tools/procedure/down-script     # rollback one procedure
POST /tools/migration/run-scripts     # apply all pending migrations in order (one TX)
POST /tools/migration/down-script     # rollback one migration
```

## Resources

- **Cross-BC wiring**: `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` — the
  port/adapter mechanics behind `TOOLS_KEY_VALUE_CONFIG`.
- **Domain doc**: `cliter/tools/CONTEXT.md` — business overview of the `tools` BC.
- **Schemas**: `cliter/tools/*.aurora.yaml` — source of truth for each aggregate.
