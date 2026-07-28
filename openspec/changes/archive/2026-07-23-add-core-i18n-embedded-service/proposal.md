## Why

The `aurora-catalyst-cli` embedded-i18n codegen is about to emit write handlers that inject a
framework service to (a) validate the locale keys of an i18n map against the active language
catalog and (b) recompute the derived search/locales columns. That service does not yet exist in
`@aurorajs.dev/core-back`. The release is gated on this symbol shipping FIRST: the CLI templates
assume it is importable from `@aurorajs.dev/core-back` before their own change is released.

Today the logic lives hand-written in a single consumer (`aurora-catalyst`) as
`ToolsCustomFieldI18nService`, hard-coded to one field (`labelI18n`). Generalizing it into the
framework removes per-consumer duplication and gives every generated aggregate one reusable,
tested contract for embedded i18n maps.

## What Changes

- Add a new domain service `CoreI18nEmbeddedService` (`@Injectable()`) under
  `src/domain/services/`, generalizing the reference `ToolsCustomFieldI18nService` from per-field
  naming to a generic `Record<string, string>` i18n map.
- The service exposes four methods over an i18n map:
  - `assertActiveLocales(map, fieldName?)` — async; rejects a map whose locale keys are not all
    active system languages (via the existing `CoreGetLangsService` port), throwing
    `BadRequestException`; the optional `fieldName` names the offending field in the message.
  - `computeSearchText(map)` — concatenation of all map values (`join(' ').trim()`).
  - `computeTranslatedLocales(map)` — the map's locale keys (`Object.keys`).
  - `resolveLabel(map, requestedLocale, translatedLocales?)` — value for a requested locale with
    fallback to the first available locale.
- Add a minimal structural type `CoreI18nLang { isActive: boolean; iso6392: string }` so the
  service types `CoreGetLangsService.get<T>()` without depending on any consumer's `@api/graphql`.
- Export the service through the domain services barrel so it surfaces at the package root
  (`@aurorajs.dev/core-back`), the same public path `CoreGetLangsService` already reaches.
- Add colocated unit tests (`*.spec.ts`) covering the four methods, including the null/undefined
  map no-op and the inactive-locale rejection.

No breaking changes: this is purely additive. The existing `CoreGetLangsService` port is reused
unchanged (no new provider wiring beyond being available where that port already lives).

## Capabilities

### New Capabilities

- `i18n-embedded-service`: the framework contract for validating embedded i18n maps against the
  active language catalog and computing their derived search/locales/display values.

### Modified Capabilities

<!-- None: no existing capability's requirements change. -->

## Impact

- **New source**: `src/domain/services/core-i18n-embedded.service.ts` (+ colocated
  `core-i18n-embedded.service.spec.ts`).
- **Barrel edit**: `src/domain/services/index.ts` gains `export * from './core-i18n-embedded.service';`
  — automatically re-exported through `src/domain/index.ts` → `src/index.ts` to the package root.
- **Dependency reused**: `CoreGetLangsService` (existing abstract port, two swappable adapters per
  consumer project) — no new dependency introduced.
- **Downstream / release order**: `aurora-catalyst-cli` change `emit-embedded-i18n-locale-validation`
  consumes this symbol; a `@aurorajs.dev/core-back` release exposing `CoreI18nEmbeddedService` MUST
  ship BEFORE that CLI change is released.
