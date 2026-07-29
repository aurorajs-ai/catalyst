## ADDED Requirements

### Requirement: Password field emits the shared `<aurora-password-input>` component

The codegen SHALL emit, for every property whose `type` is `password`, the shared Aurora component `<aurora-password-input>` instead of a bare `<input type="password" hlmInput>`. The component is pre-built in `@aurora/components/password-input/` and is NOT scaffolded by the CLI, following the `grid-select-element` precedent.

The emitted tag SHALL bind the property's Signal Forms field via `[formField]="signalForm.<propCamel>"`, set `[inputId]="'<propCamel>'"` so the externally-emitted `<label for="<propCamel>">` associates correctly, and pass the three accessibility chrome labels as inputs.

The component SHALL NOT own the field label, the required asterisk, or the validation errors — those remain emitted by `field-label.eta` and `field-errors.eta` inside the `<hlm-field>` wrapper, exactly as for every other Family A field widget.

#### Scenario: Password property in a generated form

- **WHEN** an aggregate declares a property with `type: password` and the form-component is generated
- **THEN** the form template emits `<aurora-password-input [inputId]="'<propCamel>'" [formField]="signalForm.<propCamel>" [showPasswordLabel]="t('ShowPassword')" [hidePasswordLabel]="t('HidePassword')" [generatePasswordLabel]="t('GeneratePassword')" />` inside the `<hlm-field>`
- **AND** the `<hlm-field>` still includes the centralized `field-label.eta` (label + asterisk when `nullable === false`)
- **AND** the `<hlm-field>` still includes `field-errors.eta` for `<hlm-field-error>` rendering

#### Scenario: Password field does not own its label

- **WHEN** the password field is emitted
- **THEN** the `<aurora-password-input>` tag carries no label text and no asterisk markup
- **AND** the required indicator (when `nullable === false`) comes solely from `field-label.eta`

### Requirement: Form-component template gates the password component import with `hasPasswordField`

The form-component template (`__module_name__-form.component.ts.eta`) SHALL detect the presence of at least one `type: password` field via a boolean `hasPasswordField` and, when true, push the component's export name to both `auroraImports` (the `@aurora` import group) and `componentImports` (the `@Component.imports` array), mirroring the `hasGridSelectElementField` gate.

The template SHALL keep the password component self-contained: its icon registration (`provideIcons`) lives inside the component's own `providers`, so the generated form requires exactly ONE gate and no propagated icon imports.

The `hasNonBooleanField` gate (which governs `ValidationMessagePipe` and `HlmLabelImports`) SHALL continue to count password fields, because the external label and validation errors are still emitted for them. The `hasInputField` gate SHALL no longer count `password` as a reason to import `HlmInputImports`, because the bare `hlmInput` is no longer emitted for password fields — the component encapsulates its own input directive.

#### Scenario: Single password field is the only non-relational field

- **WHEN** an aggregate's only non-relational, non-PK field is a `type: password` property
- **THEN** the generated form imports the password component export from `@aurora`
- **AND** the generated form does NOT import `HlmInputImports` for that password field
- **AND** the generated form still imports `HlmLabelImports` and `ValidationMessagePipe` (label + errors are external)

#### Scenario: Form mixes a password field with other input fields

- **WHEN** an aggregate has a `type: password` field alongside a `type: varchar` field
- **THEN** `hasPasswordField` and `hasInputField` are both true
- **AND** the form imports both the password component (for the password) and `HlmInputImports` (for the varchar)

#### Scenario: No password field present

- **WHEN** an aggregate has no `type: password` property
- **THEN** `hasPasswordField` is false
- **AND** the password component is not imported

### Requirement: Codegen emits an optional password-strength meter as a sibling element

The codegen SHALL emit the existing `<au-hlm-password-strength>` meter as a SEPARATE sibling element adjacent to the password field, NOT folded inside `<aurora-password-input>`. The meter is bound to the password field's current value and rendered in its own grid cell, preserving the present hand-authored layout pattern.

#### Scenario: Strength meter emitted next to a password field

- **WHEN** a `type: password` field is generated
- **THEN** the form emits a sibling element binding `<au-hlm-password-strength [password]="<password field value expression>" [rules]="<default rules>" />`
- **AND** the meter sits in its own grid cell, OUTSIDE the password field's `<hlm-field>`
- **AND** the meter is a distinct element from `<aurora-password-input>` (not an internal part of it)

### Requirement: Shared `<aurora-password-input>` component contract

The Aurora frontend library SHALL provide a component `<aurora-password-input>` at `@aurora/components/password-input/`, exported from `@aurora/components/index.ts`, that wraps a Signal Forms password input and places the show/hide (eye) and generate icons INSIDE the input.

The component SHALL accept the password field via a required `formField` input (Signal Forms `FieldTree<string>`), wrapping it internally the way `grid-select-element` wraps its field — NOT via `model<string>` or two-way binding.

The component SHALL style the input and its inline icons with Spartan semantic tokens (`border-input`, `bg-input/30`, `ring-ring/50`, `ring-destructive/20`, `text-muted-foreground`) and SHALL NOT use `zinc-*` or any raw palette classes.

The component SHALL reuse the existing composables: `usePasswordToggle()` for the eye, and `usePasswordGenerator()` (delegating to `createPassword`) for generation. It SHALL NOT reimplement password generation inline.

The component SHALL register its icons (`lucideEye`, `lucideEyeOff`, `lucideRefreshCw`) via `provideIcons` in its own `providers`, so consumers need no icon wiring.

The component SHALL expose accessibility chrome labels as string inputs (`showPasswordLabel`, `hidePasswordLabel`, `generatePasswordLabel`) with sensible English defaults, and SHALL apply the correct one as the `aria-label` of each icon button.

#### Scenario: Toggle visibility

- **WHEN** the user clicks the eye icon
- **THEN** the input `type` toggles between `password` and `text` via `usePasswordToggle`
- **AND** the eye button's `aria-label` switches between `hidePasswordLabel()` and `showPasswordLabel()`
- **AND** the icon switches between `lucideEyeOff` and `lucideEye`

#### Scenario: Generate a password

- **WHEN** the user clicks the generate icon
- **THEN** the component calls `usePasswordGenerator(...).generate(...)` (backed by `createPassword`)
- **AND** writes the generated value into the bound `formField`
- **AND** the generate button's `aria-label` is `generatePasswordLabel()`

#### Scenario: Generate button can be hidden

- **WHEN** the consumer sets `[showGenerate]="false"`
- **THEN** the generate icon is not rendered
- **AND** the eye icon remains

#### Scenario: Default labels without translation context

- **WHEN** the component is used without translated label inputs
- **THEN** the eye and generate buttons fall back to English defaults (`Show password` / `Hide password` / `Generate password`)

#### Scenario: Accessibility

- **WHEN** the component renders
- **THEN** both icon buttons are `type="button"` (never submit), keyboard-focusable, and each carries an `aria-label`
- **AND** the input remains associated with the external `<label for>` via the `inputId` input

### Requirement: Global i18n chrome keys for password actions

The Aurora frontend SHALL define the password chrome accessibility labels in the GLOBAL root i18n namespace (`public/i18n/en.json` and `public/i18n/es.json`), NOT in any per-bounded-context scope, because they are cross-cutting chrome like `Cancel` / `Select`.

The keys SHALL be `ShowPassword`, `HidePassword`, and `GeneratePassword`, resolvable via `t('ShowPassword')` etc. from any form-component whose `*transloco` block already loads the eager global scope.

When the CLI seeds these keys, it SHALL be idempotent (it SHALL NOT overwrite values edited by hand).

#### Scenario: Keys present in the global namespace

- **WHEN** the global i18n files are inspected after this change
- **THEN** `en.json` contains `ShowPassword: "Show password"`, `HidePassword: "Hide password"`, `GeneratePassword: "Generate password"`
- **AND** `es.json` contains `ShowPassword: "Mostrar contraseña"`, `HidePassword: "Ocultar contraseña"`, `GeneratePassword: "Generar contraseña"`

#### Scenario: Form resolves global keys without scope prefix

- **WHEN** a generated form binds `[showPasswordLabel]="t('ShowPassword')"` inside its `*transloco="let t; scope: '<bc>'"` block
- **THEN** the key resolves against the eager global scope (same path as the existing `t('Select')`)
- **AND** no per-BC i18n file is required to carry the password chrome keys

#### Scenario: Seeding does not clobber edits

- **WHEN** a global i18n key already exists with a hand-edited value
- **THEN** re-running the CLI seeding leaves that value untouched

### Requirement: Account form migrated to consume `<aurora-password-input>`

The hand-authored `account-form.component.ts` (an `excludedFiles` file that does NOT regenerate) SHALL be migrated to consume `<aurora-password-input>` for the user password field, replacing the manual block of `<input>` plus two `<button hlmBtn>` (eye + generate) currently emitted outside the input.

The migration SHALL preserve the password-strength meter as a separate sibling element, and SHALL preserve the existing behavior of mirroring a generated password into `repeatPassword`.

#### Scenario: Account form renders the new component

- **WHEN** the account form is opened for a `USER`-type account
- **THEN** the password field renders via `<aurora-password-input [formField]="signalForm.user.password" [inputId]="'user-password'" />` with the chrome labels bound to `t('ShowPassword')` etc.
- **AND** the manual `<button hlmBtn>` eye/generate pair is removed
- **AND** the `<au-hlm-password-strength>` sibling meter is still present

#### Scenario: Generating mirrors to repeatPassword

- **WHEN** the user generates a password from the new component in the account form
- **THEN** the generated value is written to `password`
- **AND** the same value is mirrored to `repeatPassword` (via the component's `generated` output handled by the host)
