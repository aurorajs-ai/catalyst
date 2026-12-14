# Type Handlers

A type-based data processing system that automatically validates, sanitizes, and formats the values
of each entity field based on a field schema (FieldSchema).

## Problem it solves

In an application with many entities, each field has type-specific rules: a `varchar` must be
trimmed, a `password` must be hashed, a `timestamp` must be an integer epoch (the only shape its
`bigint` column stores intact), an `id` must be a valid UUID (v1–v5), etc.

Without Type Handlers, this logic is manually repeated in every handler of every CRUD operation.
With Type Handlers, you define the module schema **once** and the decorators apply the
transformations automatically.

## Architecture

```
                        FieldSchema (per module)
                              |
                              v
┌─────────────────────────────────────────────────────────┐
│                     DECORATORS                          │
│                                                         │
│  @Sanitize ──────> sanitizeRecord()  (INPUT: before)    │
│  @Format   ──────> formatRecord()    (OUTPUT: after)    │
│  @ApplySchema ──> combines both (Sanitize + Format)     │
└─────────────────────────────────────────────────────────┘
                              |
                              v
┌─────────────────────────────────────────────────────────┐
│              typeHandlers[field.type]                    │
│                                                         │
│  Aurora type → TypeHandler map                          │
│  { id, varchar, text, timestamp, password, ... }        │
│                                                         │
│  Each handler implements:                               │
│    validate?()  → throws if the value is invalid        │
│    sanitize?()  → transforms the value before saving    │
│    format?()    → transforms the value before returning │
└─────────────────────────────────────────────────────────┘
```

## Complete flow

### 1. INPUT direction (write: create, update)

```
Client request
       │
       ▼
  @Sanitize / @ApplySchema
       │
       ▼
  For each field in the FieldSchema:
       │
       ├── 1. Look up handler in typeHandlers[field.type]
       │
       ├── 2. handler.validate(value, options)
       │       → If it fails, accumulate the error
       │
       └── 3. handler.sanitize(value, options)
               → Replace the value in the payload
       │
       ▼
  If there are errors → throw BadRequestException with all messages
  If no errors → continue with the sanitized payload
       │
       ▼
  Original handler method executes (business logic)
```

**Concrete example** - Updating a Tag with `name = "  Hello  "`:

1. `VarcharTypeHandler.validate("  Hello  ")` → passes (is string, length ok)
2. `VarcharTypeHandler.sanitize("  Hello  ")` → returns `"Hello"` (trim)
3. The method receives the payload with `name: "Hello"`

### 2. OUTPUT direction (read: get, find, paginate)

```
  Original handler method executes
       │
       ▼
  @Format / @ApplySchema
       │
       ▼
  Detects the result shape:
       ├── Single object   → formatRecord(obj)
       ├── Array           → formatRecord() for each element
       └── Pagination      → formatRecord() for each .rows[]
       │
       ▼
  For each field in the FieldSchema:
       │
       ├── 1. Look up handler in typeHandlers[field.type]
       │
       └── 2. handler.format(value, options)
               → Replace the value in the result
       │
       ▼
  Returns the formatted result to the client
```

**Concrete example** - Getting a User whose `password` column holds `"$2b$10$..."`:

1. `PasswordTypeHandler.format("$2b$10$...")`
2. Returns `undefined`, which `formatRecordInPlace` ASSIGNS to the key — it never deletes it.
   The key then vanishes from a REST body (`JSON.stringify` drops an undefined value) and is
   completed as `null` on the GraphQL surface.

No date handler declares `format()`: the server applies no timezone to a date field. A `dateTime`
reaches the client exactly as Postgres returned it, and a `timestamp` as the epoch number it is.

### 3. BIDIRECTIONAL (create, update)

When an operation both receives and returns data, use `@ApplySchema`:

```
  @ApplySchema = @Sanitize + @Format

  Request → Sanitize(payload) → method() → Format(result) → Response
```

## Main components

### FieldSchema

Defines the fields of an entity and their rules. One is created **per module** in the domain
directory:

```typescript
// backend/src/@app/iam/tag/domain/iam-tag.field-schema.ts
export const IamTagFieldSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'name', type: 'varchar', maxLength: 64, nullable: false, rules: { minLength: 1 } },
  { name: 'createdAt', type: 'dateTime', nullable: true },
  { name: 'updatedAt', type: 'dateTime', nullable: true },
  { name: 'deletedAt', type: 'dateTime', nullable: true },
];
```

Each field can have:

| Property      | Type                | Description                                                                                         |
| ------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| `name`        | `string`            | Field name in the payload                                                                           |
| `type`        | `string`            | Aurora type (key in the `typeHandlers` map)                                                         |
| `nullable`    | `boolean`           | Whether it accepts null/undefined                                                                   |
| `maxLength`   | `number`            | Maximum length (varchar, char, text)                                                                |
| `enumOptions` | `string[]`          | Valid values for enum type                                                                          |
| `decimals`    | `[number, number]`  | [precision, scale] for decimal type                                                                 |
| `rules`       | `Record<string, ?>` | Additional rules (minLength, etc.)                                                                  |
| `readOnly`    | `boolean`           | Client cannot write it, ever — see "The `readOnly` and `createOnly` flags" below                    |
| `createOnly`  | `boolean`           | Client writes it once, at creation, never after — see "The `readOnly` and `createOnly` flags" below |
| `description` | `string`            | Meaning of the field from the YAML; emitted only for `hasMcp: true` modules; read by the MCP server |

### TypeHandler

Interface that each type handler implements:

```typescript
interface TypeHandler {
  validate?(value: unknown, options?: TypeHandlerOptions): void; // throws if invalid
  sanitize?(value: unknown, options?: TypeHandlerOptions): unknown; // transforms on input
  format?(value: unknown, options?: TypeHandlerOptions): unknown; // transforms on output
}
```

All three methods are optional. If a handler doesn't need to sanitize (e.g., `BooleanTypeHandler`),
it simply doesn't implement `sanitize`.

### Decorators

| Decorator      | When it runs      | Typical use             |
| -------------- | ----------------- | ----------------------- |
| `@Sanitize`    | BEFORE the method | Write-only operations   |
| `@Format`      | AFTER the method  | Read-only operations    |
| `@ApplySchema` | BEFORE and AFTER  | Read + write operations |

### HandlerMeta

Object passed as the **last argument** of handler methods:

```typescript
interface HandlerMeta {
  timezone?: string;           // e.g., "America/Mexico_City"
  repositoryOptions?: { ... }; // repository options
  meta?: Record<string, ?>;    // extra data
}
```

The decorators read `timezone` from the last argument and pass it to the handlers in their
options. No handler reads it today: the server applies no timezone to any field.

## Available handlers

| Type                                               | validate                                     | sanitize                   | format              |
| -------------------------------------------------- | -------------------------------------------- | -------------------------- | ------------------- |
| `id`                                               | UUID v1–v5                                   | lowercase + trim           | -                   |
| `varchar`                                          | string + maxLength                           | trim                       | -                   |
| `text`                                             | string                                       | trim                       | -                   |
| `char`                                             | string + maxLength                           | trim                       | -                   |
| `password`                                         | string + minLength                           | bcrypt hash                | returns `undefined` |
| `secret`                                           | string + maxLength                           | - (verbatim, no transform) | returns `undefined` |
| `encrypted`                                        | string + maxLength, on the PLAINTEXT         | RSA/AES-GCM hybrid encrypt | returns `undefined` |
| `int`                                              | integer                                      | -                          | -                   |
| `smallint`                                         | integer                                      | -                          | -                   |
| `bigint`                                           | integer                                      | -                          | -                   |
| `decimal`                                          | precision + scale                            | -                          | numeric string → number |
| `float`                                            | number                                       | -                          | -                   |
| `boolean`                                          | boolean                                      | -                          | -                   |
| `date`                                             | real calendar day (`YYYY-MM-DD`)             | -                          | -                   |
| `dateTime`                                         | parseable + zone designator if it has a time | normalize to UTC ISO       | -                   |
| `timestamp`                                        | safe integer epoch                           | -                          | -                   |
| `enum`                                             | value in options                             | -                          | -                   |
| `json`                                             | -                                            | -                          | -                   |
| `jsonb`                                            | -                                            | -                          | -                   |
| `array`                                            | is array + no null/undefined element         | -                          | -                   |
| `blob` / `blob.tiny` / `blob.medium` / `blob.long` | string or Buffer (deliberate pass-through)   | -                          | -                   |
| `relation`                                         | — (control-flow)                             | — (control-flow)           | — (control-flow)    |

> `decimal` is the one numeric handler that defines `format`: a stored `numeric` column reaches the
> application as the Postgres text literal it round-trips as (`"21.00"`), and `format` converts it to
> the `number` that `validate` requires on write — one shape, `number`, on both directions, so a
> record read and sent back unchanged passes write validation unmodified. Drizzle casts a `numeric`
> column to text inside relational JSON aggregation too, so a row loaded through a relation reaches
> `format` as text just like a directly-queried row; an already-finite `number` (e.g. a record a
> handler builds itself, not read from the database) passes through unchanged; `null`/`undefined`
> stay as they are. Any other value — a non-numeric string, `"NaN"`, `"Infinity"`,
> an object — fails loudly with an error naming the field and the received value; there is no silent
> default. The contract is bounded to 15 significant digits, the largest count an IEEE 754 double
> round-trips exactly (text → number → text); the CLI rejects a `decimals: [precision, scale]` whose
> `precision` exceeds that bound at schema-load time, before any file is generated (see
> `packages/cli/src/generator/domain/schema-loader.ts`).

> `dateTime` rejects a string that carries a time component with no zone designator
> (`2026-09-17 18:33:17`) with a `400`. `new Date()` reads such a string in the SERVER's timezone,
> so accepting it would persist an instant the caller never wrote. The handler never guesses a zone:
> the caller sends `Z`, an explicit offset (`+02:00`, `-0530`, `+00` — the shape a Postgres
> timestamp column round-trips), or a date-only value. `sanitize()` shares the same predicate and
> returns a rejected value untouched, because `sanitizeRecord` still calls it after `validate()`
> flagged the field.

> `relation` is not looked up in the `typeHandlers` registry — it is a control-flow trigger that
> causes the pipeline to recurse over a nested schema. See "Nested schemas via relation entries"
> below.

> `blob`, `blob.tiny`, `blob.medium`, and `blob.long` all share ONE handler instance
> (`BlobTypeHandler`) — the size variants only affect the Postgres column width the generator emits
> (a codegen/DDL concern), not this pipeline's runtime contract, which is identical for all four:
> validate a minimal shape (string or Buffer), never sanitize or format — the payload persists and
> reads back byte-for-byte untouched.

> `encrypted` sits between `secret` (masked, stored in clear) and `password` (masked, one-way
> bcrypt hash): masked like both, but stored as CIPHERTEXT and recoverable. `validate` copies
> `secret`'s rules and applies them to the PLAINTEXT — `maxLength`/`rules.minLength` run BEFORE
> `sanitize`, so a 200-character limit means 200 plaintext characters, not 200 ciphertext bytes.
> `sanitize` replaces the value with `Crypt.encryptWithAuroraPublicKey(value)`
> (`domain/shared/crypt.ts`), a hybrid AES-256-GCM + RSA-OAEP-SHA256 scheme keyed by the SAME RSA
> pair (`OAUTH_PUBLIC_KEY_PATH` / `OAUTH_PRIVATE_KEY_PATH`) that signs OAuth JWTs — there is no
> dedicated key pair. Encryption is non-deterministic: the same plaintext encrypted twice yields two
> different stored values. `format()` returns `undefined` unconditionally, identical to `secret` and
> `password` — there is no decrypting read path anywhere in this pipeline. Server-side code that
> needs the plaintext reads the column through the repository (bypassing `@Format`) and calls
> `Crypt.decryptWithAuroraPrivateKey(ciphertext)` directly; that call THROWS on a value that is not
> valid ciphertext for the configured key pair (a tampered value, or one encrypted under a
> DIFFERENT key). **Key-rotation limit**: rotating `OAUTH_PRIVATE_KEY_PATH`/`OAUTH_PUBLIC_KEY_PATH`,
> or deploying a different pair, makes every previously stored `encrypted` value permanently
> unrecoverable — there is no re-encryption or migration path today. The Drizzle column is always
> `text`, regardless of any declared `maxLength`, because the ciphertext is several times longer
> than the plaintext (see `catalyst-schema`'s types reference for the exact figures) — this is a
> CLI/codegen concern, not something this handler enforces at runtime.

> `manyToMany` and `relationship` (both valid `type` values in aurora-2.0.json's YAML enum) never
> appear as a `FieldSchema` entry's literal `type` — `aurora-catalyst-cli` always resolves them at
> generation time into a `{ type: 'relation', cardinality, target }` entry instead (see
> `property-mappers.ts::makeScalarEntry` under `packages/cli/src/`). They are therefore
> intentionally ABSENT from `typeHandlers`, not a gap: `isFieldSchemaRelation` intercepts
> `type: 'relation'` before the registry is ever consulted, for both of their originating YAML type
> names.

### Unregistered `type` is a fail-fast SERVER error, not a silent skip

If a `FieldSchema` entry declares a `type` that has no entry in `typeHandlers` (a typo, a half-wired
type, or a type retired from the generator's vocabulary — `encrypted` was one such example between
its retirement and being re-registered as a reversible, recoverable type), the pipeline
**fails loud** instead of silently doing nothing with the value. This is a **server configuration
error** — the schema itself is wrong, not the caller's request — so both directions throw the SAME
`InternalServerErrorException` (500), never a `BadRequestException` (400, which would wrongly imply
the client can fix it by resending different data):

- **`sanitizeRecord`** and **`formatRecordInPlace`** both throw `InternalServerErrorException` with
  an identical message shape (built by the shared `buildUnregisteredTypeErrorMessage` helper):
  `"<fieldPath>: no type handler registered for type \"<type>\". Registered types: <list>."`.
  `sanitizeRecord` no longer accumulates this into `errorSink` — that channel stays reserved for
  per-record client validation failures (`BadRequestException`), a different failure class entirely.
- The guard is **NOT gated by whether the payload/record actually contains the field.** Before this
  change, a field the caller never sent would skip the handler lookup entirely
  (`if (!(field.name in result)) continue;` runs first) — so a type drift on a rarely-populated
  field could go unnoticed indefinitely. `assertSchemaCoverage`
  (`shared/assert-schema-coverage.function.ts`) walks the FULL schema declaration up front —
  including every relation's target schema, recursively — independent of any actual record, and is
  memoized by schema array reference (`WeakSet`) so the full walk runs once per distinct
  `FieldSchema`, not once per request.
- `formatRecordInPlace` threads a `pathPrefix` exactly like `sanitizeRecord` already does, so a
  nested unregistered type is named by its full dot-path (`user.rememberToken`, `roles[1].name`),
  not just its bare local field name. Whether a `handler.format()` call for a REGISTERED type
  receives the array-indexed dot-path as `options.fieldName` is a record-level fact and is covered
  there; the schema-coverage guard's own error path names fields structurally (no array index, since
  it walks the schema declaration, not a runtime array).

This is distinct from the case where the handler **exists** but simply doesn't define a `format`
method (e.g. `varchar`, `int`, …) — that remains a **legitimate skip**, not an error: a write-only
or validate-only handler is a valid shape, not registry drift. Only a **fully absent** handler
triggers the fail-fast.

`relation` entries never reach this guard: both functions (and `assertSchemaCoverage` itself)
special-case `isFieldSchemaRelation(field)` and recurse (or skip) **before** the `typeHandlers[...]`
lookup.

### `array`: an element `null`/`undefined` is rejected, unconditionally

`ArrayTypeHandler.validate` rejects an array containing at least one `null` or `undefined` element,
naming the offending element's index in the message (`dTenants[1]: ...`). Four points worth being
explicit about:

- **`nullable` describes the COLUMN, never the element.** `TypeHandlerOptions.nullable` answers "can
  this property be absent?" — a `{ type: 'array', nullable: true }` entry still accepts
  `null`/`undefined` as the VALUE of the property (the passthrough that runs before anything else),
  and still rejects an array that contains a `null` element. There is no declarative way today to
  ask for the opposite.
- **Presence, not type.** The emitted `FieldSchema` does not carry the element's declared type —
  `arrayOptions.type` from the YAML is consumed at generation time and does not survive into the
  `*.field-schema.ts` entry — so this handler can only check that every element has a value, not
  that the value is (say) a valid UUID. Validating the element's type would require a new field on
  `FieldSchemaScalar` emitted by the generator, which is out of scope here.
- **The error contract mirrors `rules.minLength`.** A
  `StructuredHandlerError { message, translation }` when `rules.translationKey` is a non-empty
  string, a plain `Error` with the same `message` otherwise — no new error channel;
  `sanitizeRecord`'s `errorSink` already knows how to handle both shapes.
- **The READ direction is untouched.** `ArrayTypeHandler` defines no `format`, and this change adds
  none — a row already persisted with a `null` element keeps reading exactly as it does today until
  someone cleans that row separately.

## Usage in handlers

### Read-only (get, find, paginate)

```typescript
@Injectable()
export class IamGetTagsHandler {
  constructor(private readonly getService: IamGetTagsService) {}

  @Format(IamTagFieldSchema)
  async main(query?, constraint?, meta?: HandlerMeta): Promise<IamTag[]> {
    return await this.getService.main(query, constraint, meta);
  }
}
```

### Write + read (create, update)

`@ApplySchema` accepts ONLY the object form, and `operation` is a REQUIRED property on it — a call
that passes a bare schema, or omits `operation`, does not compile:

```typescript
@Injectable()
export class IamUpdateTagByIdHandler {
  constructor(...) {}

  @ApplySchema({ schema: IamTagFieldSchema, operation: 'update' })
  async main(payload, constraint?, meta?: HandlerMeta): Promise<IamTag> {
    // payload is already sanitized here
    // the result is formatted before being returned
  }
}
```

`operation` is what lets the pipeline tell an update from a create. On a schema that declares at
least one `createOnly` property, a `createOnly` key present in the payload is rejected with a 400
when `operation` is `'update'`, and accepted when it is `'create'`. On a schema with no `createOnly`
property at any depth, the declared operation changes nothing observable at runtime — but it is
still required, because the decorator has no way to tell "no `createOnly` exists, so it doesn't
matter" from "`createOnly` exists and the caller forgot to say which write this is".

### Non-standard payload position

If the payload is not the first argument, specify it with `payloadIndex`. `operation` stays
required; `payloadIndex` is the optional one, defaulting to `0`:

```typescript
@ApplySchema({ schema: MyFieldSchema, operation: 'update', payloadIndex: 1 })
async main(otherArg, payload, meta?: HandlerMeta) { }
```

## How to add a new type

1. Create the handler in `handlers/my-type.type-handler.ts` implementing `TypeHandler`
2. Register it in `type-handlers.ts` by adding a line to the map:
   ```typescript
   export const typeHandlers: Record<string, TypeHandler> = {
     // ... existing
     myType: MyTypeTypeHandler,
   };
   ```
3. Export it in `index.ts`

## How to create a FieldSchema for a new module

1. Create the file at `@app/<bounded-context>/<module>/domain/<module>.field-schema.ts`
2. Import `FieldSchema` from `@aurora/services/type-handlers`
3. Define the array with the fields and their types according to the `*.module.yaml`
4. Use the `@Format`, `@Sanitize`, or `@ApplySchema` decorators in the module's handlers

## Nested schemas via relation entries

`FieldSchema` is a discriminated union of two variants:

- `FieldSchemaScalar` — a field processed by a handler in the `typeHandlers` registry (`id`,
  `varchar`, `password`, `timestamp`, etc.). The shape is identical to the legacy `FieldSchema`
  interface.
- `FieldSchemaRelation` — a field that triggers recursion over a nested schema. It is NOT resolved
  against the handler registry; no `validate` / `sanitize` / `format` is called for the entry
  itself.

```typescript
interface FieldSchemaRelation {
  name: string;
  type: 'relation';
  cardinality: 'one' | 'many';
  target: () => FieldSchema[];
}
```

### Canonical form

```typescript
export const IamAccountFieldSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'email', type: 'varchar', maxLength: 128 },
  { name: 'user', type: 'relation', cardinality: 'one', target: () => IamUserFieldSchema },
  { name: 'roles', type: 'relation', cardinality: 'many', target: () => IamRoleFieldSchema },
];
```

### Why `target` is a thunk

Bidirectional relations are common: `IamAccount` references `IamUser`, and `IamUser` references
`IamAccount`. Declaring `target` as a function defers resolution until runtime, so both modules can
declare the relation without an import cycle.

### How recursion works

`sanitizeRecord` and `formatRecord` iterate the schema top-down. For every `relation` entry whose
key exists in the payload (and is not `null` / `undefined`):

- `cardinality: 'one'` → recurse once on the nested object, replacing it in place.
- `cardinality: 'many'` → recurse per element of the array, replacing each in place.

`timezone` propagates unchanged through every level.

### Error paths

Validation errors from nested sanitize carry a dot-path so clients can map errors to nested form
fields:

- Simple nesting: `user.password: password must be at least 8 characters`
- Array element: `roles[2].name: min length is 1, got 0`

All errors across the entire recursive tree accumulate into the same sink and are thrown as a single
`BadRequestException` at the root call.

### Recursion is transparent to the call site

`@Format` keeps its original signature, a bare `FieldSchema[]`. `@Sanitize` and `@ApplySchema` do
NOT keep theirs: both now require the options-object form with a mandatory `operation`, and the
array form no longer compiles. What stays unchanged is the recursion itself — it is transparent to
handler code regardless of which decorator form applies it. A handler that already uses
`@ApplySchema({ schema: IamAccountFieldSchema, operation: 'update' })` starts applying recursion
automatically the moment `IamAccountFieldSchema` gains `relation` entries (typically emitted by
catalyst-cli from the YAML), and the SAME declared `operation` governs the whole recursive tree —
including a nested aggregate whose own schema declares `createOnly` properties the parent's schema
does not.

### Out of scope

- **Pivot columns in many-to-many.** When Sequelize exposes a pivot inline
  (`result.roles[i].IamRoleAccount.assignedAt`), the recursion processes the aggregate target
  (`IamRole`) only. Validating the pivot, if ever needed, lives outside this pipeline.
- **Cycle guards.** The one-shot `JSON.parse(JSON.stringify(record))` at the root of `formatRecord`
  breaks circular references before the loop begins. `sanitizeRecord` receives HTTP-deserialized
  payloads, which cannot contain cycles by construction.

## The `readOnly` and `createOnly` flags: two writability states, one enforcement point

`FieldSchemaScalar` has two optional, mutually exclusive flags (non-editable-field-codegen /
add-create-only-property-semantics):

- **`readOnly?: boolean`** — the client neither instantiates nor modifies the property, in ANY
  operation, create included. Its value comes from a column default, a database trigger/procedure,
  or an internal backend flow (a lifecycle `status`, a trigger-generated `code`).
- **`createOnly?: boolean`** — the client CHOOSES the value at creation and can never change it
  afterwards. Writable on a `create`, rejected on an `update`.

```typescript
export const ProductionPlanningProductionOrderHeaderFieldSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['PENDING', 'PROVISIONED', 'IN_PROGRESS', 'DONE'],
    readOnly: true,
  },
  { name: 'code', type: 'varchar', maxLength: 36, nullable: false, createOnly: true },
];
```

Only `FieldSchemaScalar` entries carry either flag — a `relation` entry never does; relationship
membership is governed by its own write-key sibling entry and `rules`. The two flags are mutually
exclusive on one entry: the CLI schema loader rejects the combination before generating anything
(see `create-only-property-semantics` capability), and the runtime keeps a defensive fallback for a
hand-authored schema that never passed through the loader — apply the stricter `readOnly` rejection
and emit a warning, never silently pick a winner.

### Enforcement is operation-aware and confined to `sanitizeRecord` (the WRITE direction)

`@Sanitize` / `@ApplySchema` accept ONLY the object form, and `operation: 'create' | 'update'` is a
REQUIRED property on it (`{ schema, operation: 'update' }`) — a call that omits it, or that passes a
bare schema instead of the options object, does not compile. `operation` is threaded into
`sanitizeRecord` and propagated UNCHANGED through the relation recursion, so the guarantee holds at
any depth reachable from the decorated handler's declaration, regardless of whether the parent
aggregate declares any `createOnly` property of its own. `@Format` does NOT accept it: the read
direction knows no operations.

The decorators have no default for `operation` — that is the point: a caller can no longer forget to
say which write this is. The ONE place a default still exists is `sanitizeRecord`'s own signature,
when it is called DIRECTLY instead of through a decorator (`operation = 'create'` is its sixth
positional parameter's default). That is not the supported entry point — every call in this codebase
goes through `@Sanitize` or `@ApplySchema` — and nowhere else defaults `operation`.

**The one limitation this scope carries:** the generated upsert handler declares
`operation: 'update'`, unconditionally, because its payload type IS `Update<Module>ByIdInput` — the
same input the update-by-id handler takes, which already omits every `createOnly` property. A
`createOnly` key is therefore rejected on BOTH halves of the upsert (the insert half and the update
half alike), and the only documented way to populate it is the create operation. This is not a new
restriction the generator introduces: the upsert input type omitted `createOnly` properties before
this change too, so nothing that used to be writable through upsert stops being writable now.

When `sanitizeRecord` finds an entry whose `readOnly` value is `true` and whose `name` is
**PRESENT** in the payload, it rejects UNCONDITIONALLY, in every operation. When it finds a
`createOnly: true` entry present in the payload, it rejects ONLY when `operation` is `'update'` — on
`'create'` the key is accepted and written, identically to an entry with neither flag.

Either rejection pushes an error into the same `errorSink` the type handlers already use and
**skips** that entry's `handler.validate` / `handler.sanitize` — both run BEFORE the type handler
lookup, so a rejected field with an otherwise-invalid value surfaces the flag's own error, not a
type error. The accumulated errors surface through the single `BadRequestException` (400) the
pipeline already throws at the root call, in the established `{"message":["<field>: <reason>"], …}`
shape — the dot-path includes the array index for a `cardinality: 'many'` relation
(`positions[1].code`). The message is built by `buildReadonlyFieldRejectedMessage` for the
`readOnly` case and `buildCreateOnlyFieldRejectedMessage` for the `createOnly` case, both declared
beside `buildUnregisteredTypeErrorMessage` in the same module so the wording of the pipeline's own
errors never drifts between call sites — the two reasons are deliberately distinct: one field is not
writable at all, the other is writable only once.

An entry whose `name` is **ABSENT** from the payload is untouched — exactly as if the flag were not
declared. This is what lets a `create` omit a `readOnly` field and let the database default apply;
the frontend form generator relies on this by never emitting a control, model entry, or validator
for a `readOnly` property (never `null` — an explicit `null` counts as PRESENT and is rejected). A
`createOnly` property, in contrast, DOES get a control, model entry and validator in `new` mode —
only `edit` mode disables it and omits it from the emitted payload.

Rejecting — never silently dropping the key — is deliberate for both flags: GraphQL already refuses
the field on the operation where it does not belong (absent from the generated input type, so
sending it is an unknown-field validation error); silently dropping it on REST would leave REST
permissive while GraphQL stays strict.

**Known limitation — a hand-written handler still has to choose its own `operation`.**
`update-and-increment` ships a generated SERVICE but no generated handler, so any handler driving it
is hand-written and outside the generator's decorator wiring — nothing in the codegen path declares
`operation` on it. Before this guarantee existed for the decorator surface, that meant the handler
silently fell back to a `'create'` default and accepted a `createOnly` key it should have rejected.
There is no longer a default to fall back to: `operation` is a required property of the object form,
so a hand-written `@ApplySchema`/`@Sanitize` call on `update-and-increment` (or on any other
hand-written write handler) that omits it does not compile. The caveat survives — you still have to
know to pass `operation: 'update'` on an aggregate with `createOnly` properties — but it is now
caught at compile time instead of failing silently at runtime.

### `readOnly` is the only spelling the runtime honors

`FieldSchemaScalar` declares a single spelling, `readOnly?: boolean`. `sanitizeRecord` reads
`field.readOnly` and nothing else — there is no alternate key, no dual-spelling resolution, and no
deprecation warning to watch for at this layer.

The YAML loader (`packages/cli`) is a separate surface with a separate contract: it still accepts a
`readonly:` key in `*.module.yaml` and normalizes it to `readOnly` before emitting the
`*.field-schema.ts` file, warning once per property. That normalization is a CLI-authoring
convenience, not a runtime compatibility path — a `*.field-schema.ts` that reaches `sanitizeRecord`
carrying only the old `readonly` key (hand-authored or vendored — the CLI's YAML loader normalizes
every `readonly:` key to `readOnly` on emission regardless of its own version, so no CLI-generated
`*.field-schema.ts` carries the bare key) is simply not treated as read-only: the field is
validated, sanitized, and written like any other. `FieldSchemaScalar` has no index signature, so an
annotated `const schema: FieldSchema[] = [...]` literal that still carries the dropped key fails to
compile (`TS2561`) rather than silently losing its write guard; only a schema that reaches the
runtime through an unchecked path (a cast, a `.js` consumer, `JSON.parse`) can carry the stale key
at all, and there it is inert.

### Two exemptions, both verified, neither incidental

- **The READ direction is untouched.** `formatRecordInPlace` (`format-record.functions.ts`) has NO
  `readOnly` / `createOnly` branch at all — its only consumer is `@Format` (and `@ApplySchema`,
  which composes it). An entry carrying either flag is formatted and returned on every read surface
  (detail, list, and the entity a write operation returns) exactly like the same entry without the
  flag. Neither flag masks the value — masking is what `type: 'secret'` and `type: 'password'`
  already do; both flags are orthogonal to it.
- **A write the backend performs through a generated SERVICE is untouched.** `sanitizeRecord` is
  only reachable through the `@Sanitize` decorator (and `@ApplySchema`, which composes it) and its
  own recursion. `@ApplySchema` / `@Sanitize` decorate **handlers**, never services — the backend's
  own lifecycle cascades call the generated service directly (e.g. a `provision` handler calling
  `updateByIdService.main({ id, status: targetStatus }, …)`), which bypasses `sanitizeRecord`
  entirely and keeps writing the field in a single write.

**Do not decorate a generated service with `@ApplySchema` or `@Sanitize` "to make it consistent".**
That would route every internal cascade write through the same rejection a client payload hits,
turning every lifecycle transition into a `400`. The boundary these flags defend is the HANDLER —
where an outside payload enters — not the aggregate. Neither flag introduces payload whitelisting:
an unknown key absent from every schema entry still survives the shallow clone `sanitizeRecord`
returns, exactly as before.

## How catalyst-cli generates these

`catalyst generate` emits `relation` entries automatically from YAML association declarations — you
do not need to hand-author them. See the `catalyst-cli` `emit-relation-field-schema-entries` change
for the emission contract.
