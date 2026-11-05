## 0. Gate

- [x] 0.1 Get the explicit consent of the owner for the two new framework ports (`CommandPaletteNavigation`, `CommandPaletteAssistant`), the new `@aurora/modules/command-palette` module and the move of the guided-action runner from `tools` to `@aurora/modules/manual` (design D1, D6, D7, D8, D10, Architectural Artifact Gate), and record it in the notes of T-370; without it, stop before implementation

## 1. Guided actions in the compiled index (D4)

- [ ] 1.1 Write failing tests in `scripts/manual/compile.test.ts`: an index entry carries the actions whose route is the chapter's route, resolved to the language of the output (`create-key-value` with "Create a key-value" in `manual-index.en.json`); a chapter without a declaration, and a general chapter, carry an empty list; verify they fail with `pnpm test:manual`
- [ ] 1.2 Add `actions: ManualAction[]` to `ManualIndexEntry` in `scripts/manual/compile.ts` and fill it with the same filtered list the sections get; verify the tests of 1.1 pass

## 2. Backend `manualIndex` carries the actions (D4)

- [ ] 2.1 Write failing tests in `manual-find-index.handler.spec.ts` (a readable chapter returns its actions without their `permission`, a forbidden chapter returns none) and in `manual-graphql-schema.spec.ts` (`ManualIndexChapter.actions: [ManualIndexAction!]!` with `id`, `route`, `kind`, `label`, `tourId`); verify they fail with `pnpm --filter aurora-back test src/@aurora/modules/manual`
- [ ] 2.2 Add `actions` to `ManualIndexRecord` (`manual.types.ts`), map it in `ManualFindIndexHandler`, add `ManualIndexAction` and the field to `manual.graphql`; verify the tests of 2.1 pass
- [ ] 2.3 Regenerate the GraphQL types with `pnpm back:graphql:types` and `pnpm front:graphql:types`; verify `ManualIndexAction` exists in `frontend/src/app/aurora.types.ts` and the backend compiles

## 3. Frontend catalog and framework runner (D4, D8)

- [ ] 3.1 Write failing tests in `manual.service.spec.ts`: `actions` lists every action of the index in reading order, `actionsForChapter(id)` returns those of one chapter and an empty list for an unknown id; verify they fail with `pnpm --filter aurora-front test --include src/@aurora/modules/manual --watch=false`
- [ ] 3.2 Select `actions` in `manualIndexQuery`, export the `ManualIndexAction` type, add `actions` and `actionsForChapter` to `ManualService`; verify the tests of 3.1 pass
- [ ] 3.3 Write failing tests in `frontend/src/@aurora/modules/manual/guided-action-runner.service.spec.ts`, moving the cases of `tools-guided-action-runner.service.spec.ts`: navigation (same URL counts as arrived), `create` clicks the main action, a tour starts only with `withTour` and calls `onTourCompleted` on completion, `run` resolves `true` on arrival and `false` on a refused navigation, and the runner sends no mutation at all; verify they fail
- [ ] 3.4 Implement `GuidedActionRunner` in `@aurora/modules/manual` (exported from its barrel) with the `@rule BR-TOOLS-ASSISTANT-USAGE-002` JSDoc citation on `run` and on the creation step; verify the tests of 3.3 pass
- [ ] 3.5 Write failing tests in `tools-assistant.service.spec.ts`: `runAction` calls the framework runner with the mapped action, sends the opened report only when `run` resolves `true`, sends the tour-completed report through `onTourCompleted`, and sends no other mutation; verify they fail with `pnpm --filter aurora-front test --include src/app/domains/admin/apps/tools/assistant --watch=false`
- [ ] 3.6 Make `ToolsAssistantService.runAction` use `GuidedActionRunner` and own both reports (BR-TOOLS-ASSISTANT-USAGE-002 case 11, cite the rule in its JSDoc); delete `tools-guided-action-runner.service.ts` and its spec, and update the assistant barrel; verify the tests of 3.5 and the chat spec pass and `grep -rn "ToolsGuidedActionRunner" frontend/src` returns nothing
- [ ] 3.7 Repoint the "Implementa" and "Tests" references of BR-TOOLS-ASSISTANT-USAGE-002 in `cliter/tools/business-rules/assistant-usage.md` to the runner in `@aurora/modules/manual` and to the report in `tools-assistant.service.ts`, following `.claude/skills/business-rules-guard/SKILL.md`; verify `pnpm br:generate` and `pnpm br:validate` report no warning

## 4. Palette core: matcher and ports (D1, D3, D6, D7)

- [ ] 4.1 Create `frontend/src/@aurora/modules/command-palette/` with its barrel and the alias `@aurora/modules/command-palette` in `frontend/tsconfig.json` (HR-BARRELS-005); verify a test file imports from the alias and compiles
- [ ] 4.2 Write failing tests for `normalizeForMatch` and the every-word match: "configuracion" matches "Configuración", case is ignored, "crear clave" matches "Crear una clave-valor" and not "Crear una cuenta", blank text matches nothing; verify they fail
- [ ] 4.3 Implement the matcher; verify the tests of 4.2 pass
- [ ] 4.4 Declare the abstract ports `CommandPaletteNavigation` (`entries`) and `CommandPaletteAssistant` (`isAvailable`, `ask`) and `CommandPaletteService` (`isOpen`, `open`, `close`, `toggle`), with a spec for the service's state transitions written first and seen failing; verify the spec passes

## 5. Shared navigation tree and its adapter (D6)

- [ ] 5.1 Write failing tests in `layout/sidebar/navigation-tree.service.spec.ts`: titles translated and re-translated on language change, permission-gated entries hidden until permissions load, groups kept only with a permitted child (the cases `AppSidebar` covers today); verify they fail
- [ ] 5.2 Extract `NavigationTreeService` from `AppSidebar` and make the sidebar read it; verify the tests of 5.1 and the existing sidebar specs pass
- [ ] 5.3 Write failing tests for `SidebarCommandPaletteNavigation`: it flattens `navMain` and `projects` into leaf entries with the group titles as `context`, a group with children contributes only its children, `navSecondary` is not listed, and a filtered-out item is absent; verify they fail
- [ ] 5.4 Implement the adapter and bind `{ provide: CommandPaletteNavigation, useClass: SidebarCommandPaletteNavigation }` in `frontend/src/app/aurora.provider.ts` (HR-PORTS-001); verify the tests of 5.3 and `aurora.provider.spec.ts` pass

## 6. Assistant adapter and its manifest binding (D7)

- [ ] 6.1 Write a failing test for `ToolsCommandPaletteAssistant`: `isAvailable` follows `ToolsAssistantService.isAvailable`, `ask(text)` opens the chat and asks the text; verify it fails
- [ ] 6.2 Implement the adapter in its own file `apps/tools/assistant/tools-command-palette-assistant.ts`; verify the test of 6.1 passes
- [ ] 6.3 Write a failing test in `packages/cli/test/generator/domain/package-manifest-catalog.test.ts` asserting that the frontend port providers render `{ provide: CommandPaletteAssistant, useClass: ToolsCommandPaletteAssistant }` with the adapter imported from its own file; verify it fails with `pnpm cli:test`. Then add the binding to `frontend.bindings` of `cliter/packages/tools.yaml` and edit the monorepo's generated `frontend/src/app/aurora-port.providers.ts` to match the render (HR-CODEGEN-001); verify `pnpm cli:test` passes
- [ ] 6.4 Measure the initial bundle of `pnpm --filter aurora-front build` before and after the binding; record the delta in the notes of T-370, and if it is material, defer the service behind a dynamic import in the adapter (design Risks) and measure again

## 7. Palette component and header trigger (D1, D2, D5, D9, D11)

- [ ] 7.1 Write failing tests for `CommandPalette`: groups in the order "Actions", "Go to", "Manual" with empty groups hidden; the assistant row last, only with non-blank text, a bound port and `isAvailable()` true; "On this screen" with the chapter (longest prefix, e.g. `/iam/account/edit/<id>`) and its actions on an empty box, replaced while typing and shown again when emptied; the manual search sent with `isFailureLogged: false`, debounced, latest wins, nothing sent for blank text; verify they fail with `pnpm --filter aurora-front test --include src/@aurora/modules/command-palette --watch=false`
- [ ] 7.2 Write failing tests for choosing a row: an action closes the palette and calls `GuidedActionRunner.run` without a tour; a "Go to" entry navigates to its URL; a manual result calls `ManualHelpService.openHelp(chapterId, sectionId)`; the "On this screen" chapter calls `openHelp(chapterId)`; the assistant row calls `CommandPaletteAssistant.ask(text)`; verify they fail
- [ ] 7.3 Write failing tests for the shortcut: `Cmd+K` toggles the palette on macOS and `Ctrl+K` on other systems, the browser default is prevented, and the search box is focused on open; verify they fail
- [ ] 7.4 Implement `CommandPalette` with `hlm-command-dialog` (skill `frontend/.claude/skills/spartan/SKILL.md`), the shortcut in `host: {}` (no `@HostListener`), and mount it once in `AdminLayout`; verify the tests of 7.1-7.3 pass
- [ ] 7.5 Write a failing test in `site-header.spec.ts`: the trigger is rendered immediately before the help action, shows `⌘ K` on macOS and `Ctrl K` elsewhere, and opens the palette; verify it fails
- [ ] 7.6 Implement `CommandPaletteTrigger` and place it in `site-header.ts`; verify the test of 7.5 passes
- [ ] 7.7 Add the `command-palette` i18n scope (`frontend/public/i18n/command-palette/es.json` and `en.json`) with the keys of design D11, loaded like the `manual` scope (skill `transloco-i18n`); verify the palette and the trigger render the Spanish and English labels

## 8. Documentation and scaffold mirror (D10)

- [ ] 8.1 Write `frontend/src/@aurora/modules/command-palette/README.md` with what belongs in the module and what does not (design D10 item 4), and add the pointer in `.claude/skills/catalyst-user-manual/SKILL.md` that a declared guided action also appears in the palette; verify both files name the four groups and the two ports
- [ ] 8.2 Invoke `catalyst-update-skill-registry` after editing the skill; verify `REGISTRY.md` has no drift
- [ ] 8.3 Regenerate the scaffold mirror with `node scripts/packager/publish.mjs` (never hand-edit `packages/cli/src/templates/{backend,frontend,monorepo}/`); verify `git status --porcelain packages/cli/src/templates` shows only the expected mirror updates (the palette module, the manual module, the runner removal and adapter in the `tools` package, `aurora.provider.ts`, compile and backend manual files, the skill), and that a second run leaves it unchanged

## 9. Verification

- [ ] 9.1 Run `pnpm test:manual`, `pnpm --filter aurora-back test src/@aurora/modules/manual`, the scoped frontend specs of `src/@aurora/modules/manual`, `src/@aurora/modules/command-palette`, `src/app/domains/admin/layout` and `src/app/domains/admin/apps/tools/assistant` (`pnpm --filter aurora-front test --include <path> --watch=false`), and `pnpm cli:test`; verify all pass
- [ ] 9.2 In the browser (`pnpm dev` from the worktree, opening the frontend URL it prints): open the palette with the shortcut and with the trigger; check "On this screen" on `/tools/key-value` and on an account form; type "configuracion" and find "Configuración"; choose "Create a key-value" and see the empty form; choose a manual result and see its section in the help panel; ask the assistant from the last row; switch the assistant off with `tools.assistant.isEnabled` and see the row disappear; check that the assistant's guided action still runs with and without the guide; verify each behaves as the specs say
- [ ] 9.3 SPEC CONFORMITY: a read-only verifier in fresh context, not the implementer, walks every requirement and scenario of `specs/command-palette/spec.md`, `specs/in-app-user-manual/spec.md`, `specs/user-manual-search/spec.md` and `specs/tools-assistant-guided-actions/spec.md` and classifies each one as implemented, partial or missing with file:line and the covering test; any partial or missing item goes back to implementation
- [ ] 9.4 `/security-review` in fresh context over the diff, because `manualIndex` now exposes the actions under the chapter permission filter: confirm a forbidden chapter's actions never reach the response and fix confirmed findings before 9.5
- [ ] 9.5 `judgment-day` in fresh context (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge) plus `/code-review high`, because the diff touches `packages/`; fix verified findings before the PR
