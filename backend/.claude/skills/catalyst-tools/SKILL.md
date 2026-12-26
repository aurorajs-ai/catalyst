---
name: catalyst-tools
description: >
  Platform tooling provided by the `tools` bounded context — eight reusable capabilities you should
  reach for instead of reinventing them: key-value (runtime application-wide config / feature flags /
  encrypted secrets), procedures (lifecycle of Postgres FUNCTIONs / PROCEDUREs / TRIGGERs),
  migrations (DDL/DML schema evolution with activation + rollback), custom-fields (runtime-defined
  fields captured on ANY consuming aggregate via `hasCustomFields: true`, with a generated write path,
  required-field enforcement and filtering), mailbox (a catalog of e-mail addresses the platform
  reads and/or sends from, with an encrypted secret per direction, consumed by id through two ports),
  file-storage (a catalog of external storages the platform WRITES files to, SFTP today, with one
  encrypted secret per row, consumed by id through one write-only port), and assistant (the usage policies, the monthly token ledger and
  the quota check of the help-center assistant, plus the manual section reader it consumes), and
  table-view (server-side saved views of a list: filter, sort and column layout, personal or shared
  by tenant, plus the automatic default view that stores only the active view of each account), and
  http-monitor (the contract that records the outbound HTTP calls of a declared integration: system,
  status, duration, identity, optional business key and, at PAYLOAD level, masked headers and bodies).
  Trigger: whenever a design needs to STORE OR READ
  configuration at runtime, persist a feature flag, keep an encrypted credential, SEED a BC's
  configuration keys at bootstrap, INSTALL OR VERSION a stored procedure / function / trigger, EVOLVE
  THE DATABASE SCHEMA / run a one-shot data migration, let an ENTITY CAPTURE RUNTIME-DEFINED FIELDS
  without a schema change, READ OR SEND E-MAIL THROUGH A CONFIGURED MAILBOX (Microsoft 365, Google
  Workspace, IMAP, SMTP) instead of storing a connection on your own aggregate, WRITE A FILE TO AN EXTERNAL STORAGE (SFTP) configured by an administrator — EVEN IF the user does
  not name the `tools` BC. Also fires when you see `TOOLS_MAILBOX_INBOUND`, `TOOLS_MAILBOX_SENDER`,
  `IToolsMailboxInbound`, `IToolsMailboxSender`, `ToolsMailbox`, `mailboxId`, `MailboxCatalogProviders`,
  `tools.error.mailbox*`, `tools/mailbox/*` endpoints, `TOOLS_FILE_STORAGE_WRITER`, `IToolsFileStorageWriter`,
  `ToolsFileStorage`, `FileStorageCatalogProviders`, `FileStorageError`, `fileStorageId`,
  `tools.error.fileStorage*`, `tools/file-storage/*` endpoints,
  `tools.assistant.access`, `tools.assistant.ask`, `tools.assistant.*` key-values,
  `ToolsAssistantQuotaService`, `ManualSectionReader`, `ToolsAssistantUsagePolicy`,
  `ToolsAssistantUsage`, the assistant monthly token quota or cap, `ToolsTableView`,
  `tools.tableView.share`, `tools/table-view/*` endpoints, `dAncestorTenants`, `DataTableViewsStore`,
  `DataTableLayoutStore`, saved views of a list,
  `TOOLS_KEY_VALUE_CONFIG`, `IToolsKeyValueConfig`, `TOOLS_KEY_VALUE_SEEDER`, `IToolsKeyValueSeeder`,
  files under `database/migrations/` or `database/procedures/`, `run-scripts` endpoints,
  `hasCustomFields`, `customFieldValues`, `TOOLS_CUSTOM_FIELD_DEFINITION_READER`,
  `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`, `TOOLS_CUSTOM_FIELD_VALUE_STORE` or
  `CustomFieldCatalogService`, or when a backend handler must WRITE OR READ custom-field values of
  another bounded context's entity (e.g. filling fields after OCR), or when an integration must
  LEAVE A TRAIL OF ITS OUTBOUND HTTP CALLS: `AUDITING_HTTP_MONITOR`, `createHttpService`,
  `createFetch`, `withBusinessKey`, `HttpMonitorDeclaration`, `AUDITING_HTTP_COMMUNICATION_ENABLED`,
  `AuditingHttpCommunication`, `auditing.httpCommunication.*`. Does NOT cover the webhook
  module (not yet implemented), the state machine and rules engine of the `automation` BC
  (`catalyst-automation`), nor replace `catalyst-cross-bounded-context-ports` for the wiring
  mechanics — it points there.
license: MIT
metadata:
  author: aurora
  version: '1.4'
---

## When to Use

Reach for this skill at **design time**, before hand-rolling infrastructure. The `tools` BC already
provides eight capabilities. Ask yourself, while shaping any feature:

- "Does this need a value that changes without a redeploy?" → **key-value**
- "Does this need DB-side logic (a function, trigger, heavy calc in SQL)?" → **procedures**
- "Does this change the schema, or backfill/transform existing data?" → **migrations**
- "Does an entity need operator-defined fields with no YAML change per field?" → **custom-fields**
- "Does a BC need to read or send e-mail through an address an administrator configures?" → **mailbox**
- "Does a BC need to write a file to an external storage (SFTP) an administrator configures?" → **file-storage**
- "Does a feature call an LLM on behalf of an account and need a per-role monthly token limit?" → **assistant**
- "Does a list need views the user saves and may share with the tenant (filter, sort, columns)?" → **table-view**
- "Does an integration call an external system and someone must be able to see what was sent and received?" → **http-monitor**

The decisive difference is **how each is consumed**, and it changes how you design:

| Need                                                                     | Tool               | Nature                         | How you consume it                                                                 |
| ------------------------------------------------------------------------ | ------------------ | ------------------------------ | ---------------------------------------------------------------------------------- |
| Config modifiable without redeploy, feature flag, encrypted credential   | **key-value**      | **Runtime** (you call it)      | Inject the port `TOOLS_KEY_VALUE_CONFIG` and call `getKeyValue` / `setKeyValue`    |
| Install / version a Postgres FUNCTION, PROCEDURE or TRIGGER              | **procedures**     | **Declarative (boot) + API**   | Drop a `.sql` file on disk; the boot seeder registers it; activate + `run-scripts` |
| Add/alter a column, create a table, one-shot data migration             | **migrations**      | **Declarative (boot) + API**   | Drop a `.sql` file on disk; the boot seeder registers it; activate + `run-scripts` |
| Runtime-defined fields on YOUR aggregate, no schema change per field      | **custom-fields**   | **Declarative (YAML) + generated code** | Set `hasCustomFields: true` on your module's YAML and regenerate         |
| Read or send e-mail through an administrator-configured address           | **mailbox**         | **Runtime (you call it)**      | Store a `mailboxId`; inject `TOOLS_MAILBOX_INBOUND` or `TOOLS_MAILBOX_SENDER`      |
| Write a file to an administrator-configured external storage (SFTP)       | **file-storage**    | **Runtime (you call it)**      | Store a `fileStorageId`; inject `TOOLS_FILE_STORAGE_WRITER`, call `write`           |
| Bound the tokens an account may spend on the manual assistant             | **assistant**       | **Generated modules + in-BC service** | Per-role policy rows; call `ToolsAssistantQuotaService.check` before the provider |
| Leave a queryable trail of the HTTP calls an integration makes to an external system | **http-monitor** | **Runtime (you call it)** | Declare `{ system, level, maskedBodyFields? }`, inject `AUDITING_HTTP_MONITOR`, create the client once |
| Saved views of a list (filter, sort, columns), personal or shared by tenant | **table-view**    | **Generated module + hand-written owner operations** | Frontend only: the views manager (`DataTableViewsStore` adapter) calls its five operations |

`tools` is an infrastructure provider consumed by all other BCs. Its behavioral cross-BC surface is
the set of ports it publishes (key-value, custom-fields, mailbox, file-storage; see
[Critical: cross-BC access](#critical-cross-bc-access)).

> A configurable lifecycle (state machine) or client-edited rules (rules engine) belong to the `automation` BC: see `backend/.claude/skills/catalyst-automation/SKILL.md`.

> An AI agent (a versioned LLM call run by the agent manager of `tools`) is declared, connected and tested
> with `.claude/skills/catalyst-agent/SKILL.md`, at the repository root.

> The **webhook** module is declared in YAML but has **no backend implementation yet** — out of
> scope. Do not assume it works.

---

## key-value — runtime configuration store

**What it is.** A typed, application-wide configuration store. Any BC can read or write a value by
key without coupling to env vars or hardcoded constants. Aggregate: `ToolsKeyValue`
(`blueprint/tools/key-value.module.yaml`).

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
seeder — use the dedicated seeder port. It is a write port: key-values are `tools` data the
consumer relays for storage. A BC's own IAM bounded context and permissions are not a port, they
are a `BoundedContextDeclaration` collected by IAM (see `catalyst-cross-bounded-context-ports`):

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

**Quality of the answers.** The on-demand contract suite (real model, real key, spends money, never
in CI) lives in `backend/test/assistant-contract/`; its `README.md` explains the three failure
layers and what each signal points at. Run it with `pnpm --filter aurora-back test:assistant-contract`.

### Gotchas

- **NOT multi-tenant** (`hasTenant: false`). Keys are global per app instance. For per-tenant config
  you need a different design — do not abuse key-value for it.
- **Missing or `isActive=false` returns `null` silently**, never throws. The consumer decides what
  `null` means.
- **SECRETs are never cached** (security invariant). Don't design a hot-path that reads a secret on
  every request expecting cache speed.
- **Key naming norm: `<bc>.<area>.<name>`** — camelCase segments separated by dots, the same shape
  as permissions (e.g. `oAuth.impersonation.privilegeDenylist`). Never `UPPER_SNAKE_CASE`. Key ≤ 64 chars.
- **Bulk `update` (without id) is excluded** from the API; only `updateById`.

---

## procedures — Postgres procedural objects lifecycle

**What it is.** Lifecycle management for DB-side FUNCTIONs, PROCEDUREs and TRIGGERs: register what is
installed, detect drift (the live object's hash vs. what you shipped), deploy/rollback idempotently
and transactionally. Aggregate: `ToolsProcedure` (`blueprint/tools/procedure.module.yaml`).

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
(`blueprint/tools/migration.module.yaml`). Same shape as procedures but simpler: **no hash, no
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

## custom-fields — runtime-defined fields on a consuming aggregate

**What it is.** Lets an operator add fields to an entity (text, number, date, boolean, select,
multiselect, encrypted) from the admin UI, with no YAML edit, no regeneration, no redeploy. Four aggregates
carry the admin side: `custom-field-group` (the visual section and reuse unit - a group associates
to N entities via its own `entityTypes` array-contains), `custom-field-definition` (one typed field
per group — `type` is `createOnly`: fixed at creation, an update carrying it is rejected and the
stored type never changes, since existing value rows would be left in the old typed column,
unreadable under a new one), `custom-field-option` (the SELECT/MULTISELECT option catalog) and `custom-field-entity`
(the self-registered inventory of aggregates enabled for association). Value CAPTURE, by contrast,
is a code-level, design-time decision: an aggregate opts in with `hasCustomFields: true` on its own
YAML, and the generator does the rest.

**When to choose it.** A consuming entity needs fields whose SET changes per installation or per
tenant, decided by an operator rather than a developer - a product's custom attributes, a case's
intake form, anything you would otherwise keep re-running `catalyst generate` to add one column at
a time. If the field set is fixed at build time, add a normal YAML property instead: custom fields
cost a satellite table, a validation round-trip and a form section that a static column does not.

### The generated write path

`hasCustomFields: true` on `<bc>/<module>.module.yaml` (outside `tools`) makes the generator emit,
per module: the satellite table `<bc>_<module>_custom_field_value` (typed columns, `UNIQUE
(parentId, definitionId)`), a value repository and value service, the `customFieldValues` GraphQL
relation and `<Bc><Module>CustomFieldValueInput` type, and a boot registration provider. Nothing is
emitted for a module without the flag.

The generated `create` and `updateById` accept `customFieldValues: [{ definitionId, value }]` in
the SAME payload as the parent, and persist the parent row plus every value row in ONE database
transaction - any rejection (validation, a missing required value, a database error) leaves
neither the parent nor any value written. Inside that transaction, after the parent row, the
module's generated value service hands the values to `tools`' value store
(`IToolsCustomFieldValueStore.saveByDefinitionId`, see below), scoped to the module's
`aggregateName` as `entityType`. The store validates every value, fail-closed: an unknown,
soft-deleted or unassociated `definitionId` is rejected, and each value is routed to its typed
column (NUMBER rounded to `scale`; SELECT/MULTISELECT checked against the definition's own active
options; ENCRYPTED — a string — stored as ciphertext under the framework's RSA key pair, encrypted
exactly once with `Crypt.encryptWithAuroraPublicKey`). Errors are 400s under the
`tools.error.customFieldValue*` i18n keys (`backend/src/i18n/{en,es}/tools.json`). The generated
value service holds no validation of its own: the one validator is
`ToolsCustomFieldValueValidatorService` (`@app/tools/custom-field-definition/shared/services/`).

### Writing and reading values from another bounded context — `TOOLS_CUSTOM_FIELD_VALUE_STORE`

When a backend handler of ANOTHER bounded context must fill or read the custom fields of an item
(an invoice's "locator" after OCR), inject `IToolsCustomFieldValueStore`
(`@bridges/tools/custom-field/index.js`, token `TOOLS_CUSTOM_FIELD_VALUE_STORE`). It is the same
store the generated form path writes through, so both paths share the validator above.

```ts
saveByKey(entityType, itemId, values: Record<key, unknown>, repositoryOptions?): Promise<void>;
saveByDefinitionId(entityType, itemId, submissions, mode: 'create' | 'update', repositoryOptions?): Promise<void>;
readByKey(entityType, itemId, repositoryOptions?): Promise<Record<key, ToolsCustomFieldTypedValue>>;
```

- **Identify by `key`.** A definition's `key` is immutable and globally unique, so integration
  code names fields by key, never by id. An unknown, soft-deleted or unassociated key is a 404
  (`tools.error.customFieldDefinitionKeyNotFound` / `customFieldDefinitionNotAssociated`); a
  wrong-typed value is the same 400 the form gets.
- **Merge semantics.** `saveByKey` runs in `update` mode: a `null` (or `[]`) deletes that value,
  a key left out (or set to `undefined`) keeps its stored value, and the required check runs over
  the resulting state. A DATE value must be a date string — a JS `Date` is a 400.
- **Transaction contract.** Pass your own transaction as `{ transaction: tx }` to write your rows
  and the values atomically: every read of the call (value rows, definitions, options) and every
  value write run on it, and you own commit and rollback. Without it, a save opens its own
  transaction and runs everything on it — one pooled connection per call, never a second one
  while a transaction is held. `readByKey` without it opens no transaction and reads on the pool.
- **Read.** `readByKey` returns `key` → typed value (NUMBER as a number, DATE as the stored string,
  MULTISELECT as option ids, ENCRYPTED as the stored ciphertext). A stored value whose definition
  is soft-deleted or no longer associated with the entity is left out.
- **`entityType` must be registered.** The store reaches the entity's satellite table only through
  the value repository its module registered at boot (see Registration); an unregistered
  `entityType` throws instead of writing nothing.

What does NOT belong in it: bulk writes (one item per call), decrypting an ENCRYPTED value
(decrypt the ciphertext with `Crypt.decryptWithAuroraPrivateKey` at the point of use), managing
definitions or options (the `tools` admin API), and any second validator — never write a
consumer's `<bc>_<module>_custom_field_value` table directly or re-implement the type routing.

### ENCRYPTED — write-only, masked on every read

An `ENCRYPTED` definition's value is stored in its own `value_encrypted` column, typed
`encrypted` — the same masked-property type `secret`/`password` use. No API read ever returns it:
the FieldSchema's `encrypted` type handler masks it on every `@Format` pass (including
`customFieldValues` loaded as a relation), and the masked-property query guard rejects any
`where`/`order`/`aggregation` dot-path that names `valueEncrypted`. Server-side code recovers the
plaintext explicitly, at the point of use: read the ciphertext with
`IToolsCustomFieldValueStore.readByKey` (or the module's value repository - no `@Format` on
either) and call `Crypt.decryptWithAuroraPrivateKey` on it — the same call
`ToolsKeyValueConfigService` makes for a SECRET. There is no decrypting read API, port, or GraphQL
field; a consumer that needs the plaintext writes that call itself.

On the frontend, `au-custom-field-capture-form` renders an ENCRYPTED definition as a write-only
`<aurora-password-input>` (masked, reveal toggle, no generate button). The input is never seeded
— the API never returns the stored value, so create and edit both start empty — and leaving it
empty on edit keeps the stored value; there is no way to clear a stored ENCRYPTED value from the
form (accepted consequence, YAGNI). A required ENCRYPTED definition still counts as answered on
edit when the entity already holds a persisted row for it (the row's `id`/`definitionId` still
arrive; only the value column is masked), mirroring the backend's resulting-state rule. The
generated list never creates a column for an ENCRYPTED definition — no read ever returns the
value, so a column would always render empty — which means it is never searched, filtered or
sorted, whatever its `searchable`/`filterable` flags say.

### Required semantics - the resulting-state rule

`create` rejects any `customFieldValues` payload that omits a `required: true` definition (or
sends it `null`/`[]`). `updateById` evaluates the RESULTING state - persisted values merged with
submitted ones, where a submitted `null` deletes and an unsubmitted definition keeps its persisted
value - even when the update sends no `customFieldValues` at all.

**Consequence an operator will hit:** once a new `required: true` definition is associated with an
entity type, every existing record of that type is blocked from `updateById` until someone submits
a value for it. This is accepted, not a bug to work around - crystallized in the `tools/custom-field`
business rule (`blueprint/tools/business-rules/custom-field.md`).

### Bulk operations reject values

The generated `createBatch` and `upsert` share the same input types (they carry `customFieldValues`
because the type is reused), but they reject any item whose `customFieldValues` is non-empty with a
400 (`tools.error.customFieldValueBulkNotAllowed`) - never a silent drop. They run no required
check, so a seeder that sends no values still works. The programmatic bulk-write path is a separate,
not-yet-built capability.

### Read and filtering - no dedicated backend code

`customFieldValues` is an ordinary eager-loaded relation: it resolves when the query's `relations`
block requests it (`{ relations: { customFieldValues: true } }`), and the GraphQL output type is
the nullable `[<Aggregate>CustomFieldValue]`. Filtering reuses the existing relation-key-in-`where`
translation - a predicate nested under `customFieldValues` (e.g. `{ definitionId: { eq }, valueOptionId:
{ eq } }`) compiles to an EXISTS, including the paginated `count`. No custom-field-specific filter
code exists anywhere in the generator or the Drizzle criteria builder.

### Registration - a per-module boot provider, not a seeder

Each opted-in module's generated boot provider calls
`IToolsCustomFieldEntityRegistrar.register(<aggregateName>, <label>, <valueRepository>)`
(`@bridges/tools/custom-field-entity/ports`, token `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`),
idempotently, without ever overwriting an operator's `isActive=false`. The third argument is the
module's generated value repository, which implements the neutral
`IToolsCustomFieldValueRepository` (find by item id, upsert, delete by definition id - each taking
`RepositoryOptions`) by mapping the item id to its own FK column; `tools` keeps it in memory and
the value store dispatches to it by `entityType`. The provider lives outside the BC's
`<bc>.seeder.ts`/`<bc>.seed.ts` on purpose: those files are rewritten from one module's partial
view on every regen, with no `.origin` protection, while the per-module registration file is
lock-protected like the rest of the generated write path.

### Frontend - a port, never the `tools` domain

The generated form, its form-embed variant (a child edited inside its parent's
`grid-elements-manager`) and the generated list all reach the catalog through the abstract
`CustomFieldCatalogService` port (`frontend/src/@aurora/components/custom-field-capture-form/`) -
never by importing the `tools` domain (HR-PORTS-001). Save is gated on both the static form's
validity and the custom-field section's validity. The concrete adapter queries the `tools` admin
GraphQL API and lives in
`frontend/src/app/domains/admin/apps/tools/custom-field-definition/data-access/`, bound with
`{ provide: CustomFieldCatalogService, useClass: CustomFieldCatalogToolsAdapter }` in
`frontend/src/app/aurora.provider.ts`. The packager strips that binding from the scaffold along
with the `tools` bounded context. `catalyst add tools` and `catalyst add identity` add it back
(idempotently, and they leave a binding the application already carries). An application that
installs `tools` without those commands must add the binding by hand - nothing regenerates it.

### Layout — ordering, group-tabs, admin classes

Three admin attributes decide how a `hasCustomFields` form lays a group/definition out — all
resolved at RUNTIME by pure functions in
`frontend/src/@aurora/components/custom-field-capture-form/lib/custom-field-capture-layout.ts`
(`orderCustomFieldGroups`, `customFieldGroupHasErrors`, `customFieldFieldClasses`,
`customFieldGroupHeaderClasses`), never by the generator:

- **Ordering** — `custom-field-group.sort` and `custom-field-definition.sort`: ascending, NULLs
  last, ties broken by `rowId` (creation order). One comparator orders both; the generated
  host never computes `sort ?? Infinity` any more.
- **`isTab` placement** — a group with `isTab: true` renders as its own tab, after the YAML
  `widget.tab` tabs, ONLY in the standalone view-mode form (`hasCustomFields && detailMode !==
  'dialog' && !embed` — `it.filters.hasCustomFieldGroupTabs`,
  `packages/cli/src/generator/domain/custom-field-layout.ts`). With no YAML tabs, the form switches
  at runtime between flat (no group-tab) and a synthetic first tab named after the module. A
  dialog-mode form or a form-embed never honors `isTab` — every group renders as an ordered
  section, `isTab` included.
- **Admin classes** — `custom-field-definition.classes` and `custom-field-group.headerClasses` are
  Tailwind utility strings merged with `hlm()` (clsx + tailwind-merge) over the per-type default
  width / the default header classes: the admin class wins only where it conflicts (`md:col-span-4`
  replaces the `md:col-span-12` default, never the `col-span-12` base).

**The safelist contract.** An admin class arrives from the database, so no source file spells it
literally — Tailwind's scanner would never emit it. `frontend/src/styles.css` carries an
`@source inline(...)` block that force-includes the grid-span classes (`col-span-1..12`, base/
`md:`/`lg:`) and the margin/padding scale: these are GUARANTEED to work in every build. Anything
else an administrator types (another breakpoint, an arbitrary color) has NO guaranteed effect —
read the comment beside that directive before extending it; the requirement lives in
`openspec/specs/custom-field-value-frontend/spec.md`. This is a conscious
difference with YAML `widget.span`, which the generator writes literally into the emitted
`.component.ts`, so Tailwind's scanner finds it with no safelist entry needed.

### Live example

`blueprint/fixture/` (`custom-field-parent`, `i18nStrategy: table`; `custom-field-child`, no i18n)
exercises the whole capability end to end - write, read, required rejection, a definition added
after creation blocking updates, filtering, and bulk rejection - in
`backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts`. Read it before wiring a real
consumer; it is the reference implementation the generator produces.

### Gotchas

- **Sorting by a custom field is rejected** - only static columns are sortable.
- **`createBatch`/`upsert` never write values** - see Bulk operations above.
- **The required check runs even on an update that never touches custom fields** - see the
  resulting-state rule above; this is the change most likely to surprise a consumer BC.
- **The port belongs to `@aurora`, the adapter to the `tools` domain** - do not move the fetch
  logic into `@aurora` to "simplify" it; that breaks HR-PORTS-001 and does not compile in a
  scaffold that never ships `tools`.
- **A role using a `hasCustomFields` entity also needs the `tools` read permissions** - the
  generated list/form calls the catalog adapter, which queries `tools.customFieldGroup.get`,
  `tools.customFieldDefinition.get` and `tools.customFieldOption.get`. Permission-to-role
  assignment is manual (seeds ship `roleIds: []` - see `project_permission_role_assignment_manual`
  in the project memory); a role missing these three breaks the list/form for every
  `hasCustomFields` entity it can otherwise see, with no generator-side guard against it.

---

## mailbox — catalog of e-mail addresses the platform logs into

**What it is.** One `ToolsMailbox` row (`blueprint/tools/mailbox.module.yaml`, table `tools_mailbox`) is
ONE e-mail address the platform authenticates against, to read it (inbound), to send from it
(outbound) or both. Each direction has its own provider, encrypted secret and status. A consumer
stores only the row's `id` (`mailboxId`) and never a connection of its own.

**Not the PRD's "Buzones/Códigos".** The supplier-portal PRD uses that phrase for DESTINATION
addresses that receive forwarded documents (modelled in the rules engine as an action parameter).
A `tools/mailbox` row is a mailbox the platform logs into; do not link the two.

**When to choose it.** A BC must read a mailbox (ingest attachments) or send e-mail from a specific
company address, and an administrator, not a developer, decides which account that is.

**What does NOT belong.** System mail (password reset, notices) stays in `@config/mailer`
(`MailerTransportModule`, env `MAILER_*`): it is one global transport, not a catalog. The mailbox
catalog never replaces it.

### Directions, providers and statuses

| Direction  | Providers                                                    | Transport                                                 |
| ---------- | ------------------------------------------------------------ | --------------------------------------------------------- |
| `inbound`  | `MICROSOFT_365`, `IMAP`, `GOOGLE` (`MAILBOX_PROVIDER`)        | Graph over `fetch`; `imapflow`; Gmail IMAP with XOAUTH2   |
| `outbound` | `SMTP`, `MICROSOFT_365`, `GOOGLE` (`MAILBOX_OUTBOUND_PROVIDER`) | nodemailer SMTP; Graph `sendMail`; Gmail SMTP with OAuth2 |

`address` is unique (one row per address). A NULL provider means the direction is off and clears its
secret and status.

Status per direction (`inboundStatus` / `outboundStatus`, `readOnly`, server-maintained, NULL while
the direction is off):

- `CONFIGURED` — a valid secret was saved, never tested.
- `VERIFIED` — the last test succeeded (outbound: a real test e-mail was sent).
- `CONNECTION_ERROR` — the last test failed, or a consumer reported rejected credentials.

The list shows the worst of the two (`CONNECTION_ERROR` > `CONFIGURED` > `VERIFIED`; an off direction
takes no part), computed by `worseMailboxStatus` in
`frontend/src/app/domains/admin/apps/tools/mailbox/mailbox.status.ts`.

### Secrets and templates

- One JSON document per direction, validated on save by the provider's OWN parser (the one the
  adapter runs at connect time, so format and validator cannot drift). The parser error names the
  failing field and nothing else.
- Each provider exports a descriptor: inbound `{ parse, template }`
  (`MailboxInboundSecretDescriptor`), outbound `{ parse, template, createTransport }`
  (`MailboxOutboundDescriptor`). `template` lists every required field with placeholders that do NOT
  pass `parse`, so an unedited template is never stored. `MailboxCatalogProviders` (abstract class,
  bound in `@config/mailbox`) looks descriptors up by provider; `tools` injects it and imports no
  adapter.
- Formats: `IMAP` and `SMTP` `{ host, port, secure, username, password }`; `MICROSOFT_365`
  `{ tenantId, clientId, clientSecret }`; `GOOGLE` `{ clientEmail, privateKey }`. For Microsoft 365
  and Google the outbound secret is the inbound one (same descriptor template).
- `inboundSecret` / `outboundSecret` are `encrypted`: masked on every read, decrypted only
  server-side. **An empty secret on update is ignored** (the stored one stays). Changing a provider
  requires a new secret in the same request; a secret without a provider is rejected.
- The admin form fills the secret with the provider's template when a provider is picked; on edit the
  secret starts empty and the "reload template" button (`data-action="reload-inbound-template"` /
  `reload-outbound-template`) refills it. The template comes from the query
  `toolsGetSecretTemplateMailbox(direction, provider)` /
  `GET tools/mailbox/get-secret-template`.

### Two ports — pick by direction

Both live in `@bridges/tools/mailbox/` (ports barrel `@bridges/tools/mailbox/index.js`), are
registered globally through `BridgesModule`, and follow
`backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`. Inject the token, never
`ToolsMailbox*Service`.

**Read: `TOOLS_MAILBOX_INBOUND` (`IToolsMailboxInbound`).** The consumer needs the four reader
operations, so the port hands out the connection:

```ts
resolveConnection(mailboxId: string): Promise<ToolsMailboxInboundResolution>;
// { status: 'READY', connection: MailboxConnection, inboundStatus }
// | { status: 'NOT_CONFIGURED' | 'CONNECTION_ERROR' | 'UNDECRYPTABLE' }
reportCredentialsRejected(mailboxId: string): Promise<boolean>;
```

The consumer passes `connection` to `MailboxReaderService` (`@aurora/modules/mailbox`) and never
logs, persists or returns it (it carries the decrypted secret). When the reader throws
`INVALID_CREDENTIALS`, call `reportCredentialsRejected`: it sets `CONNECTION_ERROR` with ONE
conditional update and returns `true` only to the call that made the transition, which is what makes
a notice exactly-once across concurrent jobs. There is no not-found result: an unknown id throws
`tools.error.mailboxNotFound` (404).

**Send: `TOOLS_MAILBOX_SENDER` (`IToolsMailboxSender`).** Fully wrapped, the secret never leaves
`tools`:

```ts
send(mailboxId: string, mail: ToolsMailboxOutgoingMail): Promise<void>;
// { to, cc?, bcc?, replyTo?, subject, html?, text?, attachments?: { filename, content: Buffer, contentType? }[] }
// html, text or both: the type rejects a mail with neither
```

A mail carries `html`, `text` or both (at least one, checked at compile time); a text-only mail is
sent as is, the platform mailer compiles no template for it.
No `from`: a mailbox always sends as its own address, under its `senderName` display name when
the row has one (`"Acme Invoices" <invoices@acme.example>`). Set the display name on the mailbox,
never per call. A provider failure surfaces as
`MailboxReaderError` with a category code (`INVALID_CREDENTIALS` or `PROVIDER_UNAVAILABLE`) and never
carries provider text; the category is the same when the platform mailer wraps the transport's
error (a wrapped port error is unwrapped, an SMTP authentication failure maps to
`INVALID_CREDENTIALS`).

### Prerequisites

- **`MAILER_ENABLED=true`.** Outbound sending registers one transporter per mailbox
  (`tools-mailbox-<id>`) in the platform `MailerService`, which exists only when `MAILER_ENABLED` is
  `true` (`MailerCLientModule`). Otherwise the platform boots, and a send fails visibly with
  `tools.error.mailboxMailerDisabled` (503); the outbound test answers `errorCode: 'MAILER_DISABLED'`
  without touching the status. Inbound does not need the mailer.
- **Microsoft 365:** the Graph app registration needs application permissions for the direction used
  (`Mail.Send` for outbound, which posts to `POST /v1.0/users/{address}/sendMail`).
- **Google:** a service account with domain-wide delegation granted by a Workspace admin for the scope
  `https://mail.google.com/`, impersonating the mailbox address. A missing grant fails the connection
  test as invalid credentials.

### API

- GraphQL: `toolsCreateMailbox`, `toolsUpdateMailboxById`, `toolsDeleteMailboxById`,
  `toolsDeleteMailboxes`, `toolsFindMailbox`, `toolsFindMailboxById`, `toolsGetMailboxes`,
  `toolsPaginateMailboxes`; plus `toolsGetSecretTemplateMailbox(direction, provider)` (query),
  `toolsTestInboundConnectionMailbox({ id })` and
  `toolsTestOutboundConnectionMailbox({ id, recipient })` (mutations). Both tests return
  `ToolsMailboxConnectionTestResult { success, errorCode }`: a refused credential is the ANSWER
  (`success: false`) and updates the status, not an exception.
- GraphQL, unsaved tests (stateless, for a form that has not been saved):
  `toolsTestUnsavedInboundConnectionMailbox({ payload: { provider, secret, address } })` and
  `toolsTestUnsavedOutboundConnectionMailbox({ payload: { provider, secret, address, recipient } })`.
  `secret` is the PLAINTEXT JSON. They return the same `ToolsMailboxConnectionTestResult`, read and
  write NO record (no row, no status update), and parse the secret with the provider's own `parse`
  BEFORE any connection is opened, so a malformed secret is rejected as a save would. The outbound
  test sends through a one-shot transporter (`MailerService.addTransporter`, removed in `finally`;
  `sendUnsaved` in `ToolsMailboxSenderService`), never the per-mailbox `tools-mailbox-<id>` one.
- REST: `POST tools/mailbox/test-inbound-connection`, `POST tools/mailbox/test-outbound-connection`,
  `POST tools/mailbox/test-unsaved-inbound-connection`,
  `POST tools/mailbox/test-unsaved-outbound-connection`,
  `GET tools/mailbox/get-secret-template`, plus the CRUD routes (`tools/mailbox/create`, `/update`,
  `/delete/:id`, `/find/:id`, `tools/mailboxes/paginate`).
- Permissions `tools.mailbox.get | create | update | delete`; the two id-based tests need `update`,
  the two unsaved tests need `create` OR `update`. Assigning them to roles is manual (seeds ship
  `roleIds: []`).

### Referencing a mailbox: a real foreign key

A consumer declares `mailboxId` as `relationship: many-to-one` to `ToolsMailbox` with
`avoidConstraint: false` and `onDelete: restrict` (the business-partner-portal legal entity is the
reference). The generated Drizzle schema imports `toolsMailboxTable`, which is exception E4 of
HR-BRIDGES-004 (`blueprint/harness-rules/bridges.md`): only for a YAML-declared real FK to a supplier
always installed with the consumer. Deleting an in-use mailbox makes Postgres raise `23503`;
`toolsMailboxTranslateDeleteError` turns it into `409` `tools.error.mailboxInUse` (unlink first).
`tools` never names the consumers.

### Gotchas

- The generated `update` (bulk, without id), `createBatch` and `upsert` are excluded: only
  `updateById`.
- Tests write `VERIFIED` / `CONNECTION_ERROR` through the update service; a client payload can never
  set a status (`readOnly`).
- Rotating the platform RSA pair makes stored secrets unrecoverable: `resolveConnection` answers
  `UNDECRYPTABLE`; saving a new secret fixes it.
- Graph send-mail refuses MIME above ~4 MB; large attachments are not supported (no upload sessions).
- `nodemailer` is a direct backend dependency because the outbound transports import it.

---

## file-storage — catalog of external storages the platform writes files to

**What it is.** One `ToolsFileStorage` row (`blueprint/tools/file-storage.module.yaml`, table
`tools_file_storage`) is ONE remote place the platform writes files to, with a provider (`SFTP` is the
only one), an encrypted secret and a status. A consumer stores only the row's `id` and never a
connection of its own. "File storage" here is a remote endpoint the platform logs into, not a mounted
network share.

**When to choose it.** A BC must archive or deliver a file to an external server, and an
administrator, not a developer, decides which server and which credentials.

**What does NOT belong.** The catalog is write-only: no listing, reading, downloading, folder
operations or deleting of written files. To read or show a file to a user, use `storage-account` and
its signed URL (`backend/.claude/skills/catalyst-storage-account/SKILL.md`); an SFTP server cannot
give a browser a URL. Retries belong to the caller's job: the adapter never retries (a stream can be
read once).

### Providers and statuses

`FILE_STORAGE_PROVIDER` (`@aurora/modules/file-storage`) lists only providers with an implemented
adapter. `status` is server-maintained (`readOnly`):

- `CONFIGURED` — a valid secret was saved, never tested.
- `VERIFIED` — the last connection test succeeded.
- `CONNECTION_ERROR` — the last connection test failed. A failed write does not change the status.

### Secret and template

- One JSON document in `secret` (`encrypted`: masked on every read, decrypted only server-side,
  never handed to another BC). Validated on save by the provider descriptor's own `parse`, the one
  `write` runs, so format and validator cannot drift. The error names the failing field only.
- Each provider exports a `FileStorageDescriptor { template, parse, write, testConnection }`.
  `template` lists every field with placeholders that do NOT pass `parse`, so an unedited template is
  never stored. `FileStorageCatalogProviders` (abstract class, DI token; bound in
  `@config/file-storage`) looks descriptors up; `tools` injects it and imports no adapter.
- `SFTP` secret: `{ host, port, timeoutSeconds, basePath, hostKeyFingerprint, credential: { type: 'PASSWORD', username, password } }`; `timeoutSeconds` (optional, default 20, 1-3600) is an inactivity window for the handshake and every request, not a total duration.
  The host key (`SHA256:...`) is verified before authentication. Credentials are always explicit in
  the secret: no ambient identity and nothing read from the environment files.
- An empty secret on update is ignored (the stored one stays). Changing the provider requires a new
  secret in the same request. The template comes from `toolsGetSecretTemplateFileStorage` /
  `GET tools/file-storage/get-secret-template`.

### Port: `TOOLS_FILE_STORAGE_WRITER` (`IToolsFileStorageWriter`)

Lives in `@bridges/tools/file-storage/` (barrel `@bridges/tools/file-storage/index.js`), registered
globally through `BridgesModule`, per
`backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`. Inject the token, never
`ToolsFileStorage*Service`. The secret never leaves `tools`.

```ts
write(fileStorageId: string, request: { path: string; content: Readable; onConflict: 'fail' | 'overwrite' }): Promise<{ path: string; providerRef?: string }>;
testConnection(fileStorageId: string): Promise<{ success: boolean; errorCode?: FileStorageErrorCode }>;
```

- `path` is relative to the storage root and already validated by the caller. `onConflict` is explicit
  on every request, no default. A write is complete-or-absent at the target name.
- Expected failures reject with `FileStorageError` (re-exported by the barrel), whose `code` is one of
  `INVALID_SECRET`, `INVALID_CREDENTIALS`, `HOST_KEY_MISMATCH`, `CONNECTION_FAILED`, `WRITE_FAILED`,
  `TARGET_EXISTS` and whose `kind` (`CONFIGURATION` / `TRANSPORT` / `CONFLICT`) follows from the code.
  Messages never carry secret values, host keys or library text. An unknown id rejects with
  `tools.error.fileStorageNotFound` (404).
- `testConnection` writes a probe, records `VERIFIED` / `CONNECTION_ERROR` and answers; a refused
  credential is the ANSWER (`success: false`), not an exception. The probe is never deleted.

### API

- GraphQL: the generated CRUD operations of `ToolsFileStorage` (`toolsCreateFileStorage`,
  `toolsUpdateFileStorageById`, `toolsDeleteFileStorageById`, `toolsFindFileStorageById`,
  `toolsPaginateFileStorages`, ...), plus the secret-template query and the connection-test mutation, and the stateless
  `toolsTestUnsavedConnectionFileStorage({ payload: { provider, secret } })` for a form that has not
  been saved: `secret` is the PLAINTEXT JSON, parsed with the provider's own `parse` BEFORE any
  connection is opened; it returns the same result type, reads and writes NO record (no status
  update) and never stores, logs or echoes the secret.
- REST: `POST tools/file-storage/test-connection`, `POST tools/file-storage/test-unsaved-connection`,
  `GET tools/file-storage/get-secret-template`, plus the CRUD routes.
- Permissions `tools.fileStorage.get | create | update | delete`; the id-based test needs `update`,
  the unsaved test needs `create` OR `update`. Assigning them to roles is manual
  (seeds ship `roleIds: []`); a role that edits a consumer linking a file storage needs `get`.

### Referencing a file storage: a real foreign key

A consumer declares `<name>FileStorageId` as `relationship: many-to-one` to `ToolsFileStorage` with
`avoidConstraint: false` and `onDelete: restrict` (the business-partner-portal legal entity's
`archiveFileStorageId` is the reference). The generated Drizzle schema imports
`toolsFileStorageTable`, which is exception E4 of HR-BRIDGES-004 (`blueprint/harness-rules/bridges.md`):
only for a YAML-declared real FK to a supplier always installed with the consumer. Deleting an in-use
file storage makes Postgres raise `23503`; `toolsFileStorageTranslateDeleteError` turns it into `409`
`tools.error.fileStorageInUse` (unlink first). `tools` never names the consumers.

### Gotchas

- The generated `update` (bulk, without id), `createBatch` and `upsert` are excluded: only `updateById`.
- A client payload can never set `status` (`readOnly`).
- Rotating the platform RSA pair makes stored secrets unrecoverable; saving a new secret fixes it.
- `ssh2-sftp-client` is a direct backend dependency because the SFTP adapter imports it.

---

## http-monitor — a queryable trail of outbound HTTP calls

The contract `AUDITING_HTTP_MONITOR` (`HttpMonitor`) is declared in the **scaffold**
(`backend/src/@aurora/modules/http-monitor/`) so scaffold code can use it with no package installed; the
**implementation** (adapter, recorder, `http-communication` module, retention) lives in the `auditing`
bounded context and ships inside the `tools` package, bound by the bridges provider
`@bridges/providers/auditing-http-monitor.bridge.ts`. This is the scaffold-token pattern of
`catalyst-cross-bounded-context-ports`.

### When to use it

- An integration calls an external system and a user must be able to find what was sent and received
  (SAP, mailbox token endpoints, AI providers).
- It does NOT belong to: inbound requests, loopback or internal calls, a global "log every request"
  interceptor (there is none: an unmonitored client is never recorded), and anything that needs to
  replay or retry a call.

### Use

```ts
export const SAP_HTTP_MONITOR_DECLARATION: HttpMonitorDeclaration = {
  system: 'sap', // kebab-case, <= 63 chars
  level: 'PAYLOAD', // or 'METADATA': no headers, no bodies
  maskedBodyFields: ['access_token'], // exact, case-sensitive keys
};

constructor(@Inject(AUDITING_HTTP_MONITOR) monitor: HttpMonitor) {
  this.http = monitor.createHttpService(SAP_HTTP_MONITOR_DECLARATION); // once per instance
  // or: new Anthropic({ fetch: monitor.createFetch({ system: 'anthropic', level: 'METADATA' }) })
}

await monitor.withBusinessKey(shipmentKey, () => this.push(shipment)); // key 1..255 chars
```

- `createHttpService` returns an axios instance wrapped as `HttpService`; `createFetch` returns a
  `fetch` for global-fetch callers and for SDKs that accept one. Create the client once, never per call.
- Declare the integration where the consumer knows its system, in a `*.declaration.ts` beside it.

### Rules worth remembering

- **Levels**: `METADATA` stores no headers and no bodies; `PAYLOAD` stores both. Sensitive headers
  (`authorization`, `proxy-authorization`, `cookie`, `set-cookie`, `x-api-key`) are always `[masked]`.
- **Masking by key** applies to JSON (any depth) and form bodies. A body that cannot be masked and
  names a declared field (other text, unparseable or too deeply nested JSON, a value naming a field,
  undecodable text) is NOT stored: body null, size kept, truncated true. The name check is literal on
  decoded text; obfuscated names are a documented residual risk.
- Bodies are cut to 64 KiB after masking; above 8 MiB a text body is not stored; binary stores its size.
- **Identity** comes from the request context. A call with no open context is NOT recorded and logs one
  warning naming the system: fix the caller (`@WithSystemContext`, `RequestContext.runFromJob`).
- **Business key** is an `AsyncLocalStorage` scope: it reaches every call made inside, SDK internals
  included, and a callback that outlives the scope keeps the key it started with.
- Recording is buffered and never awaited: records flush every 2 s or at 100, a full buffer drops
  records with a warning, and a SIGTERM before the flush loses the buffer.
- **Never mutate `response.data` of a monitored `HttpService` in place**: the axios capture runs in
  `setImmediate`, after your code, so the record would show your mutation instead of the wire payload.
- **Switch**: `AUDITING_HTTP_COMMUNICATION_ENABLED` (absent or `true` records; `false` binds a
  no-record adapter; anything else aborts the boot). Retention: key-value
  `auditing.httpCommunication.retentionDays` (default 30), purged daily.
- Reads need `auditing.httpCommunication.get`; the screens are read-only (`rowId` desc, search by
  business key, filter by system).

### Gotchas

- Do not inject `HttpService` for a monitored integration: inject the monitor and create the client
  from it, or the call is invisible.
- Keep a per-request `httpsAgent` or `auth` on the request as before: the capture never reads credentials.
- Do not add a second capture layer around a monitored client.

References: `blueprint/auditing/CONTEXT.md`, `openspec/changes/add-http-communication-monitoring/`.

---

## assistant — usage policies, token ledger and quota

Present state: the policies, the ledger, the quota check and the manual section reader. The assistant
operation itself, conversations and guided actions are not implemented yet; the `ask-assistant` and
`get-assistant-status` APIs of `assistant-usage` are still generated scaffolds.

**What it is.** Two generated modules under the «Assistant» navigation section (`/tools/assistant`):

- `ToolsAssistantUsagePolicy` (`blueprint/tools/assistant-usage-policy.module.yaml`): one row per role,
  `roleId` (unique, real FK to `iam_role`, `onDelete: cascade`, so deleting the role deletes its
  policy) and `monthlyTokenLimit` (integer; 0 blocks from the first token). Admin CRUD under
  `tools.assistantUsagePolicy.*`. The FK is allowed by HR-BRIDGES-004 E4 only because the standalone
  `Tools` package requires Identity (D11).
- `ToolsAssistantUsage` (`blueprint/tools/assistant-usage.module.yaml`): the ledger, one row per
  `(accountId, period)` with `period` as `YYYY-MM` in UTC, `inputTokens`, `outputTokens`. `accountId`
  is a plain id with no FK, so a deleted account's tokens keep counting toward the month's total.
  Reads and `sum` are generated; every write operation is excluded, so the ledger is NOT writable
  through GraphQL or REST.

**Permissions** (`#region tools.assistant` of `tools.seed.ts`, `roleIds: []`, granted through IAM roles
by hand): `tools.assistant.access` (the «Assistant» menu section) and `tools.assistant.ask` (the ask
operation, status query and chat; reserved for the operation arriving in group 2).

**Key-value keys** (declared in `tools.seed.ts`, seeded at boot by `ToolsSeeder` through
`TOOLS_KEY_VALUE_SEEDER` with `value` outside `conflictUpdateFields`, so operator values survive):

| Key                         | Type    | Seeded value | Meaning                                   |
| --------------------------- | ------- | ------------ | ----------------------------------------- |
| `tools.assistant.isEnabled` | BOOLEAN | `null`       | Master switch; anything but `true` is off |

The model of the assistant and its monthly limit over all accounts are not key-values: they are the
active version and `monthlyTokenLimit` of the agent `tools/assistant`, set in the agent manager.

**The provider credential is not a key-value.** Each provider adapter reads its own environment
variable on every question; the Anthropic adapter reads `ANTHROPIC_API_KEY` from `backend/.env`. It is
not read at boot, so a project that never turns the assistant on boots without it. A missing or blank
variable fails that question as a provider error, with no provider call and no usage recorded.

**Write the ledger: the atomic `increment`.** `ToolsDrizzleAssistantUsageRepository.increment({
accountId, accountUsername, period, inputTokens, outputTokens })` is a single `INSERT … ON CONFLICT
(account_id, period) DO UPDATE` that adds to the counters, so concurrent records are both counted and a
new period creates its row. `accountUsername` is the token account's username, copied as the label of
the usage list (no `iam` read): the conflict refreshes it, so only the current period's row follows a
rename. It is the only writer; never update the row by read-modify-write.

**Check the quota: `ToolsAssistantQuotaService`** (in `assistant-usage`, exported from
`@app/tools/assistant-usage/index.js` with the module's services). `check({ accountId, roleIds })`
returns `ALLOWED | DISABLED | ACCOUNT_LIMIT` (`ASSISTANT_QUOTA_VERDICT`), in that order of
evaluation. The effective account limit is the highest among the policies of the account's roles; no
policy means no account limit (the framework does not invent one). The limit of the agent is checked by
the agent runner, not by this service, and answers `tools.error.assistantAgentLimit`. It
reads its key through the `tools` BC's own `ToolsKeyValueConfigService`, not the bridge port. The
check is not a reservation: the overshoot is at most one call per concurrent request. A consumer in
ANOTHER BC must not inject the service; a port for it belongs with the operation that needs it.

**Read the manual: `ManualSectionReader`** (`@aurora/modules/manual/index.js`, port in
`domain/manual-section-reader.port.ts`, adapter `ManualCatalogSectionReader`, exported by
`ManualModule`). `read({ lang, sectionIds, permissions })` returns the sections the principal's
`dPermissions.all` allows, in the order requested and once each; unknown or forbidden ids are dropped
silently. The scaffold binds no assistant.

**Composition point.** The three pieces are wired by their own modules: the quota service by the
`assistant-usage` module's service list, the reader by `ManualModule` (imported by `app.module.ts`
from its own barrel, never from the `@aurora/modules` root barrel: HR-MODGRAPH-001). The model
provider port is `TOOLS_ASSISTANT_MODEL`, bound to the Anthropic adapter in `@config/tools-assistant/`.

**Frontend mount.** The admin layout renders the chat through the port `HelpAssistantEntry`
(`frontend/src/@aurora/modules/manual/`), never by importing `tools`. The `tools` manifest
(`blueprint/packages/tools.yaml`, `frontend.bindings`) binds it to `ToolsHelpAssistantEntry`; the scaffold
binds nothing, so its layout shows no assistant. One assistant per app: the last binding wins. The
port hands over a `loadComponent()` that imports the chat on demand, and the manifest imports the
adapter's own file, not the `assistant` barrel: the bindings are eager app providers, so either
mistake puts the chat in the initial bundle (it pushed it past the 2 MB budget error).

### Voice

Present state: the voice channel of the assistant (`backend/src/@app/tools/assistant-voice/`, rules in its
`README.md`).

- Ports (`domain/`, neutral types, one phrase at a time): `TOOLS_ASSISTANT_STT`
  (`transcribe({ audio: PCM16 LE mono 16 kHz, lang }) -> { text }`, `''` when nothing was understood) and
  `TOOLS_ASSISTANT_TTS` (`synthesize({ text, lang })` yields PCM16 LE mono 24 kHz chunks). Every failure,
  including a missing configuration, is a `ToolsAssistantVoiceError` that never carries provider text or keys.
- Voice service (`application/`): `transcribe` and `runTurn(input, principal, sink, signal)`, the whole voice turn:
  speech to text, manual search, `ToolsAskAssistantAssistantUsageHandler.prepare` with the voice channel (same
  validation and quota as a typed question), `askStream` on `TOOLS_ASSISTANT_MODEL` (yields `answer-delta` pieces,
  then `complete` with the parsed output), one `TOOLS_ASSISTANT_TTS` call per sentence while the model keeps
  streaming, and `finish` (usage, filtering, store). The server speaks only the `answer` its own call produced;
  no text and no turn id come from the client. The `signal` cuts the speech only: the model call finishes and the
  turn is stored whole. The model gets `channel: 'voice'` (an instruction in the last user message only, so the
  system prompt stays one cacheable prefix).
- Adapters (`@app/tools/elevenlabs/`, bound in `@config/tools-assistant/`): speech to text and text to speech.
  The API key is read from `ELEVENLABS_API_KEY` on every call (never cached), the voice from the key-value
  `tools.assistant.voiceId`. The provider SDK never leaves that folder.
- Keys: `tools.assistant.isPushToTalkEnabled` and `tools.assistant.isHandsFreeEnabled` (only `true` enables
  each mode), `tools.assistant.voiceId`. The assistant status exposes the two modes as
  `isPushToTalkEnabled` / `isHandsFreeEnabled`. Key-values are cached per backend process.
- Gateway `@api/tools/assistant-voice` (namespace `/tools-assistant-voice`): the handshake verifies the access token, its liveness, the `tools.assistant.ask` permission
  and that `tools.assistant.isEnabled` plus at least one mode key are on (refusals `unauthorized`,
  `forbidden`, `unavailable`); every message re-asserts token, permission and the switches, and a failure emits
  `voice:session-ended` (`unauthorized` or `unavailable`) and disconnects. One turn in flight per socket. A phrase is bounded to 30 s
  (960 000 bytes of PCM16 16 kHz).
  - Client to server: `voice:phrase` (`audio`, `lang`, `conversationId`, `route`, optional `form` and `screen`: the
    same context a typed question sends) and `voice:cancel-speech` (barge-in: aborts the speech of the turn in
    flight, takes no lock, does nothing with no turn).
  - Server to client, in order: `voice:transcript` (`{ text }`; an empty text ends the turn), `voice:audio` (PCM16
    chunks), `voice:audio-end` (once, after the last sentence; never after a cancel or a model failure),
    `voice:turn` (the stored turn plus the question, and `isSpeechFailed: true` when the voice failed; always last of a completed turn), `voice:error`
    (`{ code }`) and `voice:session-ended` (above).
  - Error codes: `INVALID_PAYLOAD`, `PHRASE_INVALID`, `PHRASE_TOO_LONG`, `BUSY`, `VOICE_FAILED`, plus the ask
    refusals `ASSISTANT_DISABLED`, `ACCOUNT_LIMIT`, `AGENT_LIMIT`, `QUESTION_TOO_LONG`, `INVALID_INPUT`,
    `INVALID_SCREEN`, `PROVIDER_FAILED`, `TURN_NOT_STORED`. A failed step ends that turn, never the session. If the
    voice fails mid-turn, the audio end is still sent and the turn is still stored and delivered with
    `isSpeechFailed: true`; no `voice:error` follows and the chat shows `VOICE_FAILED` next to the answer.
- Contract battery: `describeSpeechToTextContract` / `describeTextToSpeechContract` from
  `assistant-voice/domain/testing/`; every adapter spec calls it with its transport faked.
- The `assistant-voice` barrel is never re-exported by the `tools` core barrels; provider SDKs live in
  `@app/tools/<provider>/`. Rules and what does not belong: `assistant-voice/README.md`.
- Local profile (offline): the model is the active version of the agent `tools/assistant`, so choose a
  version with provider `openai-compatible` and effort `none` in the agent manager; for speech, in
  `@config/tools-assistant/tools-assistant.providers.ts` bind `TOOLS_ASSISTANT_STT` to `ToolsSherpaSpeechToTextService` and `TOOLS_ASSISTANT_TTS` to
  `ToolsSherpaTextToSpeechService` (`@app/tools/sherpa/`); each port is bound on its own, so any mix with the
  cloud adapters is valid. Env vars, read on every use: `TOOLS_ASSISTANT_LOCAL_MODEL_URL`,
  `TOOLS_ASSISTANT_LOCAL_STT_MODEL_DIR`, `TOOLS_ASSISTANT_LOCAL_TTS_MODEL_DIR` (a blank one fails the call
  naming it); the model id is the one of the version. Measured constraints: the model request
  sends `reasoning_effort: 'none'` and reads `content` only (Qwen 3.x otherwise returns it empty); set the model
  context length at load in LM Studio; the TTS adapter normalizes Spanish text first (known limit: acronyms are
  read as words); Whisper needs no `DYLD_LIBRARY_PATH` on darwin-arm64; model files stay outside the repo and
  out of CI. Never re-export `sherpa/` or `openai-compatible/` from a `tools` barrel (the isolation spec
  `tools-local-adapter-isolation.spec.ts` guards it).

### Gotchas

- Raise a limit by editing the policy row (per account) or the agent (all accounts together); both are
  read on every question.
- A test case of the assistant is made from a stored turn with
  `toolsCreateAssistantCaseAssistantConversation` (REST `POST
  tools/assistant-conversation/create-assistant-case`): it needs `tools.assistantConversation.get` AND
  `tools.agentCase.load`. `@Auth` grants on ANY of its permissions, so the handler checks the second.
- The `period` is UTC: a request at 00:30 local on the 1st may still belong to the previous month.
- A policy limit or an agent limit of `0` blocks from the first token; an agent with no limit (`null`) has none.

---

## table-view — saved views of a list

A view is a named, server-side snapshot of how a list looks: its filter, its sort and its column
layout (visibility, order, pinning). It belongs to one list, identified by a `tableId`
(`<bc>.<module>.<variant>[.<dataKey>]`, camelCase segments, e.g. `iam.tag.list`). Aggregate
`ToolsTableView`, module `blueprint/tools/table-view.module.yaml`, code in
`backend/src/@app/tools/table-view/`.

### Owner operations

The generated writes and every generated read (`find`, `findById`, `get`, `paginate`, `count`, `max`,
`min`, `sum` of the API and the UI) are excluded: there is no administration screen and no generic
read API, and the only permission of the module is `tools.tableView.share`. The `app` layer of the
reads stays, because the owner operations inject `ToolsGetTableViewsService` and
`ToolsFindTableViewByIdService`. Migration `0006_delete_tools_table_view_crud_permissions` (activate
it and call `run-scripts`) deletes the old `tools.tableView.access|get|create|update|upsert|delete`
rows from existing databases.
Every write goes through five `additionalApis`, all `@Auth()` with the account taken from the token
(`@CurrentAccount()`), never from the payload:

| Operation | Purpose |
| --- | --- |
| `get-visible` | The views of one `tableId` the account may see |
| `create-own` | Create a personal or a shared view |
| `update-own` | Rename, change the state, share or unshare |
| `delete-own` | Delete a view |
| `set-active` | Record the view the account last chose for the `tableId` (`activeViewId` of its default view) |

### Rules

- **State.** `state` holds only `filter`, `sort` and `columns`. Any other key (search, page, size)
  is rejected with a 400: the working state of the list lives in the URL.
- **Read permission.** Every operation derives `<bc>.<module>.get` from the first two segments of
  the `tableId` and answers 403 without it. The client never sends it; `iam.sudo` does not exempt.
- **Visibility.** `get-visible` returns the account's own personal views plus the shared views whose
  `tenantId` is one of its DIRECT tenants (`account.tenants`) or one of their ancestors
  (`account.dAncestorTenants`). Never `dTenants`: a parent does not see its children's views, and
  siblings do not see each other's. An empty tenant list matches nothing.
- **Sharing.** Needs the global permission `tools.tableView.share` and a `tenantId` that is a direct
  tenant of the owner (400 otherwise). A personal view carries no tenant. Permission-to-role
  assignment is manual (the seed ships `roleIds: []`).
- **Edit and delete.** Only the owner. `iam.sudo` also edits and deletes SHARED views of others,
  including ownerless ones, but never moves them (tenant or personal) and never touches another
  account's personal view. A view the account may not edit answers 404, so its existence does not leak.
- **Default view.** One personal view per account and `tableId`, flagged `isDefault`, written only by
  `set-active`: deterministic UUID v5 id (`uuid(seed)` of `core-back`) plus upsert with
  `conflictUpdateFields` limited to `activeViewId` and `updatedAt`, so concurrent first writes keep
  one row. It holds ONLY the `activeViewId` pointer (no columns, filter or sort); an old row may
  still carry an unused `state.columns`, which nothing reads. It is never shared; no other
  operation creates or converts a default view. The pointer is a plain id, not checked against the
  visible views: the client resolves it and falls back to «Vista predeterminada» when it is stale.
  `get-visible` returns the default row with its `activeViewId`. There is no operation that saves
  column layouts on the server: manual column changes last for the browser tab session.
- **Account cleanup.** The `iam.account.deleted` listener deletes the account's personal views
  (default included) and keeps its shared views with `ownerAccountId` null.

### Frontend

`DataTableLayoutStore` (`@aurora/components/data-table/services/data-table-layout-store`) is the
port `au-column-toggle` uses to keep its layout. `tools` binds nothing to it: every application
uses the scaffold's `SessionStorageDataTableLayoutStore`, so manual column changes last for the
browser tab session, like the manual filter, sort and search. Only the active view travels across
sessions and devices, and a new session applies its filter, sort and columns.

`DataTableViewsStore` is the port of the views manager (`au-data-table-views`). The scaffold binds
`NoDataTableViewsStore` (no views, manager not rendered); an application that installs `tools` gets
`TableViewToolsStore`, bound the same way. It lists the visible views without the default row,
takes `activeViewId` from it, calls the owner operations and `set-active`.

### What does NOT belong

- Search, page or page size in `state`.
- Using `dAncestorTenants` or the view's `tenantId` as an authorization or data scope: it only
  decides which shared views an account sees.
- Generated writes or a `hasTenant: true` scope on this module: the visibility rule is hand-written
  (direct plus ancestors, not `dTenants`).
- Validating a saved filter against the list's columns on the server.

---

## Decision summary

| You need…                                                | Use            | Authored where                              | Triggered how                          |
| -------------------------------------------------------- | -------------- | ------------------------------------------- | -------------------------------------- |
| A runtime config value / flag / secret                   | **key-value**  | n/a (data in DB)                            | Inject port, call get/set              |
| A Postgres function / procedure / trigger                | **procedures** | `database/procedures/<name>/<N>.sql`        | Boot seed → activate → `run-scripts`   |
| A schema change or one-shot data migration               | **migrations** | `database/migrations/<NNN>_<slug>.sql`      | Boot seed → activate → `run-scripts`   |
| Operator-defined fields on your own aggregate             | **custom-fields** | `<bc>/<module>.module.yaml` (`hasCustomFields: true`) | `catalyst generate` — write path is generated |
| Write/read another BC's custom-field values from code    | **custom-fields** | n/a                                         | Inject `TOOLS_CUSTOM_FIELD_VALUE_STORE`, call `saveByKey`/`readByKey` |
| Read an administrator-configured mailbox                 | **mailbox**    | `<bc>/<module>.module.yaml` (`mailboxId` FK) | Inject `TOOLS_MAILBOX_INBOUND`, `resolveConnection` → `MailboxReaderService` |
| Send e-mail from an administrator-configured mailbox     | **mailbox**    | same `mailboxId` FK                          | Inject `TOOLS_MAILBOX_SENDER`, `send` |
| Write a file to an administrator-configured external storage | **file-storage** | `<bc>/<module>.module.yaml` (`fileStorageId` FK) | Inject `TOOLS_FILE_STORAGE_WRITER`, `write` |
| Let each account keep named views of a list (filter, sort, columns) and return to the active one | **table-view** | `blueprint/packages/tools.yaml` (`frontend.bindings`) | Installing `tools` binds `TableViewToolsStore` to `DataTableViewsStore`; the column layout itself stays session-scoped |
| Bound the monthly tokens of the assistant, per account or over all | **assistant** | `blueprint/tools/assistant-usage-policy.module.yaml` (policy rows) + the limit of the agent | Call `ToolsAssistantQuotaService.check` before the provider; record with `increment` |
| A lifecycle or client-edited rules for your aggregate | `automation` BC | See `catalyst-automation` | See `catalyst-automation` |

## Commands

```bash
# Operate procedures / migrations after boot (auth: tools.<module>.update)
POST /tools/procedure/run-scripts     # deploy all pending procedures (one TX)
POST /tools/procedure/check-script    # recompute live hash, flag drift
POST /tools/procedure/down-script     # rollback one procedure
POST /tools/migration/run-scripts     # apply all pending migrations in order (one TX)
POST /tools/migration/down-script     # rollback one migration
# Mailbox catalog (auth: tools.mailbox.update for the id tests, create OR update for the unsaved tests, get for the template)
POST /tools/mailbox/test-inbound-connection   # { id } -> { success, errorCode }
POST /tools/mailbox/test-outbound-connection  # { id, recipient } -> { success, errorCode }
POST /tools/mailbox/test-unsaved-inbound-connection   # { provider, secret, address } -> { success, errorCode }, writes nothing
POST /tools/mailbox/test-unsaved-outbound-connection  # { provider, secret, address, recipient } -> { success, errorCode }, writes nothing
GET  /tools/mailbox/get-secret-template       # direction=INBOUND|OUTBOUND, provider
# File storage catalog (auth: tools.fileStorage.update for the id test, create OR update for the unsaved test, get for the template)
POST /tools/file-storage/test-connection      # { id } -> { success, errorCode }
POST /tools/file-storage/test-unsaved-connection  # { provider, secret } -> { success, errorCode }, writes nothing
GET  /tools/file-storage/get-secret-template  # provider
```

## Resources

- **Cross-BC wiring**: `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` — the
  port/adapter mechanics behind `TOOLS_KEY_VALUE_CONFIG`.
- **Domain doc**: `blueprint/tools/CONTEXT.md` — business overview of the `tools` BC, including the
  custom-field modules and capability.
- **Schemas**: `blueprint/tools/*.module.yaml` — source of truth for each aggregate.
- **Custom-field ports**: `backend/src/@bridges/tools/custom-field/ports/` (definition reader) and
  `backend/src/@bridges/tools/custom-field-entity/ports/` (entity registrar).
- **Custom-field live example**: `blueprint/fixture/`, `backend/test/acceptance/fixture/`.
- **Table views**: `blueprint/tools/table-view.module.yaml`, `backend/src/@app/tools/table-view/`,
  `backend/test/acceptance/tools/table-view.e2e-spec.ts`, frontend adapter
  `frontend/src/app/domains/admin/apps/tools/table-view/data-access/`.
- **Assistant**: `blueprint/tools/assistant-usage*.module.yaml`, `backend/src/@app/tools/assistant-usage/`
  (quota in `application/quota/`), `backend/src/@aurora/modules/manual/` (section reader), seeds in
  `backend/src/@app/tools/tools.seed.ts`; specs `openspec/specs/tools-assistant-*/` and
  `openspec/specs/user-manual-assistant/`.
- **Assistant voice**: `backend/src/@app/tools/assistant-voice/` (ports, voice service, contract battery, `README.md`), `backend/src/@app/tools/elevenlabs/`, `sherpa/` and `openai-compatible/` (adapters), `backend/src/@api/tools/assistant-voice/` (gateway).
- **Mailbox**: ports in `backend/src/@bridges/tools/mailbox/ports/`; reader port and provider
  descriptors in `backend/src/@aurora/modules/mailbox/`; composition point
  `backend/src/@config/mailbox/` (see `catalyst-provider-composition`).
- **HTTP monitor**: contract in `backend/src/@aurora/modules/http-monitor/`, adapter in
  `backend/src/@bridges/auditing/http-communication/adapters/`, recorder and body functions in
  `backend/src/@app/auditing/http-communication/shared/`, binding in
  `backend/src/@bridges/providers/auditing-http-monitor.bridge.ts`, declarations beside each consumer.
- **File storage**: port in `backend/src/@bridges/tools/file-storage/ports/`; provider-neutral types,
  `FileStorageError` and the SFTP descriptor in `backend/src/@aurora/modules/file-storage/`;
  composition point `backend/src/@config/file-storage/` (see `catalyst-provider-composition`).
