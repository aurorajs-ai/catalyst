# Briefing — `aurora-core-back`: SecretTypeHandler

Repo: `/Users/carlos/Projects/aurora/aurora-core-back`. This handler is authored in core-back via its **own** lightweight openspec change (mirror `openspec/changes/archive/2026-07-23-add-core-i18n-embedded-service`), NOT in the CLI change. The CLI change depends on it; they are applied together (tasks §1).

## What to build

A new type handler that makes `secret` a **masked-on-read varchar**: stored and validated like `varchar`, never returned on read, and stored **verbatim** (no write transform) so a server-side flow can read the raw value back for TOTP HMAC (RFC 6238).

### File: `src/modules/type-handlers/handlers/secret.type-handler.ts`

Contract (D1 of the change design):

- **`validate(value, options)`** — byte-for-byte mirror of `VarcharTypeHandler.validate` (`src/modules/type-handlers/handlers/varchar.type-handler.ts`):
  - `nullable` + null/undefined → return (pass).
  - `typeof value !== 'string'` → throw `expected string, got <type>`.
  - `maxLength` exceeded → throw.
  - optional `rules.minLength` (undefined by default) → throw if below.
  - **Do NOT** copy `password.validate`'s `minLength ?? 8` floor — a Base32 TOTP secret is not a human password.
- **NO `sanitize` method.** Omit it entirely. The value must persist exactly as written. (`password.sanitize` bcrypt-hashes — one-way, wrong for a two-way secret. An identity/trim sanitize was considered and rejected: omission is the clearest "verbatim" contract; trim is a real transform on a security field.)
- **`format(): unknown { return undefined; }`** — identical body to `PasswordTypeHandler.format` (`password.type-handler.ts` L27–30). Unconditional; drops the field from every `@Format` / `@ApplySchema` / `@Sanitize` response.

### File: `src/modules/type-handlers/shared/type-handler.mapper.ts`

Add the import and the registry entry `secret: SecretTypeHandler` (becomes the 18th handler; today 17). Keep alphabetical-ish grouping consistent with the file.

### Doc: `src/modules/type-handlers/TYPE-HANDLERS.md`

Add a `secret` row: masked-on-read varchar; validate mirrors varchar; no sanitize (verbatim); format → undefined.

## Tests (jest — core-back runs `pnpm test`)

TDD: write `src/modules/type-handlers/handlers/secret.type-handler.spec.ts` FIRST, see it fail. Follow the shape of `datetime.type-handler.spec.ts` / `array.type-handler.spec.ts` (sibling specs). Cover:

- `validate`: accepts a string; throws on non-string; null/undefined pass when `nullable: true`; throws when `maxLength` exceeded.
- `format`: returns `undefined` for a string input, for `null`, and for `undefined` (unconditional).
- `sanitize`: assert `SecretTypeHandler.sanitize` is `undefined` (the handler defines no transform).

## Why the raw value stays readable (do not add masking to reads that need it)

Masking is a `@Format`-time concern. Server-side flows that need the raw secret read it straight off the repository, bypassing `@Format` — proven by the consumer's `iam-find-user-by-username-password.service.ts`, which reads `user.password` raw via `repository.find()` to `bcrypt.compareSync`. A future TOTP verifier reads `twoFactorAuthenticationSecret` the same way. So `format → undefined` protects API responses without breaking verification.

## Consumption & publish

- The backend consumes core-back via `link:` — the new handler is live for local verification the moment it's built, no publish required.
- **`npm publish` of `aurora-core-back` remains pending** (same open item already tracked for the i18n-embedded-service change). Note it; do not block the change on it.
