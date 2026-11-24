> TDD IS ACTIVE for this change (red → green → refactor, `superpowers:test-driven-development`):
> for the schema flag, the CLI generator patcher and the compile `prefill` computation, write the
> FAILING test first, see it fail, then implement. Runners: `pnpm cli:test` for `packages/cli`
> (scope a single file with `pnpm --dir packages/cli exec mocha --forbid-only <file>`),
> `pnpm test:manual` for `scripts/manual/`, `pnpm test:packager` for `scripts/packager/`.
> Mirrors under `packages/cli/src/templates/{backend,frontend,monorepo}` are never edited by hand:
> `node scripts/packager/publish.mjs` regenerates them (task 6.1).

## 1. Move the catalog to `blueprint/<bc>/actions.yaml`

- [x] 1.1 Write failing tests in `scripts/manual/compile.test.ts`: the fixtures at
      `blueprint/alpha/manual/actions.yaml` (~683) and `blueprint/beta/manual/actions.yaml` (~794) move to
      `blueprint/<bc>/actions.yaml`, and a test proves a catalog at the new path reaches the compiled
      chapter; verify `pnpm test:manual` fails on the old read path
- [x] 1.2 Make `scripts/manual/compile.ts` read `join(boundedContextsDir, bc, 'actions.yaml')` (~691) and
      update the doc comment of `readActions` (~522); verify `pnpm test:manual` passes
- [x] 1.3 `git mv` the 14 catalogs (`automation`, `business-partner-portal`, `common`, `dashboard`,
      `fiscal`, `hub`, `iam`, `northwind`, `o-auth`, `production-planning`, `queue-manager`, `reporting`,
      `sap-integration`, `tools`) from `blueprint/<bc>/manual/actions.yaml` to `blueprint/<bc>/actions.yaml`;
      verify `pnpm manual:compile` passes and `fd actions.yaml blueprint` lists only the new paths
- [x] 1.4 Write failing tests in `scripts/packager/manual-sidecar-mirror.test.mjs` and
      `drift-check-paths.test.mjs` expecting `actions.yaml` among the sidecar root files and
      `blueprint/*/actions.yaml` in the drift-check `paths:`; then add `actions.yaml` to
      `SIDECAR_ROOT_FILES` in `scripts/packager/lib/manual-sidecar.mjs` (and its doc comment) and
      `blueprint/*/actions.yaml` to `.github/workflows/cli-template-drift-check.yml`; verify
      `pnpm test:packager` passes
- [x] 1.5 Write a failing test in `packages/cli/test/generator/handlers/render-project.test.ts`: a
      sidecar `actions.yaml` lands in `blueprint/<bc>/actions.yaml`, not under `manual/`; then add
      `actions.yaml` to the manual sidecar `rootFiles` in
      `packages/cli/src/generator/handlers/render-project.ts` (~53); verify the scoped test passes

## 2. `hasAssistant` in the module schema

- [x] 2.1 Write failing tests in `packages/cli/test/generator/domain/schema-loader.test.ts`: a module
      without the flag loads (reads as `false`); module-level and property-level `hasAssistant: true`
      and `false` load; a non-boolean value at either level fails the load naming the module (and the
      property); verify they fail
- [x] 2.2 Add `hasAssistant?: boolean` to the module schema next to `hasCustomFields` in
      `packages/cli/src/generator/domain/model.ts` and to the property type; validate the module flag
      in `schema-loader.ts` and the property flag in `validateAndNormalizePropertyFlags`; verify the
      scoped tests pass
- [x] 2.3 Write a test in `packages/cli/test/sheets/sync/sheet-to-yaml.test.ts` proving a pull keeps
      the module-level and a property-level `hasAssistant` of the existing YAML (no sheet column, design
      D6); verify it passes, and that it fails if the existing-YAML merge is bypassed

## 3. The CLI seeds the creation action

- [x] 3.1 Write failing tests in a new
      `packages/cli/test/generator/engine/code-writer/code-writer-guided-actions.test.ts` covering every
      scenario of "Generating a frontend module seeds its creation action in the bounded context
      catalog": appended entry shape (`view` with `tourId: general.form`, `dialog` without), one label per
      manual language (`es` → `Crear <module>`, `en` and others → `Create <module>`), file created when
      missing, no write when an entry with the id exists, no write when a `create` entry for the route
      exists under another id, comments and formatting preserved, `create` excluded for every layer or
      for `ui` → nothing, excluded only for `rest` → appended, BC without manual language directory →
      no file, `# ignored file` marker → byte-identical file and reported skip, a no-op run writes
      nothing; verify they fail
- [x] 3.2 Implement `CodeWriter.appendCreateGuidedAction` in
      `packages/cli/src/generator/engine/code-writer/code-writer.ts` with the `yaml` Document API
      (`parseDocument`, append to the root sequence, `toString`), the sentinel as an opt-out target and
      the in-place mutation tracking; update the class doc tables (FULL-REWRITE list); verify the scoped
      tests pass
- [x] 3.3 Call it from `front.handler.ts::addReferences` through `safeCodeWriterRun`, passing the blueprint
      root (`process.cwd()/blueprint`), `detailMode` and `excludedOperations`; add one handler-level test
      that a front generation in a sandbox with a manual creates the entry; verify `pnpm cli:test` passes
      in full

## 4. The compile computes `prefill`

- [x] 4.1 Write failing tests in `scripts/manual/compile.test.ts` for every scenario of "A compiled
      creation action carries the fields the assistant may fill": `enum` and `boolean` listed in
      declaration order, `varchar` not listed, `hasAssistant: false` and `readOnly: true` excluded, module
      without the flag → `[]`, `open` action → `[]`, `create` route without module YAML → `[]`,
      `password` and `encrypted` never listed, a new enum appears without touching the catalog, and a
      `prefill` key in the catalog still fails as an unknown key; verify they fail
- [x] 4.2 Implement the computation in `scripts/manual/compile.ts` (route `/<seg1>/<seg2>` →
      `blueprint/<seg1>/<seg2>.module.yaml`) and add `prefill: string[]` to `ManualAction`; keep
      `ACTION_FIELDS` unchanged; verify `pnpm test:manual` passes
- [x] 4.3 Add `prefill: string[]` to `ManualActionRecord` in
      `backend/src/@aurora/modules/manual/domain/manual.types.ts` with a one-line comment (computed by the
      compile from the module YAML; empty when nothing is fillable); verify
      `pnpm --filter aurora-back test src/@aurora/modules/manual/` passes and `pnpm manual:compile`
      writes `prefill` on every action of `manual-index.es.json`

## 5. Documentation

- [x] 5.1 Root `CLAUDE.md`, "Bounded Context Documentation": define the three pieces of a BC with one
      role each (`<module>.module.yaml`, `processes.yaml`, `actions.yaml`), that a process is composed of
      actions, and that the step → action link is not built; verify by reading the section
- [x] 5.2 `.claude/skills/catalyst-user-manual/SKILL.md`: new path in the description and in "Guided
      actions", what the CLI generates and when (append-only, route or id already covered, dialog mode
      without tour, provisional labels to polish), `prefill` computed by the compile from `hasAssistant`
      (replace "a later change adds them"), the stage table row of `/manual:write`; verify
      `rg -n "manual/actions" .claude/skills` returns nothing
- [x] 5.3 `.claude/skills/catalyst-schema/SKILL.md`: a `hasAssistant` pattern (module opt-in, property
      `false` to exclude, `readOnly` excluded, `password`/`encrypted` never fillable, per-module decision
      per golden rule 1, no sheet column); `.claude/skills/catalyst-cli/SKILL.md`: add
      `blueprint/<bc>/actions.yaml` to the BC-level files a regeneration touches with no `.origin` (it only
      appends); verify by reading both sections
- [x] 5.4 `.claude/commands/manual/write.md` (~67-68), `frontend/src/@aurora/modules/command-palette/README.md`
      (~13) and the glossary line of `blueprint/tools/business-rules/assistant-usage.md` (~37, glossary only,
      no rule statement) point at `blueprint/<bc>/actions.yaml`; verify
      `rg -n "manual/actions" -g '!openspec/**' -g '!.backlog/**' -g '!packages/cli/src/templates/**'`
      returns nothing
- [x] 5.5 Invoke the `catalyst-update-skill-registry` skill to regenerate `.claude/skills/REGISTRY.md`
      after the skill edits; verify the registry diff only reflects those edits

## 6. Mirrors and integration

- [x] 6.1 Run `node scripts/packager/publish.mjs`; verify
      `git status --porcelain -- packages/cli/src/templates/{backend,frontend,monorepo}` shows only the
      expected mirror changes (compile script and test, skill, command, README, glossary, `CLAUDE.md`)
      and that a second run changes nothing
- [x] 6.2 Run `pnpm cli:test`, `pnpm test:manual`, `pnpm test:packager`, `pnpm manual:compile`,
      `pnpm processes:validate` and `pnpm br:validate`; verify all pass
- [x] 6.3 Run Prettier on the touched files of each workspace and the barrels lint on the diff; verify
      both pass
- [x] 6.4 Review processes with `/processes:check` and rules with `/business-rules:check` over the
      branch; record the outcome in T-379 criterion 5 (expected: processes "sin cambios"; rules "sin
      cambios", only the glossary path of `assistant-usage.md` changed)

## 7. Verification gates

- [x] 7.1 SPEC CONFORMITY (fresh context, NOT the implementer, read-only verifier: Read/Grep/Glob plus
      Bash for scoped tests, never edits code): walk every requirement and scenario of the four delta
      specs (`tools-assistant-guided-actions`, `in-app-user-manual`, `module-generation-cli`,
      `bc-package-manifest`) and classify each as implemented, partial or missing with file:line and the
      covering test; checked boxes here are not evidence; any partial or missing item goes back to
      implementation before 7.2
- [x] 7.2 FINAL VERIFICATION (fresh context, NOT the implementer): `judgment-day` with two blind judges
      over the change's diff → the orchestrator verifies every severe finding against the code → fix →
      one scoped re-judge; plus `/code-review high` because the diff touches `packages/`; the judges
      check test quality ("would this test fail if the logic broke?") and that T-379's five acceptance
      criteria are met with evidence
