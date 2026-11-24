# FieldSchema and Decorators

> **Prerequisite**: the `*.field-schema.ts` file you need to read or reason about already exists on
> disk — the CLI generated it from the module's YAML. If the file does not exist or you need a field
> that is not in it, return to Step 0 of `SKILL.md` and use the YAML + `catalyst generate` path.
> Hand-editing a field-schema bypasses the generator and breaks on the next regeneration.

## When it applies

You are wiring `@Sanitize`, `@Format`, or `@ApplySchema` on a handler's `main()`; or you are reading
a `*.field-schema.ts` file and need to understand what a given field type means at runtime; or you
are computing a persistence delta between an incoming payload and the persisted record via
`Obj.diffAtomic` (never `Obj.diff` — see `HR-PERSISTENCE-001` below).

For querying (the Aurora Query DSL: `QueryStatement`, `where`/`relations`/`order`/`aggregation`
operators), use [`query-statement.md`](query-statement.md) instead.

## The `FieldSchema` interface

Exported from `@aurorajs.dev/core-back`:

```typescript
export interface FieldSchema {
  name: string;
  type: string;
  nullable?: boolean;
  maxLength?: number;
  enumOptions?: string[];
  decimals?: [number, number];
  rules?: Record<string, unknown>;
}
```

Each `*.field-schema.ts` file exports a `FieldSchema[]` derived from the module's YAML
`aggregateProperties`. The shape is CURATED, not 1:1: `rowId` (sequential bigint) is omitted; YAML
`relationship` metadata collapses to a bare `type: 'id'` entry without relation info (for
relationship semantics see the root-scope `catalyst-schema` skill).

Minimal example from `backend/src/@app/iam/tag/domain/iam-tag.field-schema.ts`:

```typescript
import { FieldSchema } from '@aurorajs.dev/core-back';

export const IamTagFieldSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false, maxLength: 36 },
  { name: 'name', type: 'varchar', nullable: false, maxLength: 64, rules: { minLength: 1 } },
  { name: 'createdAt', type: 'dateTime', nullable: true },
  { name: 'updatedAt', type: 'dateTime', nullable: true },
  { name: 'deletedAt', type: 'dateTime', nullable: true },
];
```

Mixed-types example from `backend/src/@app/iam/account/domain/iam-account.field-schema.ts`:

```typescript
export const IamAccountFieldSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false, maxLength: 36 },
  {
    name: 'type',
    type: 'enum',
    nullable: false,
    enumOptions: ['USER', 'SERVICE'],
  },
  { name: 'email', type: 'varchar', nullable: true, maxLength: 128 },
  { name: 'username', type: 'varchar', nullable: false, maxLength: 128, rules: { minLength: 1 } },
  { name: 'isActive', type: 'boolean', nullable: false },
  { name: 'tags', type: 'array', nullable: true },
  { name: 'dPermissions', type: 'jsonb', nullable: false },
  { name: 'meta', type: 'jsonb', nullable: true },
  { name: 'createdAt', type: 'dateTime', nullable: true },
  // … plus surname, deletedAt, etc.
];
```

Password example from `backend/src/@app/iam/user/domain/iam-user.field-schema.ts`:

```typescript
export const IamUserFieldSchema: FieldSchema[] = [
  // … id, accountId, name, surname, avatar, mobile, langId, …
  { name: 'password', type: 'password', nullable: false, maxLength: 255 },
  { name: 'isTwoFactorAuthenticationEnabled', type: 'boolean', nullable: false },
  // …
];
```

## Type handlers catalog

Behind each `type` string there is a **type handler** at
`@aurorajs.dev/core-back/dist/modules/type-handlers/handlers/`. Each handler implements:

```typescript
interface TypeHandler {
  validate?(value: unknown, options?: TypeHandlerOptions): void;
  sanitize?(value: unknown, options?: TypeHandlerOptions): unknown;
  format?(value: unknown, options?: TypeHandlerOptions): unknown;
}
```

- **`validate`** throws if the value violates the schema (type mismatch, maxLength overflow, enum
  membership failure, `rules.minLength` violation). Runs before persist.
- **`sanitize`** transforms the value going in (e.g., trim strings, bcrypt-hash passwords).
- **`format`** transforms the value coming out (e.g., mask sensitive data).

A sample of the handlers in catalyst today (see `TYPE-HANDLERS.md` in `packages/core-back` for the
full, authoritative table):

| Type        | Behavior highlights                                                                                                                                  |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`        | UUID v4; `maxLength: 36`.                                                                                                                            |
| `varchar`   | String; validates `maxLength` and `rules.minLength`.                                                                                                 |
| `text`      | Unbounded string; validates `rules.minLength`.                                                                                                       |
| `char`      | Fixed-length string; validates exact length from `maxLength`.                                                                                        |
| `password`  | See spotlight below.                                                                                                                                 |
| `encrypted` | See spotlight below.                                                                                                                                 |
| `enum`      | Validates membership in `enumOptions`. Never null unless `nullable: true`.                                                                           |
| `boolean`   | Validates it is `true` / `false`.                                                                                                                    |
| `timestamp` | Numeric Unix epoch in a `bigint` column; rejects anything but a safe integer. No `sanitize`, no `format`.                                            |
| `date`      | Calendar date without time; `validate` rejects anything but a real `YYYY-MM-DD`. No `format`.                                                        |
| `array`     | JS array; a `null`/`undefined` element is always rejected (index named in the error); `rules.minLength` adds a floor. Element TYPE is not validated. |
| `jsonb`     | Arbitrary JSON, stored as `jsonb` in Postgres. No schema validation inside.                                                                          |
| `json`      | Arbitrary JSON stored as `json`. Same semantics as `jsonb` from the handler.                                                                         |
| `bigint`    | Integer; every string is rejected. No range check beyond the integer test.                                                                           |
| `smallint`  | Integer; every string is rejected. No range check: a 16-bit overflow fails at the column.                                                            |
| `int`       | Integer; every string is rejected. No range check: a 32-bit overflow fails at the column.                                                            |
| `decimal`   | Fixed-precision decimal; `decimals: [total, scale]` (e.g., `[10, 2]` = 99999999.99).                                                                 |

When a type requires additional constraints, `rules` carries them. Observed rules today:

- `minLength` — minimum string length (applied by `varchar`, `text`, `password`).

The rules bag is extensible — upstream handlers may consult additional keys as catalyst grows.

### Password spotlight (anchored in `iam/user`)

The password handler is the canonical example of a type that couples validation, encryption, and
output masking. Its real source, from
`@aurorajs.dev/core-back/dist/modules/type-handlers/handlers/password.type-handler.js`:

```typescript
export const PasswordTypeHandler = {
  validate(value, options) {
    if (options?.nullable && (value === null || value === undefined)) return;
    if (typeof value !== 'string') {
      throw new Error(`${options?.fieldName ?? 'Field'}: expected string, got ${typeof value}`);
    }
    const minLength = options?.rules?.minLength ?? 8;
    if (value.length < minLength) {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: password must be at least ${minLength} characters`,
      );
    }
  },
  sanitize(value) {
    if (typeof value !== 'string' || value.length === 0) return value;
    return bcrypt.hashSync(value, SALT_ROUNDS); // SALT_ROUNDS = 10
  },
  format() {
    // never return password values
    return undefined;
  },
};
```

Consequences for any handler that touches an `iam/user` record:

- **On write** (create/update with `@ApplySchema({ schema: IamUserFieldSchema, operation })`): the
  plaintext password from the payload is replaced by its bcrypt hash before the service runs. You
  never store plaintext.
- **On read** (`@Format(IamUserFieldSchema)`): the `password` key in the returned object becomes
  `undefined`. JSON serialization drops it, so the client never sees the hash.

This is what makes FieldSchema the **validation + modification layer that replaces Value Objects**:
domain-specific behavior (bcrypt, masking) is declarative via `type: 'password'`, not imperative via
a `Password` VO you construct in the handler.

Note — this protection extends to relations loaded via the DSL's `relations` block since
`@aurorajs.dev/core-back@1.1.0`: the pipeline recurses through `relation` entries in the generated
schema and applies `PasswordTypeHandler.format()` to every nested password field. See the "Relation
formatting" section in [`query-statement.md`](query-statement.md) for the contract and requirements.

### Encrypted spotlight (reversible, unlike `password` and `secret`)

`encrypted` masks like `password` and `secret` (`format()` always returns `undefined`), but it is
the only one of the three with a server-side recovery path:

- **On write**: `validate` applies `maxLength` / `rules.minLength` to the PLAINTEXT, same as
  `secret`. `sanitize` replaces the value with `Crypt.encryptWithAuroraPublicKey(value)`
  (`packages/core-back/src/domain/shared/crypt.ts`), a hybrid RSA-OAEP-SHA256 + AES-256-GCM scheme.
  The stored shape is `wrappedKey:iv:authTag:cipherText`, always in a `text` column.
- **On read** (`@Format`): the key becomes `undefined`, exactly like `password`. There is no
  decrypting read path anywhere in this pipeline.
- **Server-side recovery**: a handler that needs the plaintext reads the column through the
  repository directly — bypassing `@Format` — and calls
  `Crypt.decryptWithAuroraPrivateKey(ciphertext)`. That call returns `null` only for a non-string
  input; it THROWS on a tampered or foreign-key ciphertext (GCM auth-tag verification), so a
  consumer must let that error surface rather than swallow it into a silent `null`.
- **Key-rotation limit**: encryption reuses the OAuth RSA pair (`OAUTH_PUBLIC_KEY_PATH` /
  `OAUTH_PRIVATE_KEY_PATH`). Rotating it, or deploying a different pair, makes every previously
  stored `encrypted` value permanently unrecoverable.

Use `encrypted` for a credential the backend presents TO a third party (needs the plaintext back
later); use `password` for a credential presented TO us (compared, never recovered); use `secret`
for a value looked up by exact stored value, such as an OAuth token.

## The three decorators

All three live in `@aurorajs.dev/core-back` and apply a `FieldSchema[]` to a method's payload and/or
return value. Always prefer the decorator over calling `sanitizeRecord()` or `formatRecord()`
directly — the decorator resolves the options from the handler's meta argument and picks the
direction for you.

### `@ApplySchema` — sanitize + format (write handlers that return the entity)

```typescript
import { ApplySchema } from '@aurorajs.dev/core-back';

@EmitEvent('iam.tag.created')
@ApplySchema({ schema: IamTagFieldSchema, operation: 'create' })
async main(payload: IamCreateTagInput, handlerMeta?: HandlerMeta): Promise<IamTag> {
  await this.createService.main(payload, handlerMeta);
  return await this.findByIdService.main(payload.id, {}, handlerMeta);
}
```

- Runs `sanitize` on `payload` BEFORE `main()` executes.
- Runs `format` on the return value AFTER `main()` resolves.
- `@ApplySchema` accepts ONLY the options-object form; the bare `@ApplySchema(schema)` array form no
  longer compiles. `operation: 'create' | 'update'` is REQUIRED — it gates whether a `createOnly`
  key present in the payload gets rejected. Declare `'update'` whenever the write can reach a row
  that already exists (update-by-id, bulk update, upsert, and any hand-written handler that updates
  or upserts an existing row); declare `'create'` only when the write can only ever insert a new
  row. `payloadIndex` defaults to `0` (payload is the first argument); for a different position,
  add it to the same object:

  ```typescript
  @ApplySchema({ schema: IamTagFieldSchema, operation: 'update', payloadIndex: 1 })
  async main(otherArg, payload, handlerMeta?) { … }
  ```

### `@Format` — output only (read handlers)

```typescript
import { Format } from '@aurorajs.dev/core-back';

@Format(IamTagFieldSchema)
async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<IamTag> {
  const tag = await this.findByIdService.main(id, constraint, handlerMeta);
  if (!tag) throw new NotFoundException(`IamTag with id: ${id}, not found`);
  return tag;
}
```

- Detects the return shape automatically: single object → formats the object; array → formats each
  element; `Pagination` → formats each element in `.rows`.
- Does not touch the payload. Reads are idempotent; the arguments go to the service unchanged.

### `@Sanitize` — input only (write handlers that do not return the entity)

```typescript
import { Sanitize } from '@aurorajs.dev/core-back';

@Sanitize({ schema: IamUserFieldSchema, operation: 'create' })
async main(payload: IamBulkIngestUsersInput, handlerMeta?: HandlerMeta): Promise<void> {
  await this.bulkIngestService.main(payload, handlerMeta);
}
```

- Same sanitize step as `@ApplySchema`, but no format. Use when the handler returns `void`,
  `boolean`, or a summary type that is NOT the entity.
- Same options-object shape as `@ApplySchema`: `operation: 'create' | 'update'` is REQUIRED,
  `payloadIndex` stays optional with a default of `0`.
- **No current real usage in the backend.** Documented for completeness and for the SRP case:
  write-only flows where imposing a format pass on an unrelated return type would be noise.

### Decision tree

```
Does the handler RECEIVE a payload?
  │
  ├── No  → @Format(schema)  if it returns entity data, or nothing at all
  │
  └── Yes
        │
        └── Does the handler RETURN the entity (or entities)?
              │
              ├── Yes → @ApplySchema({ schema, operation })
              │
              └── No  → @Sanitize({ schema, operation })
```

`@ApplySchema` and `@Sanitize` accept ONLY the options-object form — the bare array form
`@ApplySchema(schema)` / `@Sanitize(schema)` no longer compiles, and `operation` is REQUIRED on
both: it gates whether a `createOnly` key present in the payload gets rejected, so declare
`'update'` whenever the write can reach a row that already exists (update-by-id, bulk update,
upsert, and any hand-written handler that updates or upserts an existing row), and `'create'` only
when the write can only ever insert a new row. Additional dimension: if the payload is NOT the
first argument, add `payloadIndex: N` to the same object (`{ schema, operation, payloadIndex: N }`);
`@Format` has neither option — it operates on the return value and knows no write operations.

## `Obj.diffAtomic` / `Obj.diff` — two functions, two different jobs

Both live in `@aurorajs.dev/core-back`:

```typescript
class Obj {
  static diff<T = any>(newObj: T, origObj: T): T;
  static diffAtomic<T = any>(payload: T, original: T): Partial<T>;
}
```

- **`Obj.diff`** — structural/positional diff. Recurses into nested objects and, for arrays, emits
  only the changed indices (a sparse array). Correct for change DETECTION (does A differ from B?)
  or a structural/positional report — never as a persistence payload, because a partial array or a
  partial jsonb map silently replaces the WHOLE column with the fragment when it is persisted.
- **`Obj.diffAtomic`** — the persistence-delta function. Compares each top-level key with deep
  equality and, when it differs, emits that key's COMPLETE value verbatim, with no recursion. This
  is what a single-column property needs: an array or a jsonb map is atomic (one aggregate property
  = one column), so it must be written whole or not at all.

**`HR-PERSISTENCE-001`** (`blueprint/harness-rules/persistence-integrity.md`) makes this a blocking
rule: an update payload — the object passed to an `update`/`updateById`/`upsert` service — is always
computed with `Obj.diffAtomic`, never with `Obj.diff`. Using `Obj.diff` here has already caused
silent data loss in production twice (an embedded i18n jsonb map and a GIN array both had unchanged
entries dropped) — the failure is invisible in code review, since both functions look identical at
the call site.

This is the shape the current `*-update-*-by-id.handler.ts.eta` template emits — every generated
handler adopts it on its next regeneration. Real usage today (already regenerated) in
`backend/src/@app/tools/custom-field-group/application/update/tools-update-custom-field-group-by-id.handler.ts`
(the concrete example below is the minimal `iam/tag` shape, before its own regeneration):

```typescript
const tag = await this.findByIdService.main(payload.id, constraint, handlerMeta);
if (!tag) throw new NotFoundException(`IamTag with id: ${payload.id}, not found`);

const dataToUpdate = Obj.diffAtomic(payload, tag);

await this.updateByIdService.main(
  { ...dataToUpdate, id: payload.id }, // id re-added explicitly
  constraint,
  handlerMeta,
);
```

The `id` is re-added after the diff because `Obj.diffAtomic` (like `Obj.diff`) omits keys whose
values match between sides. The update service needs the `id` as the target key, so it is appended
explicitly.

See
[`catalyst-handler-composer/references/update-handler.md`](../../catalyst-handler-composer/references/update-handler.md)
for the full update-handler flow.

## Archetype-specific anti-patterns

- **Hand-editing `*.field-schema.ts`.** The file is CLI-generated. Edit the YAML + run
  `catalyst generate back module --name=<bc>/<module> --force`. The lockfile + integrity-hash
  mechanism will flag a hand-edit on the next regeneration and emit a `.origin` conflict.
- **Duplicating validation inside `main()`.** `@ApplySchema` already enforces `maxLength`,
  `nullable`, `enumOptions`, and declared `rules`. Adding `if (payload.name.length > 128) throw …`
  inside `main()` is dead code; remove it and let the decorator run. Keep only business validation
  that the schema cannot express.
- **Constructing Value Objects in the handler to validate.** Catalyst has no VO layer; the
  validation + modification concern is fully delegated to `FieldSchema` + type handlers via
  `@ApplySchema`.
- **Calling `formatRecord` or `sanitizeRecord` directly.** Always use `@ApplySchema`, `@Format`, or
  `@Sanitize`. The decorators resolve the options from `handlerMeta` and pick the direction for
  you; a direct call duplicates that wiring and drifts away from it.
- **Conflating `@Sanitize` alone with `@ApplySchema`.** They differ: `@Sanitize` runs only on input
  and does NOT format the return. If the handler returns the entity, use `@ApplySchema`; otherwise
  `@Sanitize` is fine on its own.
