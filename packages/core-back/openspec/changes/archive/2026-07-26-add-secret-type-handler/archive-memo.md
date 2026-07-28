# Archive Memo: add-secret-type-handler

**Archived:** 2026-07-26

## What Changed

Added `SecretTypeHandler`, the 18th entry in the `typeHandlers` registry (`src/modules/type-handlers/shared/type-handler.mapper.ts`), for fields that must persist verbatim (readable server-side, e.g. for RFC 6238 TOTP HMAC verification) but must never be returned on any read.

- `validate` — byte-for-byte mirror of `VarcharTypeHandler.validate` (nullable passthrough, string check, `maxLength`, optional `rules.minLength` with **no implicit floor**, unlike `password`'s `minLength ?? 8`).
- **No `sanitize`** — the absence of the method is the contract: the value persists exactly as written, unlike `password`'s one-way bcrypt hash.
- `format()` — returns `undefined` unconditionally, identical to `PasswordTypeHandler.format`.

Registered in the mapper, re-exported from `src/modules/type-handlers/index.ts`, documented in `TYPE-HANDLERS.md`. Contrastive coverage added to `sanitize-record.function.spec.ts` (a `secret` stays verbatim while a `password` in the same payload is transformed) and `format-record.functions.spec.ts` (masking, including through relation recursion — a nested `account.user.rememberToken`). Full suite green: 50 suites / 692 tests (up from 49/670).

## Repo pairing

This is the mirror change for `aurora-catalyst-cli`'s `add-secret-property-type` (archived the same day as `2026-07-26-add-secret-property-type`), which owns the `secret` `PropertyType` mapping and the frontend read-surface omission. This change only provides the runtime handler the generated `FieldSchema` resolves at read/write time.

## Follow-up left open by design

**Task 6.1 — `npm publish` of `@aurorajs.dev/core-back` remains pending**, same open item already tracked for the `add-core-i18n-embedded-service` change. `link:` makes `SecretTypeHandler` visible to the consumer backend for local verification without a real release; a release exposing this handler MUST ship before `add-secret-property-type`'s consumer regen goes to production.

## Spec Changes

- `openspec/specs/schema-pipeline/spec.md` — **ADDED** requirement "`secret` type handler — masked-on-read, verbatim-persisted scalar", merged verbatim from the change's delta spec.
