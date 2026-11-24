## Why

The YAML schema declares `webComponent` as the namespace for the visual control
that renders a property in detail/list views (`type`, `group`, `tab`, `displayFields`,
`detailSort`, `isDetailHidden`, `listSort`, `isListHidden`, `className`).

This naming is technically incorrect: a "Web Component" is a W3C standard
(Custom Elements + Shadow DOM + HTML Templates). The values rendered by Aurora
are **Angular components** (`@Component` decorators, dependency injection,
signal inputs/outputs), not Web Components.

The mis-naming is heritage from earlier versions and has propagated through
~50 files (17 YAMLs in `aurora-catalyst/blueprint/`, 14 CLI source files, 9 eta
templates, the `aurora-1.4.json` schema, `CLAUDE.md`, `ROADMAP.md`, the
`catalyst-form-composer-auditor` skill, and several archived OpenSpec changes).
Renaming earlier prevents the new SPEC-12 (tabs/groups) from cementing the
wrong term in fresh requirements (`webComponent.tab`, `webComponent.detailSort`).

`widget` is chosen over alternatives (`component`, `uiComponent`, `control`,
`field`, `input`) because it is:

- Tech-stack neutral (works equally if the frontend ports to React/Vue/Solid)
- Free of collisions with Angular `@Component`, NestJS `@Injectable`, GraphQL
  field, ReactiveForms `FormControl`, Angular `input()` API, or HTML `<input>`
- Concise (6 chars; 9 fewer than `webComponent`)
- A classical UI/UX term for "reusable visual control" (Smalltalk → Mac
  Toolbox → jQuery UI → many others)

## What Changes

- **BREAKING**: Rename the YAML namespace `webComponent` to `widget` across the
  entire project. Hard cutover — no alias, no deprecation period. YAMLs that
  still declare `webComponent` will fail to load with a descriptive error.
- **Sub-keys are NOT renamed** (decision Hilo C, explore mode): `type`,
  `group`, `tab`, `detailSort`, `isDetailHidden`, `listSort`, `isListHidden`,
  `displayFields`, `className` keep their current names. The `is`/`has` prefix
  for booleans carries type information in YAML (where TypeScript types are
  invisible) and matches the schema's existing convention (`isI18n`,
  `isDenormalized`).
- **JSON Schema** (`aurora-json-schema/aurora-1.4.json`): rename
  `webComponent` property and `webComponentDefinition` → `widget` /
  `widgetDefinition`. Decision pending in design: bump to `aurora-1.5.json`
  (additive convention) or in-place 1.4 update (acceptable since `aurora-1.4`
  hasn't been consumed by external projects yet).
- **TypeScript model** (`src/generator/domain/model.ts`): rename interface
  `PropertyWebComponent` → `PropertyWidget` and the field
  `Property.webComponent?` → `Property.widget?`.
- **Helpers / mappers / filters / predicates / validators** (CLI source):
  every read of `property.webComponent` → `property.widget`.
- **Eta templates** (form-body.eta, 5 relationship partials, form / detail /
  list / resolver components): same field rename.
- **YAMLs in `aurora-catalyst/blueprint/`** (17 files): `webComponent:` →
  `widget:` across all properties.
- **Docs**: `CLAUDE.md`, `ROADMAP.md`, the active spec
  (`openspec/specs/frontend-module-generator/spec.md`), and the skill
  `catalyst-form-composer-auditor` (in `aurora-catalyst/frontend/.claude/skills/`)
  — all updated to use the new term.
- **Archived OpenSpec changes** (`openspec/changes/archive/...`): NOT touched.
  They are historical snapshots of decisions taken at the time. The rename is
  documented in this new change; archived changes keep their original wording.

## Capabilities

### New Capabilities
<!-- None — frontend-module-generator already covers the schema/template surface. -->

### Modified Capabilities
- `frontend-module-generator`: every requirement that mentions `webComponent`
  is renamed to `widget`. The semantic contract (which `widget.type` values
  exist, how `widget.group` drives form-body grouping, etc.) is unchanged.
  Only the namespace name moves.

## Impact

- **CLI source affected**: `src/generator/domain/model.ts`,
  `property-mappers.ts`, `property-filters.ts`, `property-predicates.ts`,
  `property-validators.ts`; `src/sheets/domain/types.ts`;
  `src/generator/handlers/front.handler.ts`; ~9 eta templates.
- **Schema affected**: `aurora-json-schema/aurora-1.4.json` (or new 1.5 — see
  design.md).
- **External YAMLs**: 17 files in `aurora-catalyst/blueprint/`. All updated in
  the same commit as the CLI source change to avoid a broken intermediate
  state.
- **Aurora runtime (NOT generated)**: the
  `catalyst-form-composer-auditor` skill in
  `aurora-catalyst/frontend/.claude/skills/` is updated. No code change in
  the runtime library.
- **Downstream**: any project consuming `aurora-1.4.json` schema (e.g. an
  external aurora-catalyst-installation referenced via Git) needs to update
  its YAMLs on next `aurora load`. The error message points to the rename
  with the suggested fix. Confirmed scope today is the monorepo — no
  external consumers signaled.
- **Zero runtime behavior change**: generated code is byte-identical for
  modules that update their YAMLs. The rename is purely lexical.
- **Unblocks**: SPEC-12 (tabs / groups) and any future change that touches
  `widget.*` keys, which can be authored with the correct naming from line 1.
