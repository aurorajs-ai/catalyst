## 0. Gate

- [x] 0.1 Get the explicit consent of the owner to remove the page-header help action from the generator template shape (design D7, Architectural Artifact Gate) and record it in the notes of T-359; without it, stop before group 5

## 1. Chapter of the current screen (D1)

- [x] 1.1 Write failing tests in `manual.service.spec.ts` for `chapterForRoute` by longest route prefix: exact route, `/iam/account/edit/<id>` resolves to `/iam/account`, `/iam/accounting` does not, the longest of two matches wins, query and fragment are ignored; verify they fail
- [x] 1.2 Implement the longest-prefix resolution in `ManualService.chapterForRoute` and verify the tests of 1.1 pass

## 2. Help location and history (D2)

- [x] 2.1 Write failing tests in `manual-help.service.spec.ts` for the location history: `openHelp(chapterId, sectionId?)` starts a history of one entry, `navigate` pushes and discards the entries ahead, `back`/`forward` and `canGoBack`/`canGoForward`, `openSearch` starts empty, `close` clears it, `chapterId` follows the current location; verify they fail
- [x] 2.2 Implement the location history in `ManualHelpService` and verify the tests of 2.1 pass

## 3. Search per host and scroll to the section (D3, D4, D5)

- [x] 3.1 Write failing tests for `ManualSearchService`: `open(result)` returns `{ chapterId, sectionId }`, marks the search as answered and no longer opens the panel; `reset()` reports a search left without a click; verify they fail
- [x] 3.2 Change `ManualSearchService` to a per-component provider whose `open` returns the location, and verify the tests of 3.1 pass
- [x] 3.3 Write failing tests for the shared scroll-to-section helper: it scrolls only after the chapter of the target has rendered, and it clears the pending target after scrolling; verify they fail
- [x] 3.4 Extract the helper from `ManualPage.pendingSection`, use it in the page, and verify the tests of 3.3 and the existing `manual.page.spec.ts` pass

## 4. Help panel (spec: result opens its section, history, clearing, Guided tours)

- [x] 4.1 Write failing tests in the help-panel specs: opening a result shows its chapter with the section in view; a link inside a chapter pushes a history entry; back and forward move between entries and are disabled at the ends; a list of results is not an entry; clearing with the button or by emptying the box restores the previous content; the "Guided tours" section lists the current tours below the search box and is absent with no tours; verify they fail
- [x] 4.2 Implement the panel: provide its own `ManualSearchService`, open results and links through `ManualHelpService.navigate`, scroll with the helper of 3.4, add the back and forward actions below the search box, reset the search when the box becomes empty, move the replay buttons into the "Guided tours" section; verify the tests of 4.1 pass
- [ ] 4.3 Hide the native cancel button of the search box (`[&::-webkit-search-cancel-button]:hidden`, as in `report-catalog.component.ts`) only if the Minor fix has not landed on `main` yet; verify one clear button shows in the browser
- [ ] 4.4 Add the i18n keys `manual.help.GuidedTours`, `manual.help.Back`, `manual.help.Forward` in `frontend/public/i18n/manual/es.json` and `en.json`, and verify the panel renders the Spanish and English labels

## 5. One contextual help action (D1, D7)

- [x] 5.1 Write a failing test in `site-header.spec.ts`: the help action opens the chapter resolved from the current URL, opens the search when no chapter matches, and carries `data-tour="layout.help"`; verify it fails
- [x] 5.2 Implement it in `site-header.ts` and verify the test of 5.1 passes
- [x] 5.3 Pass the section of an assistant citation to `openHelp` in `tools-assistant.service.ts` and verify its spec covers the section
- [x] 5.4 Remove the page-header help action and its members from the 9 screens under `apps/iam/account/` and `apps/tools/` (generated files, edited directly per HR-CODEGEN-001) and verify `grep -rn "manualHelp.openHelp" frontend/src/app` returns only the assistant
- [x] 5.5 Write failing template tests in `packages/cli` asserting that a generated list and a generated detail contain no page-header help action; verify they fail
- [x] 5.6 Remove `help-action.eta`, `help-action-members.eta`, their includes in `view-frame.eta`, `view-frame-tabbed.eta` and the detail template, and the inline block of the list template (`packages/cli/src/templates/codegen/`, source templates); verify `pnpm cli:test` passes
- [ ] 5.7 Regenerate the scaffold mirror with `node scripts/packager/publish.mjs` (never hand-edit `packages/cli/src/templates/{backend,frontend,monorepo}/`) and verify `git status --porcelain packages/cli/src/templates/{backend,frontend,monorepo}` shows only the expected mirror updates and a second run leaves it unchanged

## 6. `/manual` page (spec: search and independent scrolling)

- [ ] 6.1 Write failing tests in `manual.page.spec.ts`: the search results replace the chapter column, opening a result navigates to `/manual/<chapterId>#<sectionId>` and scrolls to it, clearing restores the chapter; verify they fail
- [ ] 6.2 Implement the search box of the page with its own `ManualSearchService`, and make the index sticky below the site header with its own scroll (D6); verify the tests of 6.1 pass and, in the browser, the index stays in place while a long chapter scrolls

## 7. Authoring guidance

- [ ] 7.1 Update `.claude/skills/catalyst-user-manual/SKILL.md` and `.claude/commands/manual/write.md` (their scaffold copies come from the mirror, regenerated again by 5.7's command after this edit): the generated templates carry the roles `header`, `main-action`, `filter`, `table`, `save`, and the `help` role belongs to the site header; verify `grep -rn "\.help\"" .claude/skills/catalyst-user-manual .claude/commands/manual` shows no per-screen help target
- [ ] 7.2 Invoke `catalyst-update-skill-registry` after editing the skill and verify `REGISTRY.md` has no drift

## 8. Verification

- [ ] 8.1 Run the scoped frontend tests `pnpm --filter aurora-front test --include src/@aurora/modules/manual --watch=false`, the site-header and assistant specs, and `pnpm cli:test`; verify all pass
- [ ] 8.2 In the browser (`pnpm dev` from the worktree): search "crear una cuenta" and open the result, follow a link and go back and forward, clear the search, replay a tour from "Guided tours", open help on `/iam/account/edit/<id>`; verify each behaves as the specs say
- [ ] 8.3 SPEC CONFORMITY: a read-only verifier in fresh context, not the implementer, walks every requirement and scenario of `specs/in-app-user-manual/spec.md` and `specs/guided-tours/spec.md` and classifies each one as implemented, partial or missing with file:line and the covering test; any partial or missing item goes back to implementation
- [ ] 8.4 `judgment-day` in fresh context (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge) plus `/code-review high`, because the diff touches `packages/`; fix verified findings before the PR
