## 1. Phase 1 — Compile script

- [x] 1.1 Add `unified`, `remark-parse`, `remark-gfm`, `remark-frontmatter`, `remark-rehype`, `rehype-sanitize` and `rehype-stringify` as root dev dependencies and a `test:manual` script (`node --import tsx --test "scripts/manual/**/*.test.ts"`); verify `pnpm install --frozen-lockfile` succeeds after the lockfile update
- [x] 1.2 Write failing tests in `scripts/manual/compile.test.ts` over a fixture tree: one section per heading with stable ids, frontmatter `route` carried and its permission read from the navigation tree, a missing `route` or a route outside the tree fails naming the file, `<script>` and `on*` attributes removed, `<video … playsinline>` kept, general chapters first, then navigation-tree order; verify `pnpm test:manual` fails
- [x] 1.3 Implement `scripts/manual/compile.ts` writing `backend/src/assets/manual/manual.<lang>.json` and `manual-index.<lang>.json`; verify `pnpm test:manual` passes
- [x] 1.4 Git-ignore `backend/src/assets/manual/` and run the compile before the backend build and dev scripts; verify `pnpm --filter aurora-back build` produces `dist/src/assets/manual/manual.es.json` and `git status` lists no output

## 2. Phase 1 — Backend manual module

- [x] 2.1 Write failing unit tests for the manual loader and the index and chapter handlers: sections whose permission the principal lacks are dropped, an unknown chapter returns not found; verify `pnpm --filter aurora-back test -- manual` fails
- [x] 2.2 Implement `backend/src/@aurora/modules/manual/` (loader at boot, index and chapter operations over GraphQL with `@Auth` and no permission, barrel exports per HR-BARRELS-002/005, one handler per operation per HR-FLOWS-001); verify the unit tests pass
- [x] 2.3 Write e2e tests in `backend/test/acceptance/manual/` for 401 without token and permission filtering of index and chapter; verify they pass

## 3. Phase 1 — Frontend reader and help panel

- [x] 3.1 Write failing specs for the trusted-HTML pipe (keeps `playsinline`) and for the reduced-motion behavior (videos do not autoplay when `prefers-reduced-motion: reduce`); verify `pnpm --filter aurora-front test -- --include='**/manual/**'` fails
- [x] 3.2 Implement the pipe and the video handling in `frontend/src/@aurora/modules/manual/`; verify the specs pass
- [x] 3.3 Write failing specs for the `/manual` route (index, chapter, table of contents, hidden chapter not shown) and for the help panel (opens the chapter of the current route on a `hlm-sheet`, keeps the screen behind); verify they fail
- [x] 3.4 Implement the route, the panel and the data-access service with Spartan primitives only, register the route and the i18n keys; verify the specs pass and `pnpm --filter aurora-front build` succeeds

## 4. Phase 1 — Generator: help action in the page header

- [x] 4.1 Write failing template tests asserting that the generated list and detail page headers contain the help action bound to the screen route, rendered only when a chapter exists; verify `pnpm cli:test` fails
- [x] 4.2 Change the `.eta` partials to emit the help action; verify `pnpm cli:test` passes and a regeneration of `iam/account` reconciles through `.origin` with no parallel module (HR-CODEGEN-001)

## 5. Phase 1 — Package sidecar

- [x] 5.1 Write failing packager tests: `blueprint/<bc>/manual/` is mirrored to `packages/cli/src/templates/manual/<bc>/` for catalog bounded contexts only, a second run leaves `git status --porcelain -- packages/cli/src/templates` empty; verify `pnpm test:packager` fails
- [x] 5.2 Implement the manual sidecar in the packager and add `blueprint/*/manual/**` to the `paths:` filter of `cli-template-drift-check.yml`; verify `pnpm test:packager` passes
- [x] 5.3 Write failing tests for a `manual` runner in `addPackage` (copies the sidecar, keeps existing files without `--force`, reports skips, never touches `releases.md`, does not run when a half fails); verify `pnpm cli:test` fails
- [x] 5.4 Implement the runner beside `installPackageBusinessRules`; verify `pnpm cli:test` passes

## 6. Phase 1 — Authoring mechanism

- [x] 6.1 Write failing tests in `scripts/manual/dossier.test.ts` over a temporary git repository: range limited to the bounded-context paths, tasks found through merged `task/T-nn` branches and the `bc:` label, PRDs found through `documentation`, rule state changes read from both sides, empty dossier for an unchanged bounded context, identical output on two runs; verify `pnpm test:manual` fails
- [x] 6.2 Implement `scripts/manual/dossier.ts`; verify `pnpm test:manual` passes
- [x] 6.3 Create the skill `.claude/skills/catalyst-user-manual/SKILL.md` with `catalyst-skill-creator` (content rules, chapter template, release-log format, four stages, pointer to `cognitive-doc-design`), with the user's consent already recorded in the proposal; verify the frontmatter and the trigger section exist
- [x] 6.4 Create the commands `/manual:reconcile-prd`, `/manual:write` and `/manual:release` under `.claude/commands/manual/`, each running the dossier script and one sub-agent per module with the skill path; verify each command file names the script, the skill path and the output paths
- [x] 6.5 Run `catalyst-update-skill-registry` and regenerate the packager mirror; verify `REGISTRY.md` lists the skill and `pnpm test:packager` passes
- [x] 6.6 Pilot: run `/manual:write tools` and review the output with the owner; verify the chapters compile, show in `/manual`, and contain no internal field names, environment variables or security thresholds

## 7. Phase 2 — Search

- [x] 7.1 Add `@orama/orama` 3.1.18 and `@orama/stemmers` to the backend; write failing tests for the search handler against the port (inflected word found, forbidden sections dropped, relevance order, excerpt present) and for the Orama adapter; verify `pnpm --filter aurora-back test -- manual` fails
- [x] 7.2 Implement the `ManualSearchEngine` port, the Orama adapter bound in `@config/manual/manual.providers.ts` (HR-PORTS-001, HR-ACL-001), the search operation and the failed-search log line without user identifier; verify the tests pass
- [x] 7.3 Add the search box to the help panel and send the no-click signal; write its spec first and verify it fails, then passes
- [x] 7.4 Add an e2e for search 401 and permission filtering; verify it passes

## 8. Phase 3 — Assistant

> Superseded: tasks 8.1, 8.2, 8.3 and 8.5 are not implemented in this change. The change
> `add-help-center-assistant` (T-338) replaces them and modifies the `user-manual-assistant` spec.
> Task 8.4 is done (T-339).

- [ ] 8.1 Write failing tests for the assistant handler: free-text context rejected, forbidden ids dropped, switch off refuses without calling the port, cap reached refuses, the answer carries cited ids, the key never appears in a response; verify `pnpm --filter aurora-back test -- manual` fails
- [ ] 8.2 Implement the `ManualAssistantModel` port, the handler, the key-value seeding (`TOOLS_KEY_VALUE_SEEDER`) and reads (`TOOLS_KEY_VALUE_CONFIG`) through `@bridges/` (HR-BRIDGES-003), and the monthly counter; verify the tests pass
- [ ] 8.3 Write the shared adapter contract suite (about 50 real questions with expected cited sections) as an on-demand script, and the first adapter under `@config/manual/`; verify the adapter passes the suite with a real key in a manual run
- [x] 8.4 Let the help panel open with no chapter, and add the global help action to the site header (shown only when the manual index is not empty; opens the panel with the search box focused); write its specs first and verify they fail, then pass
- [ ] 8.5 Add the conversation box to the help panel with citation links and the hidden state when the switch is off; write its spec first and verify it fails, then passes

## 9. Phase 3 — Tour state and guided tours

- [x] 9.1 Write failing tests for `iamAddMeMetaItems` and `iamRemoveMeMetaItems`: token account only, id in REST body ignored, other `meta` keys unchanged, key outside the catalog refused, one invalid item refuses the request, add idempotent by value and by identity path, remove by identity, the `tours` entry, 401 without token; cite BR-IAM-ACCOUNT-009 with `@rule` in the handler JSDoc; verify the tests fail
- [x] 9.2 Implement the catalog of owner-writable `meta` keys in `@app/iam/account/` (first entry `tours`), the input types, one handler per operation with `Obj.diffAtomic` (HR-PERSISTENCE-001), the GraphQL and REST transports in `@api/iam/account/` (HR-FLOWS-001), and remove `iamUpdateMeTourState`; verify the tests pass and an e2e in `backend/test/acceptance/iam/` passes
- [x] 9.3 Write failing template tests asserting `data-tour="<bc>.<module>.<role>"` on header, help action, header main action, filter, table and save action; verify `pnpm cli:test` fails
- [x] 9.4 Change the `.eta` partials to emit the attributes; verify `pnpm cli:test` passes and a regeneration of `iam/account` reconciles through `.origin`
- [x] 9.5 Add `driver.js` 1.10.2 to the frontend; write failing specs for the source-agnostic tour runner (steps in order, missing target skipped, starts once, records the tour through the generic `CurrentAccountService` meta members, replay from the help panel); implement it; verify the specs pass
- [x] 9.6 Write failing tests in `compile.test.ts` for tour files (`blueprint/<bc>/manual/<lang>/tours/<chapter>.yaml` attached to its chapter as `tour: { id, steps }`; a tour file without its chapter fails; a missing or unknown step field fails naming the file and the step); implement them in `compile.ts` and its packager mirror; expose `tour` in the manual GraphQL index; verify `pnpm test:manual` and the backend manual tests pass
- [x] 9.7 Write failing specs for `ManualService.tourForRoute` and for the runner starting the tour of the screen on navigation; implement them; regenerate the `tools/key-value` frontend module so its screens carry `data-tour` (reconcile through `.origin`); write `blueprint/tools/manual/es/tours/key-value.yaml`; verify the specs pass and the tour runs on `/tools/key-value`
- [x] 9.8 Update the skill `catalyst-user-manual` (tour file format, targets are `data-tour` values) and `/manual:write` (sub-agents write the tour file beside the chapter); run `catalyst-update-skill-registry` and regenerate the packager mirror; verify `pnpm test:packager` passes

## 10. Verification

- [x] 10.1 SPEC CONFORMITY: in fresh context, a read-only verifier walks every requirement and scenario of the eight delta specs and classifies each as implemented, partial or missing with file:line and the covering test; any partial or missing item returns to implementation before 10.2
- [x] 10.2 `/security-review` over the change's diff in fresh context (new endpoints, `iam` self-service mutation, `bypassSecurityTrustHtml`, provider key handling); fix confirmed findings
- [x] 10.3 `judgment-day` (two blind judges, orchestrator-verified findings, one scoped re-judge) plus `/code-review high` because the diff touches `packages/`; fix verified findings and confirm every new test would fail if its logic broke

## 11. Phase 3 — Recorded examples

Needs a baseline migration that builds an empty database (PR #578).

- [x] 11.1 Add `playwright` as a root dev dependency (Chromium through `npx playwright install chromium`); write failing tests in `scripts/manual/record.test.ts` for the steps-file parser (`route`, `setup`, `steps`; `click`, `fill`, `select`, `expect` by role and visible label; an unknown step kind fails naming the file); verify `pnpm test:manual` fails
- [x] 11.2 Implement `scripts/manual/record.ts` and `pnpm manual:record <bc> [<lang>]`: build once, empty database and built backend per video on their own port, sign-in and `setup` without video, `steps` with `recordVideo`, MP4 H.264 with `ffmpeg` into `blueprint/<bc>/manual/media/<slug>.mp4`, a failed step names the video and the step; verify `pnpm test:manual` passes
- [x] 11.3 Write failing tests in `compile.test.ts`: a marker becomes `<video src="/manual/<bc>/<slug>.mp4" autoplay muted loop playsinline>`, the MP4 is copied to `frontend/public/manual/<bc>/`, a marker without its MP4 fails naming the chapter and the slug, a steps file without its marker fails; verify `pnpm test:manual` fails
- [x] 11.4 Implement the marker resolution and the copy in `compile.ts`, and git-ignore `frontend/public/manual/`; verify `pnpm test:manual` passes
- [x] 11.5 Write `blueprint/tools/manual/es/videos/crear-una-clave-valor.yaml` and record it; verify the MP4 shows only demonstration data and plays in the help panel of `/tools/key-value`, and `pnpm --filter aurora-back build` succeeds
- [x] 11.6 Update the skill `catalyst-user-manual` (steps-file format and vocabulary, when to place a marker, demonstration data only), `/manual:write` (sub-agents write the steps files; `manual:record` runs before the compile) and `/manual:release` (every video runs as a check; a new MP4 only for bounded contexts with changes or a changed steps file); add `scripts/manual/README.md` with the recording cycle; run `catalyst-update-skill-registry` and regenerate the packager mirror; verify `pnpm test:packager` passes
