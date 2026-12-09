# Tasks

TDD is active for every hand-written change below (red → green → refactor,
`superpowers:test-driven-development`). Generator runner: `pnpm --dir packages/cli test <spec path>`
(run `pnpm --dir packages/cli install` once per worktree). Frontend runner:
`pnpm --filter aurora-front test --include=<glob> --watch=false` (no `--` before the args).

## 1. Runtime display-field expansion (`@aurora/lib`)

- [x] 1.1 Write failing tests in `frontend/src/@aurora/lib/expand-display-field-template.spec.ts`: `'{tenant.name} ({tin})'` against a nested item → `Acme SL (B123)`; `tenant: null` and `tenant: { name: null }` → ` (B123)`; `{a.b.c}` stays literal; the existing flat cases (`'name'`, `'{code} - {name}'`, null flat field) keep passing. Verify the new cases fail.
- [x] 1.2 Extend `expandDisplayFieldTemplate` to resolve one-hop dotted placeholders (design D7) and verify 1.1 passes; add `ToOptionsPipe` and `itemLabelOf` spec cases with a dotted template and verify they pass without further changes.
- [x] 1.3 Copy the changed runtime files byte-identical to `packages/cli/src/templates/frontend/application/src/@aurora/lib/` and verify with a byte comparison of each pair.

## 2. `useAsyncSearchList` and the relation filter source carry `relations`

- [x] 2.1 Write failing tests in `use-async-search-list.spec.ts`: with `relations: { tenant: true }`, the paginate query of `onSearch` AND of `onLoadMore` each carry it (one test per call, each failing if `relations` is dropped from that call); without `relations`, both queries carry no `relations` key and equal the current query objects. Verify they fail.
- [x] 2.2 Add optional `relations` to `UseAsyncSearchListConfig` (DSL relations type, as `useGraphqlPaginate` accepts) and send it from `fetchPage` only when defined; verify 2.1 passes.
- [x] 2.3 Write failing tests in `use-relation-filter-source.spec.ts`: `relations` from `RelationFilterSourceConfig` reaches search, load-more and the `findByIds` query, and the chip label expands the dotted template; without it the queries are unchanged. Verify they fail.
- [x] 2.4 Add optional `relations` to `RelationFilterSourceConfig`, forward it to `useAsyncSearchList` and to the by-id query; verify 2.3 passes.
- [x] 2.5 Mirror the changed files byte-identical under `packages/cli/src/templates/frontend/application/src/@aurora/` and verify with a byte comparison.

## 3. Generator grammar and derivation (`display-field.ts`, `cross-schema-resolver.ts`)

- [x] 3.1 Write failing mocha tests for `display-field.ts`: the parser returns flat and relation path placeholders in order; `getDisplayFieldRelations` returns distinct relation names (`'{product.code} {product.name} ({code})'` → `['product']`); `getDisplayFieldFirstIdentifier('{tenant.name} ({tin})')` → `tin`; `getDisplayFieldExpr` falls back to `${row.tin}`; `templateToAngularInterpolation('{tenant.name} ({tin})', 'option')` → `{{ option.tenant?.name }} ({{ option.tin }})`; the `{`/`}`/`@` literal check still throws on a stray brace; every flat-only case returns exactly today's output. Verify the new cases fail (`pnpm --dir packages/cli test src/generator/domain/display-field`).
- [x] 3.2 Implement the parser, `getDisplayFieldRelations`, the first-flat fallback and the dotted interpolation in `display-field.ts` (design D4/D5); verify 3.1 passes.
- [x] 3.3 Write failing tests for `cross-schema-resolver.ts`: `getTargetDisplayFieldRelations(modulePath)` for a dotted target and `[]` for a flat one; `getTargetDisplayFieldInfo` of a dotted target reports the first flat field (`tin`) with its text-shape and i18n flags. Verify they fail.
- [x] 3.4 Implement the cross-schema helpers and expose the new helpers to templates (`it.filters` / `it.crossSchema`, `property-filters.ts`); verify 3.3 passes.

## 4. Generate-time validation (`schema-loader.ts`)

- [x] 4.1 Write failing tests for `validateFrontBlock`: unknown relation, to-many relation, relation path without a flat placeholder, and `hasTenant: true` with a relation lacking `traversableInTenantScope: true` each fail naming `<bc>/<module>`, the template and the placeholder; a many-to-one `field`, a one-to-one FK side, a one-to-one navigation side, a traversable relation on a tenant-scoped module and `hasTenant: false` without the flag all load. Verify they fail.
- [x] 4.2 Implement the `displayField` checks in `validateFrontBlock` (design D2/D3); verify 4.1 passes and that no existing `blueprint/**/*.module.yaml` fails to load (`pnpm cli:test`).

## 5. Templates emit the relations and the dotted label

- [x] 5.1 Write failing template tests for `data-access/__module_name__.resolvers.ts.eta`: for a sync and an async property targeting a dotted display field, the option query carries `relations: { tenant: true }`; the detail resolver's `constraint.relations` carries `<rel>: { relations: { tenant: true } }` for async many-to-one and many-to-many properties; a module whose targets are flat renders byte-identical to the current output. Verify they fail.
- [x] 5.2 Implement the derived `relations` in `emitOptionLoaders` and the nested detail relations (design D6); verify 5.1 passes.
  _The nested detail relations were replaced by the by-id reload of group 9 (design D6)._
- [x] 5.3 Write failing template tests: `features/__module_name__-detail.component.ts.eta` passes `relations` to `useAsyncSearchList` for a dotted async target and nothing for a flat one; `features/__module_name__-list.component.ts.eta` passes `relations` to `useRelationFilterSource` for a dotted target and the delete toast reads the first flat field; `partials/relationships/select.eta` and `multiple-select.eta` emit `{{ option.tenant?.name }} ({{ option.tin }})`; the `search-select` family partials emit the template verbatim to `toOptions`; `columns.ts.eta` FK column id is `<rel>.tin`. Verify they fail.
- [x] 5.4 Implement the template changes; verify 5.3 passes and the full CLI suite passes (`pnpm cli:test`).

## 6. business-partner-portal adopts the declaration

- [x] 6.1 Set `front.displayField: '{tenant.name} ({tin})'` in `blueprint/business-partner-portal/business-partner.module.yaml`; run `pnpm cli:build`, then `catalyst generate front module --name=business-partner-portal/business-partner --force`, `business-partner-portal/supplier-document --force` and `business-partner-portal/partner-payment-method --force`; reconcile each `.origin` file one at a time per `.claude/skills/catalyst-cli/SKILL.md` (relevance first, never `origin accept` over a directory) and revert unrelated changes to the BC-scope files (`seed.ts`, `navigation.ts`, `icons.providers.ts`). Verify `catalyst origin list` is empty and `git status` holds only hunks caused by this change.
- [x] 6.2 Check that the business-partner `getQuery` document selects `tenant { name }` (sync loader, design Risks); if it does not, stop and report the GraphQL documents gap instead of editing the generated document.
- [ ] 6.3 Run the app from the worktree (`pnpm dev`) and verify in the `supplier-document` and `partner-payment-method` forms that the partner selector shows `<legal name> (<TIN>)` on open, in edit mode for an existing record, and in the `businessPartner` list filter; a 400 `RelationNotQueryable` or `TenantScopeQueryRejected` stops the task and is reported (design Risks).
  _Outcome (2026-12-09): the `businessPartner` list filter of `partner-payment-method` shows `<legal name> (<TIN>)` on the first page, after a search and on load-more pages, with no 400. The form selector could not be checked: `supplier-document` has no partner selector (hand-written screen), and the `partner-payment-method` form hangs when its `search-select` opens, because it loads all 37,752 partners at once — the same hang happens on `main`, so it predates this change. Edit mode was not checked: there are no payment methods stored._
- [x] 6.4 Verify the CLI template drift check passes for the changed `blueprint/*/*.module.yaml` and the `@aurora` mirror (the `cli-template-drift-check` workflow's command, run locally).

## 7. Documentation and catalog reviews

- [x] 7.1 Document in `.claude/skills/catalyst-schema/front-presentation.md` the relation path placeholder: syntax, that it loads the relation on every option page and seed, the one-hop / to-one / flat-placeholder rules, the `traversableInTenantScope` requirement on `hasTenant: true`, the first-flat fallback of list columns and delete toast, and the out-of-scope items (search by the related field, `grid-select-element`); update the one-line summary in `.claude/skills/catalyst-schema/SKILL.md` and the `front.displayField` semantics paragraph of `packages/cli/CLAUDE.md`. Because a `SKILL.md` changes, run `.claude/skills/catalyst-update-skill-registry/SKILL.md`. Verify every example in the doc loads with the CLI (`pnpm cli:test` covers the YAML examples in 4.1).
- [x] 7.2 Review processes and business rules of `business-partner-portal` and of the framework (`aurora`) with `/processes:check` and `/business-rules:check` over the branch; record the outcome (`sin cambios | actualizados <ids>`) in T-360.
- [x] 7.3 Review the `business-partner-portal` user manual with `.claude/skills/catalyst-user-manual/SKILL.md`: update the partner selector description in `blueprint/business-partner-portal/manual/{en,es}/partner-payment-method.md` (today: "identified by its tax ID") and check `supplier-document.md` in both languages; verify `pnpm manual:compile` passes.

## 8. Verification gates

- [x] 8.1 SPEC CONFORMITY — in FRESH context, a read-only verifier (Read/Grep/Glob plus Bash for scoped tests, never edits) walks every requirement and scenario of `specs/frontend-module-generator/spec.md` and `specs/frontend-query-dsl-composition/spec.md` and classifies each as implemented, partial or missing with evidence (file:line and the covering test); checked boxes are not evidence. Any partial or missing item returns to its group before 8.2.
- [ ] 8.2 FINAL verification (Complex) — in FRESH context, not by the implementer: `judgment-day` with two blind judges over the diff, the orchestrator verifies every severe finding, fixes, one scoped re-judge; plus `/code-review high` because the diff touches `packages/`. Each judge also checks test quality ("would this test fail if the logic broke?").

## 9. Rework D6: reload linked values from the target by id (review findings)

- [x] 9.1 Rewrite D6 in `design.md` and replace the linked-value requirement in `specs/frontend-module-generator/spec.md` with the target-side by-id reload; `openspec validate display-field-relation-paths --strict` passes.
- [x] 9.2 Write failing tests: `getLinkedLabelRelations` in `cross-schema-resolver.test.ts` (async single and both many-to-many search selects qualify; `select`, `search-select`, `multiple-select` and flat targets do not); in `display-field-relation-paths.test.ts`, execute the emitted `with<Mod>LinkedLabels` and assert the where-ids, `relations` and `limit` of each target query and that the merged label reads `Acme SL (B123)`; the detail resolver pipes the record through it; a tenant-scoped consumer's detail constraint holds no nested `relations`; the dialog `onEdit` reloads the fetched record. Verify they fail.
- [x] 9.3 Remove the nested detail constraint (`needsNestedLinkedRelation`) and implement `getLinkedLabelRelations`, the emitted `with<Mod>LinkedLabels` (detail and i18n new resolvers) and the dialog `onEdit` reload; verify 9.2 passes and the flat baselines stay byte-identical.
- [x] 9.4 Rebuild the CLI and regenerate `business-partner-portal` only if its output changes; record the outcome.
  _Outcome (2026-12-09): unchanged. Its only consumers of the dotted `business-partner` are sync `search-select` widgets, which label from their option list; `generate front module --force` of `supplier-document` and `partner-payment-method` left no tracked change, only `.origin` files of pre-existing customizations, all rejected._
- [x] 9.5 Regenerate the packager mirror of `.claude/skills/catalyst-schema/` and verify `diff -q` is clean for `front-presentation.md` and `SKILL.md`.
- [x] 9.6 Run the full CLI suite (`pnpm cli:test`) and `openspec validate --strict`.

- [x] 9.7 Re-judge fix A: reload through the property's own option loader (`queryGet` for sync, `queryPaginate` for async); failing test with a sync many-to-many asserting `queryGet` and no `queryPagination`, then green.
- [x] 9.8 Re-judge fix B: merge reloaded rows by id and keep each original linked value the target does not return (order and nulls kept); failing test with fewer reloaded rows than linked ids, then green.
- [x] 9.9 Re-judge fix C: the dialog edit reloads only the many-to-many properties (`keys`), and emits no reload when the only qualifying property is an async to-one; failing tests, then green. Update D6 and the spec scenarios; `openspec validate --strict`, the full CLI suite and `pnpm --dir packages/cli lint` pass.

## Workflow follow-up

- Archive the change with `/openspec-archive-change` once the gates pass and the PR merges.
- After archive, document it with the `catalyst-docs-from-spec` skill of the docs project (the change touches `packages/cli/`, `frontend/src/@aurora/` and `.claude/`) and record the docs PR number (or `sin cambios`) in T-360.
- `/business-rules:promote` is not needed: the proposal declares no `deroga`, `extiende` or `Nuevas`.
