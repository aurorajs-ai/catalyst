## 1. Test-first (RED)

- [x] 1.1 Create colocated spec `src/domain/services/core-i18n-embedded.service.spec.ts` with a stub `CoreGetLangsService` whose `get()` resolves a controlled `{ isActive, iso6392 }[]` catalog; instantiate `CoreI18nEmbeddedService` with the stub (no `TestingModule`/DB needed).
- [x] 1.2 `assertActiveLocales`: cover happy path (all keys active → resolves), single invalid locale (throws `BadRequestException`, message lists the locale, use `toThrow` — NOT `toThrowError`), multiple invalid locales (message lists all), and null/undefined/empty map no-op (resolves AND the stub's `get` is NOT called for null/undefined).
- [x] 1.3 `computeSearchText`: `{ es:'Hola', en:'Hello' }` → `'Hola Hello'`; null/undefined → `''`.
- [x] 1.4 `computeTranslatedLocales`: `{ es, en }` → `['es','en']`; null/undefined → `[]`.
- [x] 1.5 `resolveLabel`: present locale returns its value; absent locale falls back to first available; null map → `''`; honors `translatedLocales` order when provided.
- [x] 1.6 Run `pnpm exec jest --testPathPatterns="core-i18n-embedded.service.spec.ts" --no-coverage` and confirm it FAILS because the service does not exist yet (RED).

## 2. Implement (GREEN)

- [x] 2.1 Create `src/domain/services/core-i18n-embedded.service.ts`: `@Injectable()` `CoreI18nEmbeddedService` with `constructor(private readonly getLangsService: CoreGetLangsService)` (import the port from `./core-get-langs.service`).
- [x] 2.2 Add the private structural type `interface CoreI18nLang { isActive: boolean; iso6392: string }` and the `I18nMap = Record<string, string> | null | undefined` type alias local to the file (do NOT import any consumer `@api/graphql` type).
- [x] 2.3 Implement `async assertActiveLocales(map)`: null/undefined → early return; `get<CoreI18nLang>()`, build `Set` of `iso6392` where `isActive`, collect keys not in the set, throw `BadRequestException` naming them if any (plain-message, per design Decision 1).
- [x] 2.4 Implement `computeSearchText`, `computeTranslatedLocales`, and `resolveLabel` per the spec (fallback via `translatedLocales ?? Object.keys(map)`), with the null/undefined guards.
- [x] 2.5 Run `pnpm exec jest --testPathPatterns="core-i18n-embedded.service.spec.ts" --no-coverage` and confirm all tests PASS (GREEN).

## 3. Export & public API

- [x] 3.1 Add `export * from './core-i18n-embedded.service';` to `src/domain/services/index.ts` (keeps the existing entries; the barrel is already re-exported through `src/domain/index.ts` → `src/index.ts`, so no `src/index.ts` edit is needed).
- [x] 3.2 Verify `CoreI18nEmbeddedService` is reachable from the package root (same public path as `CoreGetLangsService`) — e.g. confirm it appears in the built output / is re-exported through the domain barrel chain.

## 4. Format, build & verify

- [x] 4.1 Format the two touched files: `pnpm run format -- src/domain/services/core-i18n-embedded.service.ts src/domain/services/core-i18n-embedded.service.spec.ts`. (Note: the repo's `format` script hardcodes `prettier --write "src/**/*.ts"` and ignores extra CLI args — passed paths just get appended, formatting the WHOLE tree. Used `pnpm exec prettier --write <files>` directly instead to scope it; both files were already compliant, unchanged.)
- [x] 4.2 Run the full suite `pnpm test` (green: 49 suites / 670 tests) and `pnpm run build` (`rimraf dist && tsc` — CJS-only in this repo, not "dual CJS+ESM" as design.md's Migration Plan states; succeeds and `CoreI18nEmbeddedService` is exposed in `dist/domain/services/index.js` and reachable via `dist/index.js`).

## 5. Release ordering (counterpart gate)

- [ ] 5.1 Publish a `@aurorajs.dev/core-back` release exposing `CoreI18nEmbeddedService` BEFORE the `aurora-catalyst-cli` change `emit-embedded-i18n-locale-validation` is released (core-back FIRST — the CLI templates are gated on this symbol).
