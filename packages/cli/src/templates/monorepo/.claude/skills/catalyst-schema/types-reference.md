# Type Selection & Varchar Length Standards

## Type Selection Guide

| Use Case            | Type            | Configuration                  | Notes                                         |
| ------------------- | --------------- | ------------------------------ | --------------------------------------------- |
| UUID identifiers    | `id`            | NO `length` property           | **CRITICAL: Never add `length` to `id` type** |
| Short text          | `varchar`       | `maxLength: N`                 | Names, titles, codes                          |
| Long text           | `text`          | -                              | Descriptions, content                         |
| Fixed-length text   | `char`          | `length: N`                    | Country codes, currency                       |
| Passwords           | `password`      | -                              | Auto-hashed by Aurora, masked on read         |
| Secret, stored verbatim | `secret`    | `maxLength: N`                  | Masked on read, stored in clear — for values the server must look up by exact value (e.g. OAuth tokens) |
| Secret, recoverable | `encrypted`     | `maxLength: N`                  | Masked on read, stored as ciphertext (`text` column regardless of `maxLength`), server-side decrypt only — see "Masked types" below |
| Integer counters    | `int`           | -                              | Standard integers                             |
| Large numbers       | `bigint`        | -                              | > 2 billion                                   |
| Small numbers       | `smallint`      | -                              | 0-255 range                                   |
| Money/decimals      | `decimal`       | `decimals: [precision, scale]` | Never use float for money                     |
| Approximate         | `float`         | -                              | Scientific only                               |
| Date + time (ISO)   | `dateTime`      | -                              | An instant in a Postgres `timestamp` column (timezone-bearing unless `applyTimezone: false`), written as an ISO string, read back as raw Postgres text — see "How a date value travels" below (e.g. `expiresAt`) |
| Date only           | `date`          | -                              | A calendar day in a Postgres `date` column — no time, no timezone (birthdays, deadlines) |
| Epoch (numeric)     | `timestamp`     | -                              | Integer Unix epoch (`number`) in a `bigint` column; a string is rejected, even a numeric one; rarely needed |
| True/false          | `boolean`       | -                              | Use is*/has*/can\* prefix                     |
| Fixed options       | `enum`          | `enumOptions: [...]`           | Document each option                          |
| Structured data     | `json`, `jsonb` | -                              | Use jsonb for PostgreSQL                      |
| Navigation property | `relationship`  | `relationship: {...}`          | One-to-many, many-to-many inverse side        |

## Masked types: `secret` vs `password` vs `encrypted`

All three mask the value on every read (`format` returns `undefined`); they differ in what is
stored and why:

| Type | Stored as | Recoverable? | Use case |
| ---- | --------- | ------------- | -------- |
| `password` | one-way bcrypt hash | No | A credential someone presents TO us — compared, never recovered (a user's login password) |
| `secret` | verbatim | Yes, trivially (it is clear text) | A value the server looks up BY EXACT VALUE (an OAuth token, matched with `where: { token: { eq } }`) |
| `encrypted` | ciphertext (RSA-wrapped AES-256-GCM key, `wrappedKey:iv:authTag:cipherText`) | Yes, via `Crypt.decryptWithAuroraPrivateKey` server-side | A credential WE present to a third party (e.g. a mailbox password) — needs the plaintext back, but never for filtering |

`encrypted` always emits a `text` column, whatever `maxLength` is declared: the ciphertext runs
several times longer than the plaintext (a 2048-bit RSA-wrapped key alone is 344 base64
characters), so a `varchar` would truncate it. The length rule still applies to the PLAINTEXT the
client sends.

**Key-rotation limit**: `encrypted` reuses the framework's OAuth RSA key pair
(`OAUTH_PUBLIC_KEY_PATH` / `OAUTH_PRIVATE_KEY_PATH`). Rotating that pair makes every previously
stored `encrypted` value permanently unrecoverable — there is no re-encryption or migration path.

## How a date value travels — the runtime chain

Authoring picks the type; this is what each type then does at runtime. Read it before touching a
form seed, a table cell or a type handler. The GraphQL layer transforms NOTHING:
`GraphQLISODateTime` and `GraphQLTimestamp` are declared in `core.graphql` with no `@Scalar()`
implementation, so graphql-js serializes them with `identityFunc` and the driver's raw value
reaches the browser unchanged. The scalar's name promises nothing.

| Link                        | `date`                                                    | `dateTime`                                                                     | `timestamp`                                                                               |
| --------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Drizzle column              | `date(col, { mode: 'string' })`                           | `timestamp(col, { mode: 'string', withTimezone: true })`                       | `bigint(col, { mode: 'number' })`                                                         |
| Value the browser READS     | `2026-08-01`                                              | `2026-08-30 22:00:00+00` — raw Postgres text: a space, not `T`; `+00`, not `Z` | an epoch number                                                                           |
| Type handler on WRITE       | `validate` only: rejects anything but a real `YYYY-MM-DD` | `validate` + `sanitize`: normalizes any parseable value to UTC ISO             | `validate` only: rejects anything but a safe integer epoch — a string, even a numeric one |
| Form model seed             | `init?.x ?? null`                                         | `init?.x ?? null`                                                              | `init?.x ?? null`                                                                         |
| Form control                | `<au-date-picker>`                                        | `<au-datetime-picker>`                                                         | —                                                                                         |
| Display (`DateCell` `kind`) | `formatIsoDate` → `DD-MM-YYYY`, never converted           | `formatIsoDateTime` → `DD-MM-YYYY HH:mm` in the viewer's timezone              | —                                                                                         |

Two consequences no single file shows:

- **Read shape ≠ write shape for `dateTime`.** What you send may be ISO; what you read back is
  Postgres text. Never assert an ISO string on a value read from the API. This is MORE load-bearing
  now that the form seeds the raw value verbatim: when the user does not touch the control, that
  Postgres text round-trips back to the server untouched, and it is the server's `dateTime` write
  handler — not the form model — that normalizes it to UTC ISO before persisting.
- **A `date` is never converted; a `dateTime` always is.** Converting a `date` to a timezone moves
  it to the neighbouring day; NOT converting a `dateTime` shows the reader someone else's clock.
  `DateCell`'s `kind` is the column's TYPE, not a formatting preference.

No handler declares `format()`: the server applies no timezone to any date field. Sources: the
column mappers in `packages/cli/src/generator/domain/config.ts`, the handlers under
`packages/core-back/src/modules/type-handlers/handlers/`, the helpers under
`frontend/src/@aurora/lib/`.

---

## Varchar Length Standards (Byte-Optimized)

**IMPORTANT: When defining varchar fields, ALWAYS use one of these standard lengths.**

These lengths are optimized for PostgreSQL byte storage efficiency:

| Length | Use Case Examples                       | Notes                                  |
| ------ | --------------------------------------- | -------------------------------------- |
| 1      | Single character flags, gender (M/F)    | Minimum length                         |
| 4      | Country codes (US, ES), file extensions | ISO codes                              |
| 8      | Short codes, abbreviations              | Currency codes with margin             |
| 16     | Short identifiers, codes                | 2^4 bytes                              |
| 36     | UUIDs in string format                  | Standard UUID length (8-4-4-4-12)      |
| 64     | Short names, usernames, slugs           | 2^6 bytes                              |
| 128    | Names, titles, email addresses          | 2^7 bytes                              |
| 255    | Standard text fields                    | 2^8 - 1 (single byte length indicator) |
| 382    | Medium text, short descriptions         | 1.5 × 255 (optimized for UTF-8)        |
| 510    | Longer descriptions, addresses          | 2 × 255                                |
| 1022   | Long text that needs indexing           | ~4 × 255 (max recommended for indexes) |
| 2046   | URLs, very long text with length limit  | Max practical URL length (~2048 limit) |

**Why these specific lengths?**

1. **Byte alignment**: PostgreSQL stores varchar with a length prefix. These values optimize storage blocks.
2. **Index compatibility**: Lengths ≤ 2046 can be indexed efficiently in PostgreSQL.
3. **UTF-8 consideration**: Lengths account for multi-byte characters (up to 4 bytes per char).
4. **URL compatibility**: 2046 is just under the 2048 practical limit for URLs.

**Selection guide:**

```yaml
# ❌ Bad - arbitrary lengths
- name: username
  type: varchar
  maxLength: 50

# ✅ Good - byte-optimized lengths
- name: username
  type: varchar
  maxLength: 64
  description: >
    User's display name. Max 64 characters.
```

**Quick reference for common fields:**

| Field Type         | Recommended Length |
| ------------------ | ------------------ |
| UUID as string     | 36                 |
| Username           | 64                 |
| Email              | 128                |
| Name/Title         | 128                |
| Phone              | 64                 |
| Short description  | 255                |
| Address line       | 255                |
| Medium description | 510                |
| Long description   | 1022               |
| URL/Link           | 2046               |
| Slug               | 2046               |

---

## Property flags: readOnly and createOnly

A property in `*.module.yaml` can declare one of three writability states. `readOnly` and
`createOnly` are mutually exclusive on the same property — declaring both is a load-time error
(`catalyst generate` fails naming the file and the property, and writes nothing).

### The three writability states

| State | Who supplies the value, and when | Declared as |
| ----- | --------------------------------- | ----------- |
| Normal (default) | The client, on create AND on every update | no flag |
| `createOnly: true` | The client, ONLY at creation — frozen forever after | `createOnly: true` |
| `readOnly: true` | Never the client — a column default, a database trigger/procedure, or an internal backend flow (a lifecycle `status`, a cascade write) | `readOnly: true` |

Concrete example already in this repo: `production-order-header.status` is `readOnly: true` — its
column default fixes it to `PENDING` on create, and only the `provision` action / backend cascades
change it afterward, never the client. A hypothetical external reference code chosen by the client
once, at creation, and never editable afterward would be `createOnly: true`.

### What each state emits, surface by surface

| Surface | Normal | `createOnly: true` | `readOnly: true` |
| ------- | ------ | ------------------- | ------------------ |
| Create input (GraphQL) + create DTO, create-many input + DTO | present | **present** | excluded |
| Update-by-id input (GraphQL) + DTO, update-many input + DTO | present | **excluded** | excluded |
| Generated form, `new` mode — render / model / validators | rendered, validated | **rendered, validated** | absent everywhere |
| Generated form, `edit` mode — render | editable | **rendered, `disabled()`** | absent |
| Generated form, `edit` mode — emitted `save` payload | key present | **key OMITTED** (never emitted as `null`/`undefined`) | (already absent) |
| Generated `*.field-schema.ts` entry | scalar entry, no flag | `createOnly: true` | `readOnly: true` |
| Runtime write pipeline (`sanitizeRecord`, via `@ApplySchema`/`@Sanitize`) | accepted | key present on an **update** → `400`; on a **create** → accepted and written | key present, **any** operation → `400` |
| Read surfaces (output type, list column, fragment) | unchanged | unchanged | unchanged |
| Persistence column (Drizzle) | unchanged | unchanged | unchanged |

The runtime distinction is operation-awareness: `readOnly` rejects a present key unconditionally;
`createOnly` rejects it only when the write is an `update`. This is carried by a MANDATORY
`operation: 'create' | 'update'` option on `@Sanitize` / `@ApplySchema` — both decorators accept
ONLY the options-object form, and a call that omits `operation` fails to compile; there is no
default. The generator declares `operation: 'create'` on create and create-many handlers,
`operation: 'update'` on the two update handlers (by-id and bulk), and — counter-intuitively, since
its payload type is the update-by-id input — `operation: 'update'` on the upsert handler too: five
emission points in total, each stating its operation explicitly, whether or not the aggregate
declares any `createOnly` property.

### What does NOT belong in `createOnly`

Three needs look similar but are a different mechanism — do not reach for `createOnly` for any of
them:

- **A UI-only lock.** Making the control look non-interactive on screen while the value is still
  writable through the API (REST or GraphQL directly) is a form concern, not a schema flag — use
  `widget` configuration. `createOnly` changes the WIRE contract itself (the key disappears from
  the update input entirely); a UI lock never does.
- **A system-computed value.** A value the client never supplies, in ANY operation, is `readOnly:
  true`, not `createOnly`. `createOnly` requires the opposite: the client MUST be able to supply the
  value once, at creation.
- **A freeze conditioned on the record's state or a state machine.** For example, "immutable once
  the record reaches an ACTIVE state" or "immutable only after the first related document is
  issued." `createOnly` is unconditional — frozen from the moment the record exists, forever, with
  no state check. A conditional freeze is hand-written logic in the handler, not a schema flag.

### Coexistence: three hand-written guards are NOT migrated to `createOnly`

`iam/account`, `hub/app`, and `tools/custom-field-definition` / `custom-field-option` each already
freeze a field by hand, and none of them adopts `createOnly` — this is a deliberate decision, not a
gap:

| Site | Behavior today | Why it stays hand-written |
| ---- | --------------- | -------------------------- |
| `iam/account` (update-by-id handler) | `409 ConflictException` with a translated message; also covers the bulk update; compares against the PERSISTED value, so echoing back the SAME value is accepted | `createOnly` answers `400` on the key's mere presence — adopting it would change a documented public error code and would start rejecting an unchanged echoed value the current rule accepts |
| `hub/app` (update-by-id handler) | Silently strips the frozen keys (`code`, `applicationId`) from the payload | `createOnly` rejects with `400` instead — a real behavior change for existing clients, which needs its own change |
| `tools/custom-field-definition` / `custom-field-option` | `400 BadRequestException` naming the field | Already the same shape `createOnly` would produce, but migrating is a code change for zero behavioral gain — not done here |

`createOnly` is the declarative mechanism for NEW fields going forward. None of these three existing
guards is replaced by it.

### The `createOnly` + `upsert` rule

The generated `upsert` handler types its payload as the UPDATE input, and `createOnly` fields are
excluded from that input by design. So an aggregate that declares `createOnly` while its upsert
handler is still actually generated fails `catalyst generate` at load time — naming the aggregate,
the property, and the remedy — before any file is written. The rule is keyed EXCLUSIVELY on
`excludedOperations` — declare `upsert` there and the same aggregate generates normally.
`excludedFiles` is deliberately NOT a suppression path for this rule: excluding
only the upsert handler's own path still leaves the upsert RESOLVER generated, importing and
injecting the handler class regardless, so the emitted backend does not compile; excluding the
whole `src/@app/**` tree also removes every `*.field-schema.ts` file, so the runtime `createOnly`
guard is never emitted at all while the still-generated `@api` contracts drop the key — a
contract-only enforcement already measured insufficient to stop a write. Either shape leaves the
module broken independent of `createOnly`, so use `excludedOperations` — the only mechanism that
declares an operation coherently absent.

### The `createOnly` + `autoIncrement` rule

`buildFieldSchemaEntries` (property-mappers.ts) emits every `autoIncrement` property (for example
`rowId`) into the generated `*.field-schema.ts` as a scalar entry with its declared type and
`readOnly: true`, so the field schema lists every queryable column. The database assigns the value,
so the property is read-only by construction and `createOnly` (writable on create) contradicts it.
`catalyst generate` fails at load time naming the aggregate and the property, and the remedy is
simply to drop `createOnly`.

### Known limitation: `update-and-increment` is hand-written, not generator-aware

`update-and-increment` ships a generated SERVICE but no generated handler — any handler driving it
is hand-written. The generator's own `createOnly` wiring (the mandatory `operation` option on
`@ApplySchema`/`@Sanitize`, above) only ever reaches the five write handlers it emits itself: create
and create-many with `'create'`, update-by-id, bulk update and upsert with `'update'`. A
hand-written `update-and-increment` handler is outside that reach: nothing in this codegen path
declares `operation` for you, and the decorator will not compile without it. **If you hand-write an
`update-and-increment` handler on an aggregate that declares `createOnly` properties, declare
`operation: 'update'` yourself** on that handler's `@ApplySchema`/`@Sanitize` call — writing
`operation: 'create'` there would compile but let the handler accept a `createOnly` key it should
reject; the generator cannot choose this for you.

### `readOnly` + `nullable: false` warning

**Do not combine `readOnly: true` with `nullable: false` and no way to fill the column.** If the
property is `readOnly: true` + `nullable: false` and NOTHING else populates the column (no
`defaultValue`, no database trigger, no procedure), the INSERT will fail: no client can supply the
value, and nothing else will. The generator cannot see triggers/procedures declared outside the
YAML, so it does not fail-fast on this — verify by hand that some other mechanism fills the column
before shipping a `readOnly: true` + `nullable: false` property.

`readOnly` is orthogonal to `widget.isDetailHidden` (which only hides the control from the detail
form — the property still lives in the model/payload) and to `type: 'secret'` / `type: 'password'`
(which mask a value on read, not block a write).

### `readOnly` is the only spelling `core-back` accepts

`readOnly` is the canonical, and only, spelling `sanitizeRecord` reads. The two places the flag
travels through disagree on which spellings they accept, and that asymmetry is deliberate:

- **YAML / CLI loader.** A property declaring `readonly: true` in `*.module.yaml` still loads
  normally: the loader normalizes it to `readOnly` in memory and emits ONE deprecation warning
  naming the file and the property before generating the `*.field-schema.ts`. Declaring BOTH
  spellings on one property is a load-time error.
- **`core-back` runtime.** `FieldSchemaScalar` has no `readonly` member at all — a hand-authored or
  un-regenerated `*.field-schema.ts` that still carries the old key fails to compile as
  `FieldSchema[]` (excess-property check), and if it reaches `sanitizeRecord` anyway (through a cast
  or an unchecked consumer), the key is simply not read: the field is treated as writable, with no
  warning.

So a schema authored by hand or through the CLI's YAML normalization always ends up with the
canonical `readOnly` key by the time it reaches the runtime — the compatibility surface lives
entirely in the loader, not in `core-back`.

## Module and pivot flag: `auditing`

```yaml
auditing:
  isActive: true          # required boolean; `false` is the same as no block
  excludedFields: [notes] # optional: property names never written to the audit record
  maskedFields: [token]   # optional: property names recorded as "[masked]" instead of their value
```

The block goes at module level and inside a many-to-many `relationship.pivot`. It replaces the legacy
`hasAuditing` boolean, which the loader rejects with an error naming the file, the module and the new
shape (it never translates it). An absent block means the entity is not audited.

- **What it does.** An audited repository writes one `data-change` record per affected row, in the same
  transaction as the write. The generated repository carries the configuration
  (`{ writer, excludedFields, maskedFields }`) and injects `AuditingWriter` only when `isActive: true`.
- **Masked types are automatic.** Properties of type `secret`, `password` and `encrypted` are always
  masked. `maskedFields` adds more; an excluded property is never masked because it is never recorded.
  `createdAt`, `updatedAt` and `deletedAt` are always excluded.
- **Validation errors (load time).** `isActive` missing or not a boolean; a list that is not a list of
  strings; a name that is not a property of the module; a name that is a `relationship` (no column); a name
  in both lists; an unknown key under `auditing`; the legacy `hasAuditing` key.
- **Per entity.** The block applies to the entity that declares it. A parent never audits its pivot
  and a pivot never audits its parent: a many-to-many pivot is audited only when its own
  `auditing.isActive` is `true`, and then the parent records the link inserts and deletes
  (`BULK_CREATED` / `BULK_DELETED`, pivot aggregate name) even when the parent is not audited itself.

Reference: `blueprint/tools/key-value.module.yaml` (`maskedFields: [value]`).

---

## Relationship flag: `traversableInTenantScope`

An optional boolean inside a property's `relationship` block, on the FK side (`type: id`) or the
navigation side (`type: relationship`).

```yaml
- name: businessPartnerId
  type: id
  relationship:
    type: many-to-one
    field: businessPartner
    aggregateName: BusinessPartnerPortalBusinessPartner
    modulePath: business-partner-portal/business-partner
    traversableInTenantScope: true
```

- **What it does.** On a `hasTenant: true` module, `@TenantConstraint` rejects with a 400 every
  relation path in a read that is not declared: a relation key in `where`, the `relations` block,
  a dotted `order`, a dotted aggregation path, the aggregated `field` argument and the client
  `constraint`. `true` lets the reads of THIS aggregate cross that relation. The generator turns
  every declared relation into the `allowedRelations` option of each emitted `@TenantConstraint`,
  named as the field schema names it.
- **Deny by default.** Absent or `false` declares nothing, and a `hasTenant: true` module that
  declares nothing rejects every relation. The generator never infers it from the target having a
  tenant column or from another module's flags.
- **One hop.** Across a declared relation only the target's own scalar fields can be used in
  `where`, `order` and `relations`. A second hop is rejected.
- **The target is not tenant-scoped by the flag.** Declaring it is your decision about what the
  target exposes.
- **No effect without `hasTenant: true`.** Other modules emit no `@TenantConstraint`.

Reference: `blueprint/business-partner-portal/partner-contact.module.yaml` declares `tenant`,
`businessPartner` and `account`. Behavioral contract: the `tenant-scope-decorators` capability spec.

---

## Relationship referential actions: `onDelete` / `onUpdate`

Optional keys inside a property's `relationship` block, on the FK side (`type: id`).

```yaml
- name: roleId
  type: id
  relationship:
    type: many-to-one
    avoidConstraint: false
    onDelete: cascade
    onUpdate: cascade
```

- **Values.** `cascade`, `restrict`, `no-action`, `set-null`, `set-default`. The generator maps the
  kebab-case spelling to Drizzle's (`no-action` becomes `no action`).
- **Only with `avoidConstraint: false`.** On `avoidConstraint: true` nothing is emitted, since no
  FK exists. Each key you omit emits nothing and the database default applies.
- **Never inferred.** The generator does not derive an action from the relationship type, the
  pivot shape or the target's flags. Declare it on every FK that needs it, identical in both YAML
  copies of the entity.

---

## `excludedOperations`: plain and layer-qualified entries

Each item of a module's `excludedOperations` is one of two forms, and both may share a list. Official grammar: `aurora-2.0`.

```yaml
excludedOperations:
  - deleteById                  # plain: every layer the operation has
  - operation: create           # qualified: only the listed layers
    layers: [api, ui]
  - operation: paginate         # retire REST only; GraphQL, @app and ui stay
    layers: [rest]
```

### The five layers

| Layer | Covers |
| ----- | ------ |
| `rest` | The operation's REST controller and its spec, their barrel entries, and the REST DTO when the operation has one (only `create`). |
| `graphql` | The operation's resolver and its spec, their barrel entries, and the GraphQL mutation or query field in the module SDL. |
| `api` | Shorthand for `rest` plus `graphql`. It exists in the YAML only; listing it together with `rest` or `graphql` resolves to the union. |
| `app` | The `@app` handler AND service of the operation, and their barrel entries. The handler is the application use case (sanitizing, events), not an API piece. |
| `ui` | Every frontend emission: route, New button, GraphQL document, detail-config mutation object, resolver options, dialog wiring. Only the operations listed below have it. |

Outside every layer, so no entry removes them: the aggregate DTO and the SDL input and output types (`<Bc>Create<Mod>Input`, the aggregate type) that the `@app` layer imports.

A plain string equals the qualified entry listing every layer the operation has. Two entries for one operation combine as the union of their layers.

### Which operations have which layers

| Operation | Layers |
| --------- | ------ |
| `count`, `max`, `min`, `sum`, `getRaw`, `upsert` | `rest`, `graphql`, `app` |
| `create`, `createBatch`, `update`, `updateById`, `delete`, `deleteById`, `find`, `findById`, `get`, `paginate` | `rest`, `graphql`, `app`, `ui` |
| `updateAndIncrement` | `app` only (no REST controller, resolver or frontend emission) |

The `ui` layer exists only for the operations the frontend gates (`FRONTEND_GATED_OPERATIONS` in `packages/cli/src/generator/domain/excluded-operations.ts`). The layers of every other operation come from the artifact paths of `OPERATIONS_PATTERN_PATHS` (`packages/cli/src/generator/utils/path-allowed.ts`): a path under `controllers` or `dto` is `rest`, under `resolvers` is `graphql`, under `@app` is `app`.

Typical uses:

- `{ operation: create, layers: [api, ui] }` removes the public create (controller, resolver, mutation, `/new` route, New button) and keeps the `@app` create service, so an internal `@bridges` port can still create records.
- `{ operation: paginate, layers: [rest] }` retires the REST route of an operation that stays live over GraphQL.
- A plain `deleteById` retires the operation in every layer, `@app` handler and service included. Where another handler or a `@bridges` adapter still imports that service, qualify the entry with the layers that keep `app`.

### Load-time errors

Loading fails, naming the module, the entry and the supported layers, for: a layer the operation does not have (`{ operation: updateAndIncrement, layers: [api] }`, `{ operation: count, layers: [ui] }`); a layer name outside `api`, `rest`, `graphql`, `app`, `ui`; an unknown operation or one with no generated layer in a qualified entry; a malformed entry (missing `operation` or `layers`, an extra key, empty or non-list `layers`).

### A read-only detail: every write excluded from `ui`, `findById` kept

When `create`, `createBatch`, `update` and `updateById` are ALL excluded from the `ui` layer (a plain string does it) and `findById` is not, a view-mode module (not `front.detailMode: dialog`) gets a read-only detail instead of the editable one. The rule is declared, never inferred: it reads only `excludedOperations` (`isReadOnlyDetail`, `property-filters.ts`). Excluding three of the four, or `findById`, keeps the usual output.

What it emits:

- Route `<mod>/:id` to the detail with `<mod>DetailResolver`; no `new` and no `edit` route, no `<mod>NewResolver`.
- A list whose row actions menu (three dots) holds a View item that opens the detail; there is no Edit action and no row click. Delete stays in the menu while `deleteById` is not excluded.
- A detail component with a Back button and one label/value row per scalar column of the aggregate (timestamps included; the primary key, the auto-increment key, relations, embedded i18n fields and masked read fields are left out): enum labels, `date`/`dateTime` through `DatePipe`, `json`/`jsonb`/`array` through `JsonPipe`. No form, no Save, no mutation.
- No `<mod>-form.component.ts`. `<mod>-list-actions-cell.component.ts` is always emitted (View, plus Delete while `deleteById` is not excluded).

Anything richer than the generic rows (a before/after table, say) is a hand edit of the detail, reconciled through `.origin` like any generated file.

### The declaration is yours

The generator does not check that the layers you exclude fit together. `[app]` alone leaves an emitted resolver importing a missing handler, and `[api]` without `ui` leaves the frontend calling a missing mutation; both show up at the consumer's type check or build.

The `createBatch` REST controller imports a DTO that belongs to another operation, the `create` DTO (`rest` of `create`), so excluding `rest` of `create` without `createBatch` breaks compilation. Exclude `rest` of `create` together with `createBatch`, or keep both. This also holds for `{ operation: create, layers: [api, ...] }`, because `api` includes `rest`.

The guards that need an operation gone entirely still require its FULL exclusion, meaning every layer it has: `getRaw` on masked or tenant modules, `upsert` on tenant or `createOnly` modules, and the frontend operation-name collision check.

## `additionalApis[].excludedLayers`: a REST-only endpoint

An `additionalApis` entry is emitted in every layer unless it lists the layers to leave out. The key uses the SAME vocabulary and `api` shorthand as the layer-qualified `excludedOperations` entry (official grammar: `aurora-2.0`, one shared `layersDefinition`).

```yaml
additionalApis:
  - path: iam/user/forgot-password
    resolverType: mutation
    httpMethod: post
    excludedLayers: [graphql, ui]   # REST only
```

| Layer | Removes, for the additional API |
| ----- | ------------------------------- |
| `rest` | The REST controller, its `@api` barrel entry and module registration. |
| `graphql` | The resolver, its `@api` barrel entry and registration, and its query or mutation field in the module SDL. |
| `api` | Shorthand for `rest` plus `graphql`; together with either it resolves to the union. |
| `app` | The `@app` handler and its `@app` barrel entries. |
| `ui` | The GraphQL document of the entry in the frontend `<module>.graphql.ts`, and the entry in the operation-name collision guard. |

An absent key means every layer, with byte-identical output. A non-list, an empty list or a layer name outside `api`, `rest`, `graphql`, `app`, `ui` aborts the load, naming the module and the entry `path`.

### No inference

A layer is excluded only when listed. `[graphql]` does not imply `ui`: the frontend document then points at an SDL field the backend no longer declares, and `graphql:types` fails at the consumer's build. `[app]` alone leaves the controller and resolver importing a missing handler. The generator warns about neither; the type check and the build do. `excludedFiles` keeps applying on top: a listed file of a kept layer is still not written. For a REST-only endpoint use `excludedLayers`, not resolver paths in `excludedFiles`.

## Widget key: `hint`

`widget.hint` is an optional `{ text, example? }` object on any property the detail form renders. It
adds an info icon beside the field label with a tooltip holding the help text and, when declared,
an example line. It works without a `widget.type`. `text` and `example` are non-empty strings and
no other key is accepted. What it renders, the derived translation keys and the seed-only contract
are in [front-presentation.md](front-presentation.md#field-help--widgethint).
