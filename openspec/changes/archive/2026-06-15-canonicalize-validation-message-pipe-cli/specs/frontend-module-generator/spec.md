# frontend-module-generator Delta Specification

## ADDED Requirements

### Requirement: Canonical validation-message pipe scaffold and form import

The scaffolded `@aurora/pipes/` library SHALL provide the Signal Forms validation-message pipe as the CANONICAL pipe — file `validation-message.pipe.ts`, class `ValidationMessagePipe` — and the Reactive Forms validation-message pipe as the LEGACY pipe — file `validation-message-legacy.pipe.ts`, class `ValidationMessageLegacyPipe`. The emitted form component template SHALL import the canonical class `ValidationMessagePipe` from `@aurora` (NOT `SignalValidationMessagePipe`) whenever the module has at least one non-boolean field.

The canonical file (`validation-message.pipe.ts`) SHALL host the shared validation-message engine: the `VALIDATION_MESSAGE_RULES` injection token, the `DEFAULT_VALIDATION_RULES` constant, the `provideValidationMessages()` provider factory, and the `ValidationMessageRule` / `ValidationMessageRules` types. The legacy file (`validation-message-legacy.pipe.ts`) SHALL import that engine from the canonical file and SHALL NOT redeclare it. The `DEFAULT_VALIDATION_RULES` hosted in the canonical file SHALL cover BOTH validation systems — the Reactive Forms lowercase keys (`minlength` / `maxlength`, payload `requiredLength`) AND the Signal Forms `kind`-cased keys (`minLength` / `maxLength`, same-named payload) — plus the shared `required` / `min` / `max` / `email` / `pattern` keys, so a single token resolves messages for both pipes.

In this phase the pipe SELECTORS SHALL remain unchanged: the canonical class keeps `@Pipe({ name: 'signalValidationMessage' })` and the legacy class keeps `@Pipe({ name: 'validationMessage' })`. The codegen partial `field-errors.eta` SHALL keep emitting the `| signalValidationMessage` binding, which resolves against the canonical class. The selector swap and the deletion of the legacy pipe are a separate future phase and are NOT part of this requirement.

The scaffold barrel `@aurora/pipes/index.ts` SHALL export all three pipe modules: `validation-message.pipe` (canonical), `validation-message-legacy.pipe` (legacy), and `to-options.pipe`. The scaffolded form components under `src/templates/frontend/packages/<bc>/` that consume the Reactive Forms pipe SHALL import `ValidationMessageLegacyPipe` (the class that retains the `validationMessage` selector their template binding uses), so no scaffold form loses the pipe backing its `| validationMessage` markup.

#### Scenario: Scaffold provides the canonical pipe so init + generate compiles

- **WHEN** a project is scaffolded via `catalyst init` and then a module with at least one non-boolean field is generated via `catalyst generate`
- **THEN** the scaffolded `@aurora/pipes/` exports `ValidationMessagePipe` (canonical, Signal Forms) from `@aurora`, the emitted form imports `ValidationMessagePipe` from `@aurora`, and the import resolves — the project builds (no missing-symbol error)

#### Scenario: Emitted form imports the canonical class, not the legacy or the old signal name

- **WHEN** the generator emits `*-form.component.ts` or `*-form-embed.component.ts` for a module with a non-boolean field
- **THEN** the file imports `ValidationMessagePipe` from `@aurora`, lists it in the component `imports` array, and does NOT import `SignalValidationMessagePipe`

#### Scenario: Boolean-only module imports no validation-message pipe

- **WHEN** the generator emits a form for a module whose only field is boolean (`hasNonBooleanField` is false)
- **THEN** the form does NOT import `ValidationMessagePipe` (nor `SignalValidationMessagePipe`)

#### Scenario: Shared engine lives in the canonical file and the legacy imports it

- **WHEN** the scaffold `@aurora/pipes/` is emitted
- **THEN** `validation-message.pipe.ts` declares `VALIDATION_MESSAGE_RULES`, `DEFAULT_VALIDATION_RULES`, `provideValidationMessages`, `ValidationMessageRule`, and `ValidationMessageRules`
- **AND** `validation-message-legacy.pipe.ts` imports `VALIDATION_MESSAGE_RULES` from `./validation-message.pipe` and does NOT redeclare any of those engine symbols

#### Scenario: Default rules cover both Reactive Forms and Signal Forms keys

- **WHEN** the canonical `DEFAULT_VALIDATION_RULES` is emitted
- **THEN** it contains the Reactive Forms keys `minlength` and `maxlength` (payload `requiredLength`) AND the Signal Forms keys `minLength` and `maxLength` (same-named payload), so both the legacy pipe (lowercase keys) and the canonical pipe (`kind`-cased keys) resolve a message from the same token

#### Scenario: Selectors are unchanged in this phase

- **WHEN** the scaffold pipes are emitted
- **THEN** the canonical class declares `@Pipe({ name: 'signalValidationMessage' })` and the legacy class declares `@Pipe({ name: 'validationMessage' })`
- **AND** `field-errors.eta` emits the `| signalValidationMessage` binding unchanged

#### Scenario: Scaffold forms bind the legacy selector via the legacy class

- **WHEN** a scaffolded `*-form.component.ts` under `src/templates/frontend/packages/<bc>/` uses the `| validationMessage` binding in its template
- **THEN** it imports `ValidationMessageLegacyPipe` (the class carrying the `validationMessage` selector) and lists it in the component `imports` array — it does NOT import the canonical `ValidationMessagePipe` for that binding
