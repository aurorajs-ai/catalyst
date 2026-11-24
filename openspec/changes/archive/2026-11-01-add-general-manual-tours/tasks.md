## 1. Compile: general tours and videos

- [x] 1.1 Write failing tests in `scripts/manual/compile.test.ts`: a general tour under `docs/manual/<lang>/tours/` compiles with id `general.<screen>`, its chapter title and `screen`; it fails without `screen`, with an unknown kind, with a role outside `header|help|main-action|filter|table|save`, and with two general tours of one kind in one language; a bounded-context tour that declares `screen` fails; every tour carries its chapter title. Verify `pnpm test:manual` fails on these cases only
- [x] 1.2 Implement general tours in `scripts/manual/compile.ts` (read `tours/` in each general language folder, validate per design D2, add `title` and `screen` to `ManualTour`). Verify `pnpm test:manual` passes
- [x] 1.3 Write failing tests: a general chapter with `<!-- video: <slug> -->` compiles when `docs/manual/media/<slug>.mp4` exists and publishes it to `frontend/public/manual/general/<slug>.mp4`; it fails when the MP4 is missing; a steps file in `docs/manual/<lang>/videos/` without its marker fails. Verify `pnpm test:manual` fails on these cases only
- [x] 1.4 Implement videos in general chapters in `compile.ts` (design D6). Verify `pnpm test:manual` passes

## 2. Recorder: general videos

- [x] 2.1 Write failing tests in `scripts/manual/record.test.ts`: `--general [lang]` discovers the steps files of `docs/manual/<lang>/videos/` and writes to `docs/manual/media/<slug>.mp4`; a bounded-context run is unchanged. Verify `pnpm test:manual` fails on these cases only
- [x] 2.2 Implement `--general` in `scripts/manual/record.ts` and document it in `scripts/manual/README.md`. Verify `pnpm test:manual` passes

## 3. Backend: tour title and kind in the index

- [x] 3.1 Write a failing test for the index handler in `backend/src/@aurora/modules/manual/`: each tour returns `title` and `screen` (`null` for a bounded-context tour), and a general chapter returns its general tour. Verify `pnpm --filter aurora-back test src/@aurora/modules/manual/` fails on it
- [x] 3.2 Add `title` and `screen` to the tour records and to `ManualTour` in `manual.graphql`, then regenerate the GraphQL types. Verify the backend test passes and `pnpm --filter aurora-back build` succeeds

## 4. Frontend: tours per screen, merged first visit, replay buttons

- [x] 4.1 Write failing specs for `ManualService.toursForRoute` (own tour of the route plus every general tour, `title` and `screen` kept). Verify `pnpm --filter aurora-front test --include='src/@aurora/modules/manual/**'` fails on them
- [x] 4.2 Implement `toursForRoute` and add `title`/`screen` to `Tour` and to the `manual.graphql.ts` query. Verify the specs of 4.1 pass
- [x] 4.3 Write failing specs for `TourRunnerService` (design D2, D4): a role target resolves to `[data-tour$=".<role>"]`; a general tour applies only when its anchor role (`table` for list, `save` for form) is on screen; the first visit runs the unseen tours as one driver run, general steps first; closing it records every id of the run; seen tours are dropped; `currentTours` lists the applicable tours; replay runs one chosen tour and records nothing. Verify the scoped frontend test fails on them
- [x] 4.4 Implement the runner changes (`register(tours)`, `startWhenRendered(tours)`, `currentTours`, `replay(tour)`). Verify the specs of 4.3 pass
- [x] 4.5 Write failing specs for `ManualHelpPanel` (design D5): one Spartan button per applicable tour, labelled with its title; clicking one closes the panel and replays it; no applicable tour hides the list. Update the first-visit specs to the list API. Verify the scoped frontend test fails on them
- [x] 4.6 Implement the replay buttons in `manual-help-panel.component.ts` and add its labels to the `manual` i18n scope (`frontend/public/i18n/manual/<lang>.json`). Verify the scoped frontend test passes

## 5. Content

- [x] 5.1 Write the general chapters `docs/manual/es/02-listados.md` (search, filter, columns, export, row menu, delete) and `docs/manual/es/03-formularios.md` (create, edit, required fields, save, cancel), following the content rules of the `catalyst-user-manual` skill. Verify `pnpm manual:compile` succeeds
- [x] 5.2 Write the general tours `docs/manual/es/tours/02-listados.yaml` (`screen: list`) and `tours/03-formularios.yaml` (`screen: form`) with role targets. Verify `pnpm manual:compile` succeeds and, with `pnpm dev`, the merged first visit on `/tools/key-value` and the form tour on `/tools/key-value/new` run in the browser
- [x] 5.3 Write the steps file `docs/manual/es/videos/<slug>.yaml` (create, edit and delete a user account on `/iam/account`, demonstration data only), add its marker to the general chapter, and record it with `pnpm manual:record --general es` (stop `pnpm dev` first). Verify the MP4 exists and `pnpm manual:compile` succeeds
- [x] 5.4 Revise `blueprint/tools/manual/es/key-value.md` (keep purpose, fields, types, secret value and its rules; link the general chapters for generic actions) and `tours/key-value.yaml` (keep only key-value specific steps, or delete the file if none remain), and adjust or retire `videos/crear-una-clave-valor.yaml` and its MP4 accordingly. Verify `pnpm manual:compile` succeeds

## 6. Authoring rules

- [x] 6.1 Update `.claude/skills/catalyst-user-manual/SKILL.md` (general tours: `screen`, roles, ids; general videos and `--general`; generic behavior goes only in the general chapters) and `.claude/commands/manual/write.md` (a screen chapter documents its own fields, rules and processes; no tour file when every element is generic). Run the `catalyst-update-skill-registry` skill. Verify `REGISTRY.md` is current

## 7. Template mirror

- [x] 7.1 Run `node scripts/packager/publish.mjs` as the last content step and commit the mirror (`templates/monorepo/docs/manual/`, `templates/monorepo/scripts/manual/`, `templates/backend/manual/tools/`, the frontend and backend `@aurora/modules/manual/`, the skill and the command). Verify a second run leaves `git status --porcelain packages/cli/src/templates` empty and `pnpm test:packager` passes

## 8. Verification

- [x] 8.1 SPEC CONFORMITY: in fresh context, a read-only verifier walks every requirement and scenario of the delta specs (`guided-tours`, `in-app-user-manual`, `user-manual-authoring`) and classifies each as implemented, partial or missing, with file:line and the covering test. Any partial or missing item goes back to implementation before 8.2
- [x] 8.2 Final verification in fresh context: `judgment-day` (two blind judges, verified findings fixed, one scoped re-judge) plus `/code-review high`, because the diff touches `packages/`. Verify no confirmed finding remains open
