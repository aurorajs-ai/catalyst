# Tasks

Acceptance criteria of T-480 → tasks: AC #1 → 1.2 (design AC #1 table; column filters discarded) · AC #2 → 3.1, 3.4 · AC #3 → 3.4 (search test) and 1.2 (filters discarded with reason) · AC #4 → 5.x–8.x, 1.2 (design P1) · AC #5 → 2.1, 4.1 (design P3/P4) · AC #6 → 4.3 · AC #7 → 10.3 · AC #8 → Workflow follow-up · AC #9 → 3.5, 5.3, 8.3, 10.0 · AC #10 → 2.2, 2.3, 2.4, 10.0.

Runners (design D9): frontend `pnpm --filter aurora-front test --include='src/@aurora/components/grid-*/**/*.spec.ts' --watch=false`; generator, from `packages/cli`, `OCLIF_TEST_ROOT="$(pwd)" npx mocha --forbid-only test/codegen/frontend/<file>.test.ts`, full suite `pnpm cli:test`. TDD is active: every behaviour task starts with its failing test, run and seen red.

## 1. Setup and recorded decisions

- [x] 1.1 In the worktree run `bash scripts/worktree-link.sh`, `pnpm install` and `pnpm --dir packages/cli install`; verify the baseline frontend runner and `pnpm cli:test` are green before any change
- [x] 1.2 Confirm `design.md` holds the measured old-vs-new diff table (AC #1, column filters discarded with the owner's reason, which also closes the discard half of AC #3) and the YAML declaration record P1 (AC #4); verify the owner's answer on P1–P6 is recorded in the Backlog task T-480 before group 2 starts

## 2. `grid-pick-dialog`: contract text, footer count and labels

- [x] 2.1 Correct the `grid-pick-dialog.component.ts` JSDoc and the `grid-pick-dialog.stories.ts` `componentDoc` text to the real contract (manual-mode `useDataTable`, host owns `usePaginatedDataTable`; consumed by `grid-select-element` in single-pick); no behavior change (AC #5, design P3); verify the existing `grid-pick-dialog.component.spec.ts` passes unchanged
- [x] 2.2 RED: in `table-pagination` spec, a bound `selectedCount` is the number the footer shows and, unbound, the footer keeps the `getSelectedRowModel()` count; in `grid-pick-dialog.component.spec.ts`, select 2 rows on page 1, swap `data` to page 2, select 1 → footer reads 3 and Apply reads `(3)` (AC #10); see both fail
- [x] 2.3 GREEN: add the optional `selectedCount` input to `au-table-pagination` and bind `[selectedCount]="selectedCount()"` in the pick dialog (design D12); verify 2.2 passes and the `data-table` specs stay green
- [x] 2.4 RED then GREEN: with Transloco in `es` and no labels bound, the pick dialog reads «Añadir seleccionados», «Cancelar» and «Filtrar...»; a bound label wins (AC #10, design P10). Add the root key `AddSelected` to `frontend/public/i18n/en.json` («Add selected») and `es.json` («Añadir seleccionados»); make the three inputs optional with the root-key fallback; verify the `grid-select-multiple-elements` spec stays green

## 3. `grid-select-element`: host-paginated picker

- [x] 3.1 RED: rewrite `grid-select-element.component.spec.ts` for the new contract — open emits `stateChange` page 0 with `filter: null`; nothing is emitted while closed; sort, page and search changes are re-emitted; a row pick sets `value` and closes; label from `selected`; label survives a `data` swap after a pick; unresolvable id shows the placeholder; `disabled` blocks opening; `hlmFieldLabel` association still resolves (keep the two existing label tests); template has no `<table>`
- [x] 3.2 GREEN: rebuild `grid-select-element.component.ts` as trigger + `au-grid-pick-dialog [multi]="false"` (design D1, D4, D5): inputs `data`, `columns`, `selected`, `loading`, `displayWith`; output `stateChange`; remove `options` and `searchChange`; selector `au-grid-select-element` (P2); verify 3.1 passes
- [x] 3.3 Update `grid-select-element.stories.ts` (Default, WithPreselected, Loading, Empty, Disabled, CustomCells) to the new inputs with a local paginate stub, and its `componentDoc.when` text (no `webComponent.type`); verify the stories type-check in the frontend build
- [x] 3.4 RED then GREEN: add `grid-select-element.host.spec.ts`, a test host wiring the component to `usePaginatedDataTable` with a stubbed `paginate` spy (generated shape, design D3/D9) and columns including a searchable relation column `boundedContext.name`; one test: next page → `offset: 10, limit: 10` (AC #2); one test: a search on page 2 → `offset: 0` and `where: { or: [... { boundedContext: { name: { iLike: '%term%' } } }] }` (AC #3); verify each test fails when its request is removed (break the forwarding once, see red, restore)

- [x] 3.5 RED then GREEN: `showClear` on `grid-select-element` (design D11) — with `showClear` and `value` `p1`, the clear button sets `value` to `null`, emits `valueChange(null)`, shows the placeholder and does not open the dialog; no clear button without `showClear`, with `value` null or while `disabled` (AC #9)

## 4. Unchanged variants and mirrors

- [x] 4.1 Verify `grid-select-multiple-elements/` has no diff (`git diff --stat -- frontend/src/@aurora/components/grid-select-multiple-elements` empty) and its spec stays green (AC #5, design P4)
- [x] 4.2 Run the whole frontend `@aurora/components` spec set (`pnpm --filter aurora-front test --include='src/@aurora/components/**/*.spec.ts' --watch=false`); verify green
- [x] 4.3 Regenerate the application mirror with the packager (`node scripts/packager/frontend/application.mjs` or `node scripts/packager/publish.mjs`) and verify `diff -r frontend/src/@aurora/components/<d> packages/cli/src/templates/frontend/application/src/@aurora/components/<d>` is empty for `grid-select-element`, `grid-pick-dialog` and `data-table`, and the mirrored `public/i18n/{en,es}.json` holds `AddSelected` (AC #6)

## 5. Generator: partial and form contract

- [x] 5.1 RED: new `grid-select-element-picker.test.ts` — the partial renders `<au-grid-select-element>` with `[formField]`, `[data]`, `[loading]`, `[columns]`, `[selected]="initial()?.<rel>"`, `[displayWith]`, `(stateChange)`, and no `[options]`; the form and the form-embed declare `<rel>Data`, `<rel>Loading`, `<rel>Columns`, `<rel>StateChange`, `<rel>DisplayWith` (expanding the target `displayField`, e.g. `'{code} - {name}'` of `iam/permission`) and no `<rel>Options`; update `required-marker.test.ts:290` to the `au-` element
- [x] 5.2 GREEN: change `partials/relationships/grid-select-element.eta` (Eta rules: no quotes in `//` comments, no backticks in output), `__module_name__-form.component.ts.eta` and `__module_name__-form-embed.component.ts.eta` (inputs, output, `expandDisplayFieldTemplate` import, `DataTableData`/`ServerTableState` type imports gated on the widget); verify 5.1 passes

- [x] 5.3 RED then GREEN: the partial emits the `showClear` attribute when the property does not declare `nullable: false`, and none when it does (AC #9, design D11)

## 6. Generator: view-mode host

- [x] 6.1 RED: tests over a view-mode consumer fixture — the detail shell declares the `<rel>List`/`<rel>Picker` bundle over `<TARGET>_LIST_CONFIG` and `get<Target>StandaloneColumns`, `searchableColumnIds` from those columns, merged `relations` (columns + display-field relations), `setState` setting sort, pagination and search only, no `<rel>Options` signal; `view-frame.eta` and `view-frame-tabbed.eta` bind the four members; the rendered shell type-checks with `test/helpers/typecheck-rendered-frontend.ts`
- [x] 6.2 GREEN: change `__module_name__-detail.component.ts.eta`, `partials/form/view-frame.eta`, `partials/form/view-frame-tabbed.eta` (design D3, D7); verify 6.1 passes

## 7. Generator: dialog-mode host (standalone and embed)

- [x] 7.1 RED: tests over a dialog + `embedSupport` consumer fixture — the list component declares the same bundle, `dialog-frame.eta` binds it in the standalone and the embed branches, the embed `ngOnInit` issues no option query for the widget, `dataResolved` holds no `<rel>Options` for it, and the embed parent FK keeps its exclusion; rendered list type-checks
- [x] 7.2 GREEN: change `__module_name__-list.component.ts.eta` and `partials/form/dialog-frame.eta`; verify 7.1 passes and `embed-relation-options.test.ts`, `list-resolver-options-dialog-gate.test.ts`, `dialog-m2m-widgets.test.ts` stay green

## 8. Generator: resolvers and linked labels

- [x] 8.1 RED: tests — the detail and list resolvers emit no option loader for the widget (P5); with a relation-path target (`dotted-target` fixture) `with<Mod>LinkedLabels` reloads the widget's to-one value through `queryPaginate` with `limit` equal to the id count; in dialog mode the edit reload keys include the widget's key; with a flat target no reload is emitted
- [x] 8.2 GREEN: add `WidgetType.GRID_SELECT_ELEMENT` to the to-one branch of `getLinkedLabelRelations` (`cross-schema-resolver.ts:270-283`), exclude the widget from the resolver option pre-load and route its reload through the `queryPaginate` branch (`__module_name__.resolvers.ts.eta`), include it in `dialogLinkedLabelKeys` (`__module_name__-list.component.ts.eta:128-139`); verify 8.1 passes, `display-field-relation-paths.test.ts`, `async-select-linked-seed.test.ts` and `m2m-gsme-gate.test.ts` stay green, then the full `pnpm cli:test` is green

- [x] 8.3 Build the CLI and regenerate `fixture/relation-host-view` and `fixture/relation-host-dialog` with `--force --no-review`; reconcile each `.origin` with the `catalyst-cli` skill; verify their forms bind `<au-grid-select-element>` with `showClear` and the frontend build type-checks them (design P9)

- [x] 8.4 RED then GREEN (design D2, owner decision option A): the detail and i18n-new resolvers and the dialog-mode `fetchForEdit` add `<rel>: true` to the record's `constraint.relations` for each `grid-select-element` property; regenerate both fixture relation hosts and verify in the browser that the trigger reads `LARGE-xxxx - LARGE item xxxx` on edit in both modes

## 9. Documentation

- [x] 9.1 Rewrite the stale docs to the real contract (P6): `.claude/skills/catalyst-schema/front-presentation.md:1-34`, `.claude/skills/catalyst-schema/SKILL.md:222-224`, `.claude/skills/catalyst-schema/patterns-workflow.md:74-103` (no `webComponent`/`displayFields`; the label is the target `front.displayField`; columns and search come from the target's standalone columns; no column filters) and `packages/cli/CLAUDE.md:247` (grid-select-element gets the picker inputs, not `<rel>Options`); mirror them into `packages/cli/src/templates/monorepo/.claude/skills/catalyst-schema/`; run the `catalyst-update-skill-registry` skill; verify `grep -rn "displayFields\|webComponent" .claude/skills packages/cli/src/templates/monorepo/.claude/skills` returns nothing

## 10. Integration verification

- [x] 10.0 BROWSER: from the worktree run `pnpm dev` and open the printed frontend URL; on `fixture/relation-host-view` (edit page) and `fixture/relation-host-dialog` (form dialog) open the picker, go to page 2, search, pick a row, check the trigger label after save and reload, clear the value, save and check the record holds `null` (AC #9); on a GSME screen select rows on two pages and check the footer count and the Spanish labels (AC #10)

- [ ] 10.1 SPEC CONFORMITY — in FRESH context, a read-only verifier (Read/Grep/Glob, Bash only for scoped tests) walks every requirement and scenario of `specs/relationship-components/spec.md` and `specs/frontend-module-generator/spec.md`, classifies each as implemented, partial or missing with file:line and the covering test; checked boxes do not count as evidence; any partial or missing item returns to its group before 10.2
- [ ] 10.2 FINAL verification in FRESH context: `judgment-day` with two blind judges (orchestrator verifies every severe finding → fix → one scoped re-judge) plus `/code-review high` because the diff touches `packages/`; each judge also asks of every new test "would it fail if the logic it covers broke?"
- [ ] 10.3 Run `/processes:check` and `/business-rules:check` over the branch and record the result (`sin cambios` or the ids) in T-480 (AC #7)
- [ ] 10.4 Tick every acceptance criterion of T-480 with its evidence, run Prettier and the barrels lint on the diff, and open the PR to `main`

## Workflow follow-up

- Archive the change with `/openspec-archive-change` once the PR is merged.
- After archive, document the change with `catalyst-docs-from-spec` (docs project) and record the docs PR number or `sin cambios` in T-480 (AC #8, per `openspec/config.yaml` `operations.archive.guidance`).
- The proposal declares no business-rule change, so no `/business-rules:promote` run is due; record `sin cambios` in T-480.
