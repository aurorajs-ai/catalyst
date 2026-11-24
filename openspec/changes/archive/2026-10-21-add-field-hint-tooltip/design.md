## Context

See `proposal.md` (Why) and `specs/frontend-module-generator/spec.md` for the required behaviour.
This design records how the pieces are wired and why each shape was chosen. Measured facts it rests
on:

- `PropertyWidget` (`packages/cli/src/generator/domain/model.ts:188-212`) already carries optional
  layout keys (`span`, `tab`, `group`, `detailSort`, `isDetailHidden`). `schema-loader.ts` passes
  `widget` through untouched: the CLI never runs the JSON Schema, and a widget without `type` already
  works (`dispatchField` in `partials/form/form-body.eta` falls back to the property type).
- Form labels: 17 partials include `partials/form/field-label.eta` (10 field partials, including
  `string-list-field.eta`, and 7 relationship partials, including `grid-select-element.eta`).
  `boolean-field.eta` keeps its own `<label hlmFieldLabel>` that wraps `<hlm-switch>`.
  `grid-select-multiple-elements.eta` includes no label. `form-body.eta:120-131` (`fieldCtx`)
  builds `propLabel` = `<bcKebab>.<modKebab>.<PascalName>` and passes `propCamel`.
- Form component imports (`__module_name__-form.component.ts.eta`, and the same structure in
  `__module_name__-form-embed.component.ts.eta`): flags computed over `emittedFormFields` /
  `renderedFields` drive both `importsArray` and `componentImports`; `providers` is a fixed line,
  `[provideTranslocoScope('<bc>')]` (form `:478`, embed `:415`).
- `generateFrontTranslations` (`code-writer.ts:1419-1576`) seeds keys add-if-missing into the module
  object of `frontend/public/i18n/<bc>/<lang>.json`; `front.handler.ts:613-617` calls it for `en` and
  `es`. Seeds are written verbatim in every language (labels get their PascalCase name in both).
- The T-156 markup lives in
  `frontend/src/app/domains/admin/apps/sap-integration/sap-pull-source/features/sap-pull-source-form.component.ts`
  (20 triggers; varchar at `:39-74`, boolean at `:665-699`). Its translations are in
  `frontend/public/i18n/sap-integration/{en,es}.json` (`en.json:101-138`); two keys are shared by two
  fields each (`WatermarkHint`, `CreationWatermarkHint`).
- `sap-integration` is not a packaged BC (no entry under `packages/cli/src/templates/*/packages/`),
  so its regenerated form and JSON are not mirrored. The `catalyst-schema` skill IS mirrored:
  `copyMonorepo()` (`scripts/packager/monorepo.mjs`) copies `.claude/**` into
  `packages/cli/src/templates/monorepo/`, and today both copies are identical.
- The grammar lives in the sibling repo `/Users/carlos/Projects/aurora/aurora-json-schema`
  (`aurora-2.0.json`, `widgetDefinition` at `:385-456`, `additionalProperties: false`). Its
  `npm test` covers only the publishing scripts; fixtures under `test/aurora-2.0/` and
  `negative_test/aurora-2.0/` must start with the schema pragma line, and the schema must pass Ajv
  strict mode. That checkout is on another session's branch (`task/T-297`).

## Goals / Non-Goals

**Goals:**

- One declarative key, `widget.hint`, that produces the T-156 tooltip in every labelled form field.
- Zero output change for modules that declare no hint, proven by the existing goldens.
- `sap-pull-source` regenerates to a form with no hand-written hunk left.

**Non-Goals:**

- Runtime validation of `widget.hint` inside the CLI (D6).
- A per-language translation map in the YAML, or propagation of a later YAML edit into existing
  translations (D2).
- A collision diagnostic between hint keys and other keys of the module's flat i18n space: no
  existing property name ends in `Hint` or `Example` or is called `example` (measured over
  `blueprint/**`), so there is no incident to guard.

## Decisions

### D1 — `widget.hint: { text, example? }` inside the existing `widget` block

The help is a presentation concern of the form, so it lives beside the other form-layout keys
(`span`, `tab`, `group`). `text` is required; `example` is optional.

Alternatives rejected:

- Reuse the property-level `description`. It feeds Swagger's `@ApiProperty` and every module already
  writes one: every form would sprout tooltips nobody declared. Golden rule 1 — the YAML declares, the
  framework never infers.
- Reuse the property-level `example`. It is used only by the sheets sync; the same inference
  objection applies, and it cannot carry the help text.

### D2 — The YAML text is a translation seed; the JSON owns the translation

`generateFrontTranslations` seeds the hint keys add-if-missing, the same contract labels follow
today. After the first run the JSON is the source of every translation, and a later edit of the YAML
text does not overwrite it. The seed is written verbatim in `en` and `es`; the Spanish value is
translated by hand, exactly as labels are.

Alternative rejected: a per-language map in the YAML that overwrites the JSON on every regen. It
creates a second source of truth for translations, wipes hand edits, and no incident asks for it.

### D3 — Keys derived from the field name, never declared

- `<Field>Hint` = hint text; `<Field>Example` = example (only when declared).
- One module-level `Example` key (seed `Example`), seeded only when at least one field of the module
  declares an `example`; the template renders `t('<bc>.<module>.Example') + ': ' +
  t('<bc>.<module>.<Field>Example')`.
- Template keys reuse `propLabel`: `<propLabel>Hint`, `<propLabel>Example`, and
  `<bc>.<module>.Example`.
- Seeding order: after the label and enum-option keys and before the group titles, so a label keeps
  winning any collision under add-if-missing (the same reasoning that seeds groups last).

Consequence: two fields never share a hint key. That is why the shared `WatermarkHint` and
`CreationWatermarkHint` split into four per-field keys in D8.

### D4 — Markup: the T-156 pattern, label and trigger as siblings

When the property declares `widget.hint`, `field-label.eta` emits
`<div class="flex items-center gap-1">` containing the unchanged `<label hlmFieldLabel>` block, then
`<ng-template #<propCamel>Help>` (hint, plus the `<span class="block">` example line only when
`example` is declared), then the trigger
`<span tabindex="0" role="button" class="text-muted-foreground inline-flex cursor-help" [attr.aria-label]="t('<propLabel>Hint')" [hlmTooltip]="<propCamel>Help">`
wrapping `<ng-icon name="lucideInfo" class="text-[length:--spacing(3.5)]" />`. This is the T-156
order (label, template, trigger), so the regenerated `sap-pull-source` form diffs against the
hand-written one only where D8 says.

`boolean-field.eta` gets the same row around its own label, keeping the switch inside the label.

Why siblings: clicking inside a `<label>` activates its control. For the boolean label, which wraps
`<hlm-switch>`, a nested icon would toggle the switch on every tooltip click; for the other labels,
which `BrnLabel` binds to the control (the header comment of `field-label.eta` explains that
binding), a nested icon would move focus into the input. As a sibling, the trigger keeps its own
keyboard focus (`tabindex="0"`) and its accessible name (the hint text via `aria-label`, which axe only accepts on an element with a role, hence `role="button"`).

A property without `widget.hint` takes the existing branch untouched: no wrapper, no template, no
trigger, so every current render stays byte-identical. The new branch emits translation keys only,
never YAML text, so no user string can land inside the component's `template: \`...\`` literal
(eta-templating Rule 4c); the comments added to the partial avoid quotes inside `//` (Rule 4b).

Covered by construction: every partial that includes `field-label.eta` (varchar, char, text, number,
password, encrypted, color-picker, string-list, date, datetime, enum, and the select, multiple-select,
search-select, multiple-search-select, async-search-select, async-multiple-search-select and
grid-select-element relationship partials) plus `boolean-field.eta`.

### D5 — Imports gated on a rendered hint; the goldens prove the no-hint case

Both form templates compute `hasHintField = emittedFormFields.some(p => p.widget?.hint)` — the
emitted set, so a hint on a hidden or non-rendered property imports nothing. When true:

- `importsArray` gains `{ HlmTooltipImports } from '@spartan-ng/helm/tooltip'`,
  `{ NgIcon, provideIcons } from '@ng-icons/core'` and `{ lucideInfo } from '@ng-icons/lucide'`;
- `componentImports` gains `HlmTooltipImports` and `NgIcon`;
- `providers` becomes `[provideTranslocoScope('<bc>'), provideIcons({ lucideInfo })]`.

When false, every line is emitted exactly as today (the providers line keeps its literal form).

Proof of AC3: `test/generator/handlers/excluded-api-ui-emission-baseline.test.ts` (and its
`.golden` fixtures, which include `baseline-view-form.component.ts.golden`,
`baseline-dialog-form.component.ts.golden` and the `en`/`es` JSON goldens) and the
`test/codegen/frontend/encrypted-field-form.test.ts` snapshots MUST pass with no fixture edited. Any
golden diff is a defect in the no-hint branch, never a fixture to refresh.

### D6 — Model change only; validation lives in the JSON Schema

`PropertyWidget` gains `hint?: { text: string; example?: string }` (an exported `PropertyWidgetHint`
type is acceptable). AC1 is satisfied in `aurora-2.0.json`: `hint` is an object with required
`text` (`minLength: 1`), optional `example` (`minLength: 1`) and `additionalProperties: false`,
inserted in `widgetDefinition.properties`. It is backward-compatible, so it stays in 2.0. The work
happens in a NEW git worktree of that repo, on its own branch off `origin/main`, with its own PR —
never in the shared checkout, which another session uses.

Alternative rejected: a runtime validator in `schema-loader.ts`. No incident asks for it (golden
rule 3); editors already validate against the published schema.

### D7 — Documentation in the monorepo skill; the shipped copy is regenerated

`widget.hint` is documented in `.claude/skills/catalyst-schema/front-presentation.md` (what it
renders, the seed-only i18n contract, the derived keys, why `description` is not reused) and in the
`widget` key list of `.claude/skills/catalyst-schema/types-reference.md`. The copy shipped by the
CLI under `packages/cli/src/templates/monorepo/.claude/skills/catalyst-schema/` is a packager mirror
(HR-ARTIFACTS-001): it is regenerated with `node scripts/packager/publish.mjs`, never edited by hand.
No `SKILL.md` changes, so the skill registry is not regenerated; if the `catalyst-schema/SKILL.md`
reference line for `front-presentation.md` is touched, the registry procedure runs.

### D8 — Migration of `sap-pull-source` (AC4)

1. Declare `widget.hint` on the 20 fields of `blueprint/sap-integration/sap-pull-source.aurora.yaml`
   with the English texts of `frontend/public/i18n/sap-integration/en.json:101-138`. The two shared
   watermark texts are repeated on each of their fields.
2. Build the CLI (`pnpm cli:build`; the binary runs `dist/`) and run
   `node packages/cli/bin/run.js generate front module --name=sap-integration/sap-pull-source --force`
   from the worktree root.
3. Reconcile the `.origin` of the form per HR-CODEGEN-001 and the `catalyst-cli` skill: the expected
   difference between proposal and current file is only the four watermark keys
   (`WatermarkHint` → `WatermarkDateHint`/`WatermarkTimeHint`, `CreationWatermarkHint` →
   `CreationWatermarkDateHint`/`CreationWatermarkTimeHint`) plus formatting. Any other hunk is either
   template drift (left out) or a hand customization that is not a tooltip — the latter stops the
   task and goes to the owner.
4. i18n: the generator adds the four new keys to `es.json` with the English seed; replace them with
   the Spanish text of the old shared keys, then delete `WatermarkHint` and `CreationWatermarkHint`
   from both files. All other hint keys already exist and are preserved.
5. Revert the BC-scope files a single-module regen rewrites without `.origin`
   (`<bc>.navigation.ts`, `<bc>-icons.providers.ts`, `<bc>.seed.ts`) unless the diff belongs to this
   change.
6. Verify: the form keeps the `@aurora-catalyst-generated` header; 20 triggers with the expected
   keys; a second `generate` produces no `.origin` for the form (pure generator output).

### D9 — Test strategy and runner

TDD over the templates and the code writer, never over the regenerated `sap-pull-source` output
(CLI-generated files are tested at `.eta` level). Runner: `pnpm --dir packages/cli test` (mocha +
lint); scoped while iterating:
`pnpm --dir packages/cli exec mocha --forbid-only "<test file>"`.

- New render test `test/codegen/frontend/field-hint.test.ts`, modelled on
  `test/codegen/frontend/required-marker.test.ts` (direct `render` of the partials) and on the
  form-level render tests: every scenario of the "info trigger" and "tooltip imports" requirements,
  including the boolean (trigger not inside the label), the encrypted asterisk, a relationship select,
  the embedded form, the hidden-field case, the absence of YAML text, and a `ts.transpileModule`
  parse check of the rendered component.
- `test/generator/engine/code-writer/code-writer-translations.test.ts`: seeding of `<Field>Hint`,
  `<Field>Example` and `Example` in `en`/`es`, text-only hints, preservation of existing values after
  a YAML text change, and no keys without a hint.
- Unchanged: the goldens and snapshots of D5.

The `aurora-json-schema` grammar is checked with an Ajv strict-mode run over the new fixtures (a
throwaway script in the session scratchpad, not committed), since that repo's `npm test` does not
validate fixtures.

## Risks / Trade-offs

- [The YAML text and the JSON translation drift apart after the first seed] → accepted by D2; the
  `catalyst-schema` docs state that the JSON owns the translation once seeded.
- [The seeded Spanish value is English until someone translates it] → same contract as labels; the
  migration translates the four new `sap-pull-source` keys by hand.
- [Prettier and attribute ordering make the regenerated form differ cosmetically from the T-156 file]
  → reconciliation judges hunks by meaning; the second regen without `.origin` is the proof that the
  file is pure generator output.
- [`aurora-json-schema` has a concurrent branch (`task/T-297`) that may also edit `aurora-2.0.json`]
  → work in a separate worktree off `origin/main` and rebase before opening the PR; the edits touch
  different definitions.

## Migration Plan

Generator and grammar ship independently: the CLI ignores the JSON Schema at runtime, so a YAML with
`widget.hint` generates correctly before the grammar PR is published, and editors only flag the key
until then. Rollback is a revert of the monorepo PR (the `sap-pull-source` form goes back to its
hand-written tooltips) and, separately, of the grammar PR.
