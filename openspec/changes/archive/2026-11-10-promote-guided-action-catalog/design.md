## Context

See proposal.md (Why, Architectural artifacts) for motivation. The current state that shapes the
approach:

- The manual compile (`scripts/manual/compile.ts`, mirrored into
  `packages/cli/src/templates/monorepo/scripts/manual/` by the packager) reads
  `join(manualDir, 'actions.yaml')` (~691) per BC, validates it with `readActions` (~518-604:
  `ACTION_FIELDS = id, route, kind, tourId, label`, unknown keys rejected, route checked against the
  navigation tree, one label per manual language, `tourId` checked in every language) and attaches the
  resolved actions to every chapter whose route matches. Languages come from the chapter sources, so a
  BC without `blueprint/<bc>/manual/<lang>/` publishes no action.
- The compiled action type is `ManualAction` (compile.ts ~42-51), mirrored by hand in
  `backend/src/@aurora/modules/manual/domain/manual.types.ts` (`ManualActionRecord`). The JSON files are
  the contract; the backend does not import the script.
- The CLI writes BC-level shared files through `CodeWriter`
  (`packages/cli/src/generator/engine/code-writer/code-writer.ts`), which classifies patchers into
  FULL-REWRITE and REQUIRED-APPEND by the consequence of a missing entry and honours the extension-aware
  `ignored file` sentinel. `front.handler.ts::addReferences` (~443-500) runs the frontend patchers;
  `generateFrontNavigation` writes the url `/<bc>/<module>` (~957).
- The packager copies `blueprint/<bc>/manual/` verbatim into
  `packages/cli/src/templates/backend/manual/<bc>/` plus the `SIDECAR_ROOT_FILES` (`processes.yaml`,
  `CONTEXT.md`) at its root; the installer (`render-project.ts` `SIDECARS`, `rootFiles`) copies those root
  files back to `blueprint/<bc>/`. The mirror is guarded by `cli-template-drift-check.yml`, whose `paths:`
  list the source globs (`drift-check-paths.test.mjs` pins them).
- Measured catalog state (2026-11-10): 14 files, 49 entries, 37 of kind `create`. Every `create` entry
  of a `view`-mode module carries `tourId: general.form`; every one of a `dialog`-mode module omits it.
  Six `create` ids differ from `create-<module>`: `create-state-transition`
  (`/automation/state-machine-transition`), `create-campaign` (`/production-planning/production-order-header`),
  `create-fiscal-position` (`/fiscal/position`), `create-oauth-application` / `create-oauth-client` /
  `create-oauth-scope` (`/o-auth/*`).
- `excludedOperations` accepts layer-qualified entries; `iam/account` excludes `create` only from
  `rest` and still has a creation form. `isOperationExcluded(schema, 'create', 'ui')`
  (`property-filters.ts` ~1050) is the predicate the frontend templates already use.

## Goals / Non-Goals

**Goals:**

- One place, one role per BC piece, and one code path that reads the catalog.
- A generated base that never fights hand polishing.
- `prefill` derived from one declaration (the module YAML), available on the compiled action for T-371.

**Non-Goals:**

- Consuming `prefill` (backend allow-list, `AssistedFormService`, form registration): T-371.
- Deriving or derogating `BR-TOOLS-ASSISTANT-USAGE-002`: T-371.
- Linking process steps to action ids.
- Generating `open`, `update` or `delete` actions; cleaning up entries of deleted modules.
- An override for custom screens without a module YAML (they get `prefill: []`).
- Exposing `prefill` through GraphQL or the frontend types.
- Any compile guard for a catalog left at the old path (no project-owned legacy catalog exists in the
  installed projects; YAGNI).

## Decisions

### D1. The catalog moves to `blueprint/<bc>/actions.yaml` and travels as a sidecar root file

The compile reads `join(boundedContextsDir, bc, 'actions.yaml')`. `SIDECAR_ROOT_FILES` gains
`actions.yaml`, so the drift-check `paths:` (built from `SIDECAR_ROOT_FILE_GLOBS`) and the installer's
`rootFiles` must list it too; the mirror file keeps its location
(`templates/backend/manual/<bc>/actions.yaml`) and only changes role. Installed projects get the move of
package-owned catalogs from the `catalyst upgrade` three-way merge (unmodified file: moved; modified:
a visible modify/delete conflict).

*Alternative considered:* keep the file under `manual/` and only document it. Rejected with the user:
the place tells every reader it belongs to the manual, which is what caused the T-371 confusion.

### D2. Append-only generation ("option A, append by id"), with the route as a second key

`CodeWriter.appendCreateGuidedAction` runs in `front.handler.ts::addReferences` after the navigation
patchers. It loads the catalog with the `yaml` package's Document API (`parseDocument`), appends one map
node to the root sequence and writes `doc.toString()`, so existing comments, blank lines and flow
mappings survive. It writes nothing when an entry already covers the action.

"Already covers" means: an entry with id `create-<module>` OR an entry of kind `create` with route
`/<bc>/<module>`. The user decided "append by id"; the route key is added because six existing
`create` entries do not use the canonical id (see Context). With the id alone, the first regeneration
of `production-order-header` would append `create-production-order-header` next to `create-campaign`:
two buttons for the same form, and a hand rename of a generated id would be undone by the next run,
which contradicts acceptance criterion 2 ("regenerar no pisa lo que se pulió a mano"). The compile
already rejects a duplicate id across the manual, so the id check alone is still needed.

No module lock entry and no `.origin`: the file is not rendered by a template. The patcher honours the
`ignored file` sentinel as an opt-out target (FULL-REWRITE class by consequence: a missing action breaks
no module) and is counted in the run's in-place mutation summary like the other patchers.

*Alternatives considered:* (B) regenerate the whole file and merge through the lock and `.origin`:
every polished label would surface as an `.origin` on every run; rejected. (C) a separate generated file
plus a hand file merged by the compile: two files per BC for one concept; rejected. (D) id-only key, as
first decided: rejected for the measured duplicates above. The user confirmed the route key on
2026-11-10.

### D3. Generation conditions read declarations only

The patcher appends only when (a) the front generation runs (the module has a frontend), (b)
`!isOperationExcluded(schema, 'create', 'ui')`, the same predicate the form templates use, so a
`rest`-only exclusion (`iam/account`) still gets its action, (c) at least one language directory exists
under `blueprint/<bc>/manual/` (directories other than `media`, the compile's `listLanguages` rule), and
(d) no entry covers the action (D2). The blueprint root is `process.cwd()/blueprint`, as
`validateGridElementsManagerTargets` already resolves it.

### D4. Shape of the generated entry

`id: create-<module>`, `route: /<bc>/<module>`, `kind: create`, `tourId: general.form` and a `label`
map with one key per manual language directory. Two refinements of the decided shape, both read from
declarations:

- `tourId` is omitted when `front.detailMode: dialog`. The `catalyst-user-manual` skill already requires
  it ("a create action on a list that opens its form in a dialog takes no `tourId`"), and all 14 existing
  dialog-mode `create` entries omit it: with a tour the walk-through would start over the list behind
  the dialog.
- Label placeholder: `es` → `Crear <module>`, `en` and any other language → `Create <module>`. The text
  is provisional by design; English is the neutral default of technical artifacts for a language the
  generator has no verb for.

Entry order: appended at the end of the root sequence; a person may reorder freely.

### D5. `prefill` is computed by the compile and always present

`readActions` receives the module-YAML reader. For each action of kind `create`, the route
`/<seg1>/<seg2>` maps to `blueprint/<seg1>/<seg2>.module.yaml` (route segments, not the BC that declares the
action). The list is the `aggregateProperties` in declaration order where the module has
`hasAssistant === true`, the property `type` is `enum` or `boolean`, `readOnly !== true` and
`hasAssistant !== false`. Strict literal comparisons: the CLI load validates the literal booleans; the
compile does not re-validate them.

`ManualAction` and `ManualActionRecord` gain `prefill: string[]`, required, `[]` for `open` actions,
modules without the flag and routes without a module YAML. One empty case means T-371's consumers never
branch on "absent vs empty".

`password` and `encrypted` are excluded by construction (they are never `enum` or `boolean`); a compile
test pins the invariant so a future type rule cannot let them in silently.

*Alternative considered:* a `prefill` key in the catalog with a generated default. Rejected with the user
(T-371 comment, 2026-11-10): the same fact declared twice; a new enum would need a catalog edit.

### D6. `hasAssistant` in the module schema

`ModuleDefinitionSchema` gains `hasAssistant?: boolean` next to `hasCustomFields` (optional, not in the
required list of `validateSchema()`); `schema-loader.ts` fails the load when it is present and not a
literal boolean. The property gains `hasAssistant?: boolean`, validated in
`validateAndNormalizePropertyFlags` like `readOnly`/`createOnly` (literal boolean, error naming module and
property). Nothing is emitted from either flag in this change.

Sheets: the round-trip carries `hasTenant`/`hasAuditing` but not `hasCustomFields`, and a pull merges the
existing YAML (`sheet-to-yaml.ts` ~100-160, `{ ...existing }` in `mergeProperties`), so keys without a
column survive. The flag follows `hasCustomFields`: no sheet column, and a `sheet-to-yaml` test pins that
both the module and the property flag survive a pull.

### D7. Mirrors are regenerated, never hand-edited

Every file under `packages/cli/src/templates/{backend,frontend,monorepo}` that mirrors a touched source
(compile script and test, skill, command, README, glossary, `CLAUDE.md`, the 13 package-owned catalogs)
is produced by `node scripts/packager/publish.mjs`. `.claude/skills/REGISTRY.md` is regenerated by the
`catalyst-update-skill-registry` skill.

### D8. Test strategy and runners (TDD active)

Hand-written logic is sequenced test-first (red → green → refactor):

| Unit | Test file | Runner |
| --- | --- | --- |
| `hasAssistant` parse and validation | `packages/cli/test/generator/domain/schema-loader.test.ts` | `pnpm cli:test` (scope: `pnpm --dir packages/cli exec mocha --forbid-only <file>`) |
| `appendCreateGuidedAction` (conditions, shape, idempotency, comments, sentinel, file creation) | new `packages/cli/test/generator/engine/code-writer/code-writer-guided-actions.test.ts` | `pnpm cli:test` |
| Installer `rootFiles` | `packages/cli/test/generator/handlers/render-project.test.ts` | `pnpm cli:test` |
| Sheets pull preserves the flag | `packages/cli/test/sheets/sync/sheet-to-yaml.test.ts` | `pnpm cli:test` |
| Compile path and `prefill` | `scripts/manual/compile.test.ts` | `pnpm test:manual` |
| Sidecar and drift paths | `scripts/packager/manual-sidecar-mirror.test.mjs`, `drift-check-paths.test.mjs` | `pnpm test:packager` |

Each test must fail if the logic it covers is broken (for example: removing the route check makes the
"renamed entry is not duplicated" test fail; dropping the `readOnly` filter makes the read-only test
fail).

### D9. Harness rules

HR-ARTIFACTS-001: the sidecar stays a tracked mirror under the existing drift gate, and the gate's
`paths:` gain `blueprint/*/actions.yaml` (via `SIDECAR_ROOT_FILE_GLOBS`). HR-PORTS-001 and HR-BARRELS-005:
`manual.types.ts` only gains a field, no import.

## Risks / Trade-offs

- [The route key of D2 refines the first id-only decision] → confirmed by the user on 2026-11-10;
  reverting to id-only is deleting one condition and one test.
- [A deleted module leaves an entry and the compile fails on its route] → accepted (golden rule 2):
  the failure names the action and the route, and the fix is deleting one entry.
- [Provisional labels reach the palette if nobody polishes them] → visible in the palette and in review;
  the skill tells the author to polish them.
- [`prefill` has no consumer yet] → it is a required field on an internal JSON contract; T-371 is already
  planned and depends on this change.
- [Mirror drift after the move] → the drift gate fails the pull request until `publish.mjs` runs.

## Migration Plan

1. `git mv blueprint/<bc>/manual/actions.yaml blueprint/<bc>/actions.yaml` for the 14 BCs.
2. Land the compile, packager, installer and CLI changes; run `node scripts/packager/publish.mjs`.
3. Installed projects: `catalyst upgrade` moves package-owned catalogs through the merge.

Rollback: revert the pull request; generated entries already appended are ordinary hand entries.
