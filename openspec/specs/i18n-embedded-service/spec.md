# i18n-embedded-service Specification

## Purpose

Framework service (`CoreI18nEmbeddedService`) for the embedded data-i18n strategy: validates the
locale keys of an i18n jsonb map against the active language catalog (via the existing
`CoreGetLangsService` port) and computes the derived columns (`search_text`,
`translated_locales`) plus locale-resolved label fallback, so CLI-generated handlers inject one
collaborator instead of duplicating this logic per aggregate.

## Requirements

### Requirement: Active-locale validation of an embedded i18n map

The service SHALL expose an async `assertActiveLocales(map, fieldName?)` method that rejects an
embedded i18n map whose locale keys are not all active system languages. The set of valid locales
is the `iso6392` codes of the language-catalog rows with `isActive: true`, obtained through the
existing `CoreGetLangsService` port. A `null`, `undefined`, or empty map has nothing to validate
and MUST be a no-op, and in that case the language catalog MUST NOT be queried. On rejection the
method MUST throw a NestJS `BadRequestException` whose message names the offending locale(s); when
the optional `fieldName` argument is given, the message MUST name that field instead of the
generic `'i18n map'` default, so a caller validating several i18n fields on one aggregate can tell
which field failed.

#### Scenario: All locale keys are active

- **WHEN** `assertActiveLocales({ es: 'Etiqueta', en: 'Label' })` is called and both `es` and `en` are active `iso6392` codes
- **THEN** the method resolves without throwing

#### Scenario: A locale key is not active

- **WHEN** `assertActiveLocales({ es: 'Etiqueta', de: 'Etikett' })` is called and `de` is not an active `iso6392` code
- **THEN** the method throws `BadRequestException` and the message lists `de`

#### Scenario: Multiple invalid locale keys are all reported

- **WHEN** `assertActiveLocales({ de: 'x', fr: 'y' })` is called and neither `de` nor `fr` is active
- **THEN** the thrown `BadRequestException` message lists both `de` and `fr`

#### Scenario: Null or undefined map is a no-op

- **WHEN** `assertActiveLocales(null)` or `assertActiveLocales(undefined)` is called
- **THEN** the method resolves without throwing and without querying the language catalog

#### Scenario: Empty map is a no-op

- **WHEN** `assertActiveLocales({})` is called
- **THEN** the method resolves without throwing and without querying the language catalog

#### Scenario: fieldName names the offending field in the error

- **WHEN** `assertActiveLocales({ de: 'x' }, 'labelI18n')` is called and `de` is not active
- **THEN** the thrown `BadRequestException` message names `labelI18n` instead of the generic `'i18n map'` default

### Requirement: Search-text computation from an embedded i18n map

The service SHALL expose a synchronous `computeSearchText(map)` method that returns the
whitespace-joined, trimmed concatenation of every value in the map, intended to be persisted as the
derived `<field>_i18n_search_text` column. A `null` or `undefined` map MUST return the empty string.

#### Scenario: Values are joined and trimmed

- **WHEN** `computeSearchText({ es: 'Hola', en: 'Hello' })` is called
- **THEN** it returns `'Hola Hello'`

#### Scenario: Null or undefined map returns empty string

- **WHEN** `computeSearchText(null)` or `computeSearchText(undefined)` is called
- **THEN** it returns `''`

### Requirement: Translated-locales computation from an embedded i18n map

The service SHALL expose a synchronous `computeTranslatedLocales(map)` method that returns the
list of locale keys present in the map (`Object.keys`), intended as the per-field input to the
consumer's `translated_locales` union. A `null` or `undefined` map MUST return an empty array. The
union across multiple i18n fields is the responsibility of the consuming handler/template, NOT of
this method.

#### Scenario: Returns the map's locale keys

- **WHEN** `computeTranslatedLocales({ es: 'Hola', en: 'Hello' })` is called
- **THEN** it returns `['es', 'en']`

#### Scenario: Null or undefined map returns empty array

- **WHEN** `computeTranslatedLocales(null)` or `computeTranslatedLocales(undefined)` is called
- **THEN** it returns `[]`

### Requirement: Label resolution with fallback

The service SHALL expose a synchronous `resolveLabel(map, requestedLocale, translatedLocales?)`
method that returns the value for the requested locale, or — when the requested locale is absent or
empty — falls back to the first available locale value instead of returning an empty string. The
fallback search order MUST use `translatedLocales` when provided, otherwise the map's own keys. A
`null` or `undefined` map MUST return the empty string.

#### Scenario: Requested locale is present

- **WHEN** `resolveLabel({ es: 'Hola', en: 'Hello' }, 'en')` is called
- **THEN** it returns `'Hello'`

#### Scenario: Requested locale is absent, falls back to first available

- **WHEN** `resolveLabel({ es: 'Hola', en: 'Hello' }, 'de')` is called
- **THEN** it returns the first available locale's value (`'Hola'`)

#### Scenario: Null or undefined map returns empty string

- **WHEN** `resolveLabel(null, 'es')` is called
- **THEN** it returns `''`

### Requirement: Consumer-decoupled language typing

The service SHALL type the `CoreGetLangsService.get<T>()` call with a minimal structural type
`CoreI18nLang { isActive: boolean; iso6392: string }` local to the framework package. The service
MUST NOT import a consumer-owned type (such as `CoreLang` from a consumer's `@api/graphql`), so the
framework package stays decoupled from any consumer's generated code.

#### Scenario: Validation reads only the structural fields

- **WHEN** `assertActiveLocales` filters the catalog rows returned by `CoreGetLangsService.get()`
- **THEN** it reads only `isActive` and `iso6392` from each row, with no dependency on consumer-generated types

### Requirement: Injectable service exported at the package root

The service SHALL be a NestJS `@Injectable()` class named `CoreI18nEmbeddedService`, located in
`src/domain/services/`, and exported through the domain services barrel so it is importable from the
package root as `import { CoreI18nEmbeddedService } from '@aurorajs.dev/core-back'` — the same public
path through which `CoreGetLangsService` is already importable. It MUST depend only on the existing
`CoreGetLangsService` port through constructor injection and MUST NOT register its own provider
wiring beyond being available in the module where that port already lives, and MUST NOT add its own
caching layer (it relies on the `CoreGetLangsService` adapters' own caching).

#### Scenario: Importable from the package root

- **WHEN** a consumer writes `import { CoreI18nEmbeddedService } from '@aurorajs.dev/core-back'`
- **THEN** the symbol resolves, exported through `src/domain/services/index.ts` → `src/domain/index.ts` → `src/index.ts`

#### Scenario: Depends only on the existing language port

- **WHEN** the service is instantiated
- **THEN** its only constructor dependency is `CoreGetLangsService`, and no new caching layer is introduced
