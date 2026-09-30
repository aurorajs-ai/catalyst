---
name: catalyst-tools
description: >
  Platform tooling provided by the `tools` bounded context — five reusable capabilities you should
  reach for instead of reinventing them: key-value (runtime application-wide config / feature flags /
  encrypted secrets), procedures (lifecycle of Postgres FUNCTIONs / PROCEDUREs / TRIGGERs),
  migrations (DDL/DML schema evolution with activation + rollback), and custom-fields (runtime-defined
  fields captured on ANY consuming aggregate via `hasCustomFields: true`, with a generated write path,
  required-field enforcement and filtering), and state-machine (a configurable lifecycle — states,
  transitions, authorized roles, history — for ANY consuming entity, adopted through three ports;
  it lives in the `automation` bounded context, documented here until a dedicated skill exists).
  Trigger: whenever a design needs to STORE OR READ
  configuration at runtime, persist a feature flag, keep an encrypted credential, SEED a BC's
  configuration keys at bootstrap, INSTALL OR VERSION a stored procedure / function / trigger, EVOLVE
  THE DATABASE SCHEMA / run a one-shot data migration, let an ENTITY CAPTURE RUNTIME-DEFINED FIELDS
  without a schema change, or give an entity a LIFECYCLE (statuses, allowed transitions, who may run
  them, history) editable without a deploy — EVEN IF the user does not name the `tools` BC. Also fires when you see
  `TOOLS_KEY_VALUE_CONFIG`, `IToolsKeyValueConfig`, `TOOLS_KEY_VALUE_SEEDER`, `IToolsKeyValueSeeder`,
  files under `database/migrations/` or `database/procedures/`, `run-scripts` endpoints,
  `hasCustomFields`, `customFieldValues`, `TOOLS_CUSTOM_FIELD_DEFINITION_READER`,
  `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`, `CustomFieldCatalogService`,
  `AUTOMATION_STATE_MACHINE_REGISTRAR`, `AUTOMATION_STATE_MACHINE_TRANSITIONER`, `AUTOMATION_STATE_MACHINE_READER`,
  or `state-machine-*` modules. Does NOT cover the webhook
  module (not yet implemented) and does NOT replace `catalyst-cross-bounded-context-ports` for the
  wiring mechanics — it points there.
license: MIT
metadata:
  author: aurora
  version: '1.1'
---

## When to Use

Reach for this skill at **design time**, before hand-rolling infrastructure. The `tools` BC already
provides five battle-tested capabilities. Ask yourself, while shaping any feature:

- "Does this need a value that changes without a redeploy?" → **key-value**
- "Does this need DB-side logic (a function, trigger, heavy calc in SQL)?" → **procedures**
- "Does this change the schema, or backfill/transform existing data?" → **migrations**
- "Does an entity need operator-defined fields with no YAML change per field?" → **custom-fields**
- "Does an entity have a lifecycle (statuses, allowed transitions, roles, history) the client edits?" → **state-machine**

The decisive difference is **how each is consumed**, and it changes how you design:

| Need                                                                     | Tool               | Nature                         | How you consume it                                                                 |
| ------------------------------------------------------------------------ | ------------------ | ------------------------------ | ---------------------------------------------------------------------------------- |
| Config modifiable without redeploy, feature flag, encrypted credential   | **key-value**      | **Runtime** (you call it)      | Inject the port `TOOLS_KEY_VALUE_CONFIG` and call `getKeyValue` / `setKeyValue`    |
| Install / version a Postgres FUNCTION, PROCEDURE or TRIGGER              | **procedures**     | **Declarative (boot) + API**   | Drop a `.sql` file on disk; the boot seeder registers it; activate + `run-scripts` |
| Add/alter a column, create a table, one-shot data migration             | **migrations**      | **Declarative (boot) + API**   | Drop a `.sql` file on disk; the boot seeder registers it; activate + `run-scripts` |
| Runtime-defined fields on YOUR aggregate, no schema change per field      | **custom-fields**   | **Declarative (YAML) + generated code** | Set `hasCustomFields: true` on your module's YAML and regenerate         |
| A lifecycle for YOUR aggregate: states, transitions, roles, history      | **state-machine**   | **Runtime ports + YAML relation** | Register at boot, `enter` on create, `transition` per change, `stateId` `readOnly` |

`tools` is an infrastructure provider consumed by all other BCs. Its behavioral cross-BC surface is
the set of ports it publishes (key-value, custom-fields; the state-machine ports belong to `automation`; see
[Critical: cross-BC access](#critical-cross-bc-access)).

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

`hasCustomFields: true` on `<bc>/<module>.aurora.yaml` (outside `tools`) makes the generator emit,
per module: the satellite table `<bc>_<module>_custom_field_value` (typed columns, `UNIQUE
(parentId, definitionId)`), a value repository and value service, the `customFieldValues` GraphQL
relation and `<Bc><Module>CustomFieldValueInput` type, and a boot registration provider. Nothing is
emitted for a module without the flag.

The generated `create` and `updateById` accept `customFieldValues: [{ definitionId, value }]` in
the SAME payload as the parent, and persist the parent row plus every value row in ONE database
transaction - any rejection (validation, a missing required value, a database error) leaves
neither the parent nor any value written. Before that transaction opens, every value is validated,
fail-closed, through `IToolsCustomFieldDefinitionReader` (`@bridges/tools/custom-field/ports`,
token `TOOLS_CUSTOM_FIELD_DEFINITION_READER`), scoped to the module's `aggregateName` as
`entityType`: an unknown, soft-deleted or unassociated `definitionId` is rejected, and each value
is routed to its typed column (NUMBER rounded to `scale`; SELECT/MULTISELECT checked against
`listActiveOptionIds`; ENCRYPTED — a string — stored as ciphertext under the framework's RSA key
pair, encrypted exactly once with `Crypt.encryptWithAuroraPublicKey`). Errors are 400s under the
`tools.error.customFieldValue*` i18n keys (`backend/src/i18n/{en,es}/tools.json`).

### ENCRYPTED — write-only, masked on every read

An `ENCRYPTED` definition's value is stored in its own `value_encrypted` column, typed
`encrypted` — the same masked-property type `secret`/`password` use. No API read ever returns it:
the FieldSchema's `encrypted` type handler masks it on every `@Format` pass (including
`customFieldValues` loaded as a relation), and the masked-property query guard rejects any
`where`/`order`/`aggregation` dot-path that names `valueEncrypted`. Server-side code recovers the
plaintext explicitly, at the point of use: read the row through the module's value repository (no
`@Format` there) and call `Crypt.decryptWithAuroraPrivateKey` on the stored column — the same call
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
business rule (`cliter/tools/business-rules/custom-field.md`).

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
`IToolsCustomFieldEntityRegistrar.register(<aggregateName>, <label>)`
(`@bridges/tools/custom-field-entity/ports`, token `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`),
idempotently, without ever overwriting an operator's `isActive=false`. It lives outside the BC's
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
with the `tools` bounded context, so **an application that installs `tools` into a fresh scaffold
must add the binding by hand** - nothing regenerates it.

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

`cliter/fixture/` (`custom-field-parent`, `i18nStrategy: table`; `custom-field-child`, no i18n)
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

## state-machine — a configurable lifecycle for a consuming entity

A state machine gives an aggregate states and transitions that live in tables the client edits with
no deploy. The consumer declares its entity, categories and minimum states in code; the machine
validates every transition, authorizes it by role and records a history row. Six modules in `automation`
(`state-machine-machine`, `-category`, `-state`, `-transition`, `-transition-role` pivot, `-history`)
carry the data and the admin screens; you consume it through three ports.

> The state machine lives in the `automation` bounded context (`cliter/automation/`,
> `@app/automation/`, `@bridges/automation/state-machine/`), not in `tools`. This section stays in this
> skill until the rules engine (T-134) adds a second engine and a dedicated `automation` skill
> becomes worth creating.

### What belongs in the machine, and what does not

| Belongs in the machine | Does NOT belong in it |
| ---------------------- | --------------------- |
| States (code, name, color, sort, category, initial and minimum flags) | Retry counting, backoff, scheduling: the consumer's job decides WHEN to request a transition |
| Transitions (from, to, automatic or manual) and their authorized roles | Notices or side effects on entering a state |
| One append-only history row per entry and per transition | A rule engine deciding whether a transition SHOULD happen |
| Guards: same-machine rows, minimum states, one initial state | Concurrency control on the consumer's row: two concurrent transitions both read the same stored state and the later update wins; ordering is the consumer's job |

### The consumer contract

1. **YAML.** Declare `stateId` (`type: id`, `nullable: false`, `readOnly: true`) with a many-to-one
   relationship to `AutomationStateMachineState` (`modulePath: automation/state-machine-state`, `field: state`).
   `readOnly` removes the key from every generated input and makes `@ApplySchema` reject it, so no
   generic create or update can move the state.
2. **Register at boot.** A provider implementing `OnApplicationBootstrap` injects
   `AUTOMATION_STATE_MACHINE_REGISTRAR` and calls `register(declaration)` with `entityType`, `label`,
   `categories`, `minimumStates` and an optional `initialConfiguration` (other states, transitions,
   `roleIds`). Entity, categories and minimum states are ensured on every boot and never updated;
   the initial configuration is seeded once, when the machine did not exist. Exactly one state
   across minimum and configured states is `isInitial`; a malformed declaration fails boot.
3. **Enter on create.** The create handler opens a transaction, calls
   `AUTOMATION_STATE_MACHINE_TRANSITIONER.enter(entityType, itemId, account, options)`, and persists the
   returned state id as `stateId` (through the create SERVICE, which accepts `readOnly` fields).
4. **Transition per change.** A YAML `additionalApis` operation (one handler shared by its resolver
   and controller) reads the item's STORED `stateId`, calls `transition(entityType, itemId,
   fromStateId, toStateId, isAutomatic, account, options)` and writes the new `stateId` only after
   the port accepts. Pass the transaction in `options.transaction` (`handlerMeta.repositoryOptions`)
   so the history row and the state change commit or roll back together. Forward the current
   account with `@CurrentAccount()` for manual transitions.
5. **Filter by category** with the query DSL, no dedicated code:
   `where: { state: { category: { code: { in: [...] } } } }`.

`AUTOMATION_STATE_MACHINE_READER.findStateByCode(entityType, code)` resolves a state (id, code, name,
color, category code, initial flag) or `null`.

### Semantics to know

- A transition runs only when the row (from, to, mode) exists. Manual: the account must hold one of
  the row's roles, and a row with no roles runs for nobody (fail-closed). Automatic: roles are
  ignored and no account is recorded.
- A state that is not initial and has no incoming transition is unreachable: that is how a reserved
  state exists. There is no "reserved" flag.
- Minimum states cannot be deleted or change category; their name and color stay editable. The
  initial state can be neither unflagged nor deleted; marking another state initial moves the flag.
- Clients cannot create or delete machines or categories, and history exposes no write operation.
  Their YAML keeps `create` (the registrar needs the application create service) and drops the
  public create API through `excludedFiles`; the frontend create entry points (`/new` route, "new"
  button, create mutation) are removed by hand in the generated files, so a `--force` regen brings
  them back until the generator can express it (T-221).
- A state that appears in history cannot be deleted (foreign key); retire it by removing its
  incoming transitions.
- The `automation` BC is stripped from `catalyst new` scaffolds, like `tools`, and is not offered by
  `catalyst add`, so the machine is not installable in a scaffolded application.

### Live example

`cliter/fixture/stateful-item.aurora.yaml`, its registration provider
(`backend/src/@app/fixture/shared/services/fixture-state-machine.registration.ts`), its create and
transition handlers, and `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts`.

---

## Decision summary

| You need…                                                | Use            | Authored where                              | Triggered how                          |
| -------------------------------------------------------- | -------------- | ------------------------------------------- | -------------------------------------- |
| A runtime config value / flag / secret                   | **key-value**  | n/a (data in DB)                            | Inject port, call get/set              |
| A Postgres function / procedure / trigger                | **procedures** | `database/procedures/<name>/<N>.sql`        | Boot seed → activate → `run-scripts`   |
| A schema change or one-shot data migration               | **migrations** | `database/migrations/<NNN>_<slug>.sql`      | Boot seed → activate → `run-scripts`   |
| Operator-defined fields on your own aggregate             | **custom-fields** | `<bc>/<module>.aurora.yaml` (`hasCustomFields: true`) | `catalyst generate` — write path is generated |
| A lifecycle (states, transitions, roles, history) for your aggregate | **state-machine** | `<bc>/<module>.aurora.yaml` (`stateId` `readOnly` relation) + a boot provider | Registrar at boot, `enter` on create, `transition` per change |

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
- **Domain doc**: `cliter/tools/CONTEXT.md` — business overview of the `tools` BC, including the
  custom-field modules and capability.
- **Schemas**: `cliter/tools/*.aurora.yaml` — source of truth for each aggregate.
- **Custom-field ports**: `backend/src/@bridges/tools/custom-field/ports/` (definition reader) and
  `backend/src/@bridges/tools/custom-field-entity/ports/` (entity registrar).
- **Custom-field live example**: `cliter/fixture/`, `backend/test/acceptance/fixture/`.
- **State-machine ports**: `backend/src/@bridges/automation/state-machine/ports/` (registrar, transitioner,
  reader) and their adapters in `.../adapters/`.
- **State-machine live example**: `cliter/fixture/stateful-item.aurora.yaml`,
  `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts`.
