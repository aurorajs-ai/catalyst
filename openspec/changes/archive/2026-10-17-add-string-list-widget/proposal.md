## Why

The YAML declares 16 `type: array` properties with `arrayOptions.type: varchar`, but the generated
form renders none of them: `hasFormFieldDispatchBranch`
(`packages/cli/src/generator/domain/property-filters.ts:600`) only admits arrays of `enum`. T-275
needs to edit `admittedValues` in three generated forms that live inside a dialog, and the only
free-text list editor in the repository (`rules-engine-string-list-input`) is private to automation,
uses `values`/`valuesChange` and renders a chip row that does not scale past a handful of entries.
Backlog task: **T-283**.

## What Changes

- New `@aurora` component `au-string-list` (`frontend/src/@aurora/components/string-list/`): a
  Signal Forms `FormValueControl<string[]>` (`value` model plus `disabled`, `readonly`, `invalid`
  inputs and a `touch` output) with a `mode: 'dialog' | 'inline'` input. Both modes reproduce the
  owner's design handoff, versioned with this change in `handoff/` (README, prototype, 9
  screenshots), including `insertPosition`, `sortable` (CDK drag and drop plus Alt+Up/Down with a
  live announcement), `alphabetical`, `bulkAdd`, `separators`, `validator` and `readonly`.
- The component never imports Transloco: every text arrives through a `translations:
  Partial<StringListTexts>` input merged over English defaults; texts with a count or a value are
  functions. The optional `validator` returns a message the consumer already translated.
- Stacked dialogs: in `dialog` mode the list dialog opens with its normal backdrop. A click on that
  backdrop closes only the list because `@spartan-ng/brain` is patched (`patches/`, owner consent
  2026-10-17): Brain's own nested-overlay check does not recognise a centred dialog stacked on
  another, so today the same click closes both.
- Search box: a clear button inside the input (same look as the list views' search), the native
  input is cleared directly after an add, and a reorder-only draft is announced in the footer.
- Generator (`packages/cli`): two new `WidgetType` values, `dialog-string-list` and
  `inline-string-list`, both emitting `<au-string-list>` with the matching `mode`, bound through
  `[formField]` and fed `translations` built from root i18n keys `StringList.*`. The widget is
  valid only on `type: array` + `arrayOptions.type: varchar`; any other declaration fails generation
  before any file is written. The component import is wired into both the standalone form and the
  embedded (dialog-mode) form.
- i18n: `StringList.*` keys in `frontend/public/i18n/{en,es}.json`.
- Automation migration: **BREAKING (internal)** `rules-engine-string-list-input` and its spec are
  deleted; the definition editor (column allowed values) and the decision-table cell (`EMAIL_LIST`,
  email validator) use `au-string-list` in `dialog` mode with no behaviour loss.
- Documentation: widget guidance in `.claude/skills/catalyst-schema/front-presentation.md`, a
  `string-list.stories.ts`, and the skill registry regenerated.
- Outside the monorepo: both values added to the `widget.type` enum of
  `aurora-json-schema/aurora-2.0.json` (separate repository, separate commit).

Architectural Artifact Gate: the two new widget types (generation contract) and the new `@aurora`
component were consented to by the owner on 2026-10-16, in session (T-275 / T-283). The new
`patches/` directory (pnpm patch of `@spartan-ng/brain`, carried to scaffolded apps by the packager)
was consented to by the owner on 2026-10-17, after the real-browser check measured the defect.

Out of scope: using the widget on the 16 existing `varchar[]` properties in `blueprint/`; changing
Spartan upstream or the vendored Helm; changing how the generated dialog-form templates are laid out.

## Capabilities

### New Capabilities

- `string-list-widget`: the `au-string-list` component contract (both modes, value semantics,
  options, texts, stacked-dialog behaviour), the `widget.type` schema values, and the automation
  consumers that replace `rules-engine-string-list-input`.

### Modified Capabilities

- `frontend-module-generator`: form-body dispatch, import wiring and fail-fast validation for the
  `dialog-string-list` and `inline-string-list` widgets.

## Business rules affected

- `BR-AUTOMATION-RULES-ENGINE-015` — mantiene. The server stays the authority on allowed values and
  `EMAIL_LIST` parameters; the migrated editor keeps the same client-side pre-checks (trimmed,
  non-empty, no duplicates, valid email through `isValidEmail`).
- `BR-AUTOMATION-RULES-ENGINE-016` — mantiene. The allowed-values editor stays disabled without the
  structure permission (`canEditStructure()`), now through `au-string-list`'s `disabled` input.

## Harness rules applicable

- `HR-BARRELS-004` COMPLY — the component is exported through `@aurora/components/string-list/index.ts`
  and the root `@aurora` barrel; generated forms and automation import it from `@aurora`.
- `HR-BARRELS-002` COMPLY — no `@bridges` barrel is touched.
- `HR-PORTS-001` COMPLY — `au-string-list` depends on nothing app- or BC-coupled (no Transloco, no
  automation code); the email validator stays in automation and is passed in as a function.
- `HR-CODEGEN-001` COMPLY — the automation files are edited in place; no parallel module.
- `HR-ARTIFACTS-001` COMPLY — the packager mirror under `packages/cli/src/templates/` is a tracked
  artifact with a CI drift gate; it is regenerated with `node scripts/packager/publish.mjs`, never
  hand-edited.

## Impact

- `frontend/src/@aurora/components/string-list/` (new), `frontend/src/@aurora/components/index.ts`.
- `frontend/public/i18n/{en,es}.json` (new `StringList` group);
  `frontend/public/i18n/automation/{en,es}.json` (obsolete `StringList*` keys removed, the invalid
  email message kept).
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/` (editor, cell, their
  specs; string-list input deleted).
- `packages/cli/src/generator/domain/{widget-type,property-filters}.ts`,
  `packages/cli/src/generator/handlers/front.handler.ts`,
  `packages/cli/src/templates/codegen/partials/{fields/string-list-field.eta,form/form-body.eta}`,
  `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/{__module_name__-form,__module_name__-form-embed}.component.ts.eta`,
  `packages/cli/test/**`, and the regenerated scaffold mirror.
- `.claude/skills/catalyst-schema/front-presentation.md`, `.claude/skills/REGISTRY.md`.
- `patches/` (new: the Brain patch and its README), `patchedDependencies` in `pnpm-workspace.yaml`,
  `pnpm-lock.yaml` and `scripts/packager/monorepo.mjs` (the patch travels to scaffolded apps).
- `/Users/carlos/Projects/aurora/aurora-json-schema/aurora-2.0.json` (external repository).
- No backend, database or GraphQL contract change.
