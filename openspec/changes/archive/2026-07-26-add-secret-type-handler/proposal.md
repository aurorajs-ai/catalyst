## Why

The `aurora-catalyst-cli` change `add-secret-property-type` is about to let `*.aurora.yaml` declare
`type: secret` for fields that must be stored two-way (readable server-side for RFC 6238 TOTP HMAC
verification) but must NEVER be returned by a read API. `@aurorajs.dev/core-back` does not yet
recognize `secret` in its `typeHandlers` registry — a `FieldSchema` entry with `type: 'secret'`
would silently fall through the "no handler found" branch of `sanitizeRecord`/`formatRecord` (no
validation, no masking) until this handler exists.

Today the only two string-like handlers are `varchar` (validated, trimmed, always returned) and
`password` (validated with an 8-char floor, bcrypt-hashed one-way, never returned). Neither fits: a
`secret` needs `varchar`'s write-side parity (no minLength floor, no hashing — it must be readable
back verbatim) combined with `password`'s read-side masking (`format() → undefined`).

## What Changes

- Add `SecretTypeHandler` (`src/modules/type-handlers/handlers/secret.type-handler.ts`): `validate`
  is a byte-for-byte mirror of `VarcharTypeHandler.validate` (nullable passthrough, string check,
  `maxLength`, optional `rules.minLength` — no implicit floor); **no `sanitize`** (the value must
  persist verbatim, unlike `password`'s one-way bcrypt hash); `format()` unconditionally returns
  `undefined`, identical to `PasswordTypeHandler.format`.
- Register `secret: SecretTypeHandler` in `src/modules/type-handlers/shared/type-handler.mapper.ts`
  (17 → 18 handlers) and re-export `SecretTypeHandler` from the module barrel
  (`src/modules/type-handlers/index.ts`), mirroring every other individual handler export.
- Document the new type in `src/modules/type-handlers/TYPE-HANDLERS.md`'s "Available handlers"
  table.
- Add colocated unit tests (`secret.type-handler.spec.ts`) plus contrastive scenarios in the
  existing `sanitize-record.function.spec.ts` (verbatim persistence — a `secret` is untouched where
  a `password` in the same payload IS transformed) and `format-record.functions.spec.ts` (masking,
  including through `relation` recursion — e.g. a nested `account.user.rememberToken`).

No breaking changes: this is purely additive — a new registry entry plus a new file. Existing
schemas that never declare `type: 'secret'` are unaffected.

## Capabilities

### Modified Capabilities

- `schema-pipeline`: the `typeHandlers` registry gains a new scalar type, `secret` — masked on read,
  persisted verbatim on write, validated like `varchar`.

## Impact

- **New source**: `src/modules/type-handlers/handlers/secret.type-handler.ts` (+ colocated
  `secret.type-handler.spec.ts`).
- **Registry edit**: `src/modules/type-handlers/shared/type-handler.mapper.ts` gains the
  `secret: SecretTypeHandler` entry.
- **Barrel edit**: `src/modules/type-handlers/index.ts` gains
  `export { SecretTypeHandler } from './handlers/secret.type-handler';`.
- **Docs**: `TYPE-HANDLERS.md` table row.
- **Downstream / release order**: `aurora-catalyst-cli` change `add-secret-property-type` (type
  mapping + frontend read-surface omission) and the `aurora-catalyst` consumer regen both depend on
  this symbol existing. A `@aurorajs.dev/core-back` release exposing `SecretTypeHandler` MUST ship
  BEFORE those changes are released — same open item already tracked for the i18n-embedded-service
  change (`npm publish` pending, not blocking local `link:`-based verification).
