## 1. Test-first (RED)

- [x] 1.1 Create colocated spec `src/modules/type-handlers/handlers/secret.type-handler.spec.ts`
      covering: `validate` accepts a string, throws on non-string, passes null/undefined through
      when `nullable`, throws on maxLength exceeded, does NOT enforce an implicit minLength floor
      (contrast with `password`), honors an optional `rules.minLength`; `sanitize` is `undefined`;
      `format` returns `undefined` for string/null/undefined (unconditional).
- [x] 1.2 Run `pnpm exec jest --testPathPatterns="secret.type-handler.spec.ts" --no-coverage` and
      confirm it FAILS because the handler does not exist yet (RED).

## 2. Implement (GREEN)

- [x] 2.1 Create `src/modules/type-handlers/handlers/secret.type-handler.ts`: `validate` mirroring
      `VarcharTypeHandler.validate` byte-for-byte; NO `sanitize`; `format(): unknown { return
      undefined; }` identical to `PasswordTypeHandler.format`.
- [x] 2.2 Run the spec again and confirm all tests PASS (GREEN).

## 3. Registration & docs

- [x] 3.1 Register in `src/modules/type-handlers/shared/type-handler.mapper.ts`: import
      `SecretTypeHandler` and add the `secret: SecretTypeHandler` entry (18th handler).
- [x] 3.2 Re-export `SecretTypeHandler` from `src/modules/type-handlers/index.ts`, mirroring every
      other individual handler export.
- [x] 3.3 Add the `secret` row to the "Available handlers" table in
      `src/modules/type-handlers/TYPE-HANDLERS.md`.

## 4. Contrastive coverage in the recursive pipeline (schema-pipeline capability)

- [x] 4.1 Extend `sanitize-record.function.spec.ts` with a "secret type — verbatim persistence"
      block: a flat payload proves `secret` is untouched while `password` in the same payload IS
      transformed; a nested-relation case proves the same verbatim behavior recurses; a maxLength
      case proves validation still runs without a sanitize transform.
- [x] 4.2 Extend `format-record.functions.spec.ts` with a "secret type — masked on read" block: a
      flat case mirrors `password` masking; a nested-relation case (`account.user.rememberToken`)
      proves the existing recursion masks a `secret` the same way it already masks `password`.

## 5. Format, build & verify

- [x] 5.1 Run the full suite `pnpm test` green (50 suites / 692 tests, up from 49/670 before this
      change).
- [x] 5.2 Run `pnpm run build` (`rimraf dist && tsc`) and confirm `SecretTypeHandler` is present in
      `dist/modules/type-handlers/handlers/secret.type-handler.js`, registered in
      `dist/modules/type-handlers/shared/type-handler.mapper.js`, and re-exported from
      `dist/modules/type-handlers/index.js`.

## 6. Release ordering (counterpart gate)

- [ ] 6.1 Publish a `@aurorajs.dev/core-back` release exposing `SecretTypeHandler` BEFORE the
      `aurora-catalyst-cli` change `add-secret-property-type` and the `aurora-catalyst` consumer
      regen are released — same open item already tracked for the i18n-embedded-service change.
      `link:` makes the handler visible to the backend for local verification without publishing.
