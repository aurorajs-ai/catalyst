> **TDD is active for the CLI implementation.** Follow red → green → refactor: write the failing test first, see it fail, then the implementation. Test runner: `pnpm --filter aurora-catalyst-cli test` (Mocha + Chai). Scope each run to the file under test where possible. Do NOT write implementation before a failing test. Task order below front-loads the loader/helper tests (group 4) so the red step precedes the code in groups 1-3 — read groups 1-4 together and drive each unit test-first.

## 1. CLI — schema model

- [x] 1.1 In `src/generator/domain/model.ts`, add a `DialogWidth` string-literal union `type DialogWidth = 'sm' | 'md' | 'lg' | 'xl' | 'full'` at ~`:51`, mirroring the existing `type DetailMode` declaration (with a short JSDoc explaining the named-token intent and the definite-width rationale).
- [x] 1.2 In `src/generator/domain/model.ts`, add an optional `dialogWidth?: DialogWidth` field to the inline `front` object on `ModuleDefinitionSchema` (`:280-324`), as a sibling of `detailMode`, `displayField`, `embedSupport`, `gender`, `icons`.

## 2. CLI — config token map

- [x] 2.1 In `src/generator/domain/config.ts`, add a `DIALOG_WIDTH` const map next to `DETAIL_MODE` (`:457-460`) mapping each token to its emitted Tailwind class: `SM: 'w-[min(92vw,28rem)]'`, `MD: 'w-[min(92vw,42rem)]'`, `LG: 'w-[min(92vw,56rem)]'`, `XL: 'w-[min(92vw,72rem)]'`, `FULL: 'w-[min(95vw,90rem)]'` (use `as const`).

## 3. CLI — dialog-width helper + barrel export

- [x] 3.1 Create `src/generator/domain/dialog-width.ts` exporting a pure `getDialogWidthClass(token: DialogWidth | undefined): string` that maps a token to its class via `DIALOG_WIDTH`, defaulting an `undefined`/unset token to the `md` class. No template/engine imports — pure function only.
- [x] 3.2 Re-export `getDialogWidthClass` through the `property-filters` barrel (`src/generator/domain/property-filters.ts:31-34`), following the existing column-width re-export pattern, so it lands in the `it.filters` namespace spread by `src/generator/engine/template-engine.ts:84-104`.

## 4. CLI — schema loader (validate / default / strip)  ← write tests in group 6 FIRST

- [x] 4.1 In `src/generator/domain/schema-loader.ts::validateFrontBlock` (`:98-118`), add an enum validation for `dialogWidth` against the five tokens alongside the existing `detailMode` enum check at `:109`; an unknown value raises a load-time error naming the offending value.
- [x] 4.2 In `addDefaults` (`:137-155`), default `dialogWidth` to `md` (`dialogWidth ?? DIALOG_WIDTH default`) next to the `detailMode` default at `:149`/`:152`.
- [x] 4.3 In `stripDefaults` (`:174-215`, block `:199-212`), strip `dialogWidth` when it equals `md` before persisting.

## 5. CLI — dialog-frame.eta wiring

- [x] 5.1 In `src/templates/codegen/partials/form/dialog-frame.eta:53-56`, replace the hard-coded `w-[min(92vw,42rem)]` segment inside `class="max-h-[90vh] w-[min(92vw,42rem)] overflow-y-auto"` with the helper output `it.filters.getDialogWidthClass(it.schema.front?.dialogWidth)`, keeping `max-h-[90vh]` and `overflow-y-auto` intact. Respect Eta whitespace rules — the class attribute is inline output, use `<%= %>` for the interpolation, no stray blank lines.
- [x] 5.2 Confirm `md` (default) emits `class="max-h-[90vh] w-[min(92vw,42rem)] overflow-y-auto"` byte-for-byte. This is NOT a zero-diff guarantee for the fleet: the template's actual prior output was `class="max-h-[90vh] overflow-y-auto sm:max-w-2xl"`, so regenerating an already-generated dialog module (other than `equipment`, hand-patched as an early preview) replaces the buggy content-driven class with this definite one — the intended dance-fix landing, not a regression.

## 6. CLI — tests (TDD: author these red before groups 1-5 code)

- [x] 6.1 Create `test/generator/domain/dialog-width.test.ts` (pure helper), modeled on `test/generator/domain/column-width.test.ts`: assert `getDialogWidthClass` returns the correct class for each of the five tokens, and returns the `md` class for `undefined`/unset.
- [x] 6.2 In `test/generator/domain/schema-loader.test.ts`, add a `describe('front.dialogWidth')` block modeled on the `describe('SPEC-15 — front.embedSupport')` precedent (`:469-500`): parse a valid token, default an unset value to `md`, strip `md` on persist, and reject an unknown token with a load-time error.
- [x] 6.3 Add a new test asserting the emitted `dialog-frame.eta` width class per token (no dialog-frame render test exists today): render/inspect the partial output for `sm`/`md`/`lg`/`xl`/`full` and assert the `<hlm-dialog-content>` class contains the mapped `w-[...]` value and preserves `max-h-[90vh]` + `overflow-y-auto`.
- [x] 6.4 Run `pnpm --filter aurora-catalyst-cli test` and `pnpm lint`; confirm green (note any pre-existing unrelated failures explicitly). Result: 1733 passing (was 1714 before this change, +19 new tests), 0 lint errors, 64 pre-existing warnings (same count as baseline, unrelated).

## 7. CLI — documentation

- [x] 7.1 In `aurora-catalyst-cli/CLAUDE.md` "Frontend module emission" section, add a `dialogWidth` note: the five tokens, the `md` default, the definite-width rationale (kills the content-driven dance), and that the attribute is inert in `view` mode.

## 8. json-schema (companion repo `aurora-json-schema`) — OUT OF SCOPE for this apply

**Left unchecked intentionally.** This apply pass is scoped to the `aurora-catalyst-cli` repo only; `aurora-json-schema` is a separate repo handled in its own change/session. Do not check these off from here.

- [ ] 8.1 In `aurora-json-schema/aurora-2.0.json`, add a `dialogWidth` property to `frontDefinition` (`:454-548`; note it is `additionalProperties: false` at `:456`, so the property MUST be declared explicitly), copying the `detailMode` enum shape (`:530-537`): `enum: ["sm","md","lg","xl","full"]`, `default: "md"`, with a description.
- [ ] 8.2 Bump the JSON-schema version and update `catalog.json` (currently stale at 1.2) per the SchemaStore convention documented in `aurora-catalyst-cli/.claude/skills/catalyst-cli/references/schema-versioning.md`. Publish is a separate SchemaStore step — track it, do not assume it lands with this repo's merge.
- [ ] 8.3 Add an example YAML under `aurora-json-schema/test/` exercising `front.dialogWidth` (e.g. a `detailMode: dialog` module with `dialogWidth: lg`) so the schema's own test suite covers the new enum.

## 9. Monorepo (consuming repo `aurora-catalyst`) — rollout note

**Left unchecked intentionally.** The prose is correct and finalized (see the corrected paragraph below), but "document this in the archive memo" is an archive-phase action — `archive-memo.md` does not exist until `/opsx:archive` runs. Carry this note forward to that phase.

- [ ] 9.1 No FORCED manual sweep. The ~27 already-generated dialog modules keep their existing `sm:max-w-2xl` class (content-driven, dancing) until next regenerated; because the default `md` resolves to `w-[min(92vw,42rem)]`, regenerating any of them replaces the buggy literal — the diff IS the bug fix landing, adopted organically whenever a module is next regenerated for any reason. `equipment` is the sole exception: already hand-patched to the `md` class as an early preview, so it alone sees zero diff. Modules opt into a width other than `md` only by declaring `front.dialogWidth` in their `*.aurora.yaml` and running `catalyst generate front module`. Document this in the archive memo.

## 10. Validation

- [x] 10.1 Ran `openspec validate add-configurable-dialog-width --strict` → `Change 'add-configurable-dialog-width' is valid`.
