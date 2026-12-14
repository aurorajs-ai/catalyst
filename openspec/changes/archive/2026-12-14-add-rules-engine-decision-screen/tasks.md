## 1. Generate the module (T-496 AC #1 scaffolding)

- [x] 1.1 Read `frontend/CLAUDE.md`, `.claude/skills/catalyst-cli/SKILL.md` and `.claude/skills/catalyst-schema/SKILL.md`. Add `widget: { isListHidden: true }` to `facts`, `rules` and `contentHash` in `blueprint/automation/rules-engine-decision.module.yaml` (design D2); no other YAML change. Verify: `git diff blueprint/` shows only those three `widget` blocks.
- [x] 1.2 `pnpm cli:build`, then `node packages/cli/bin/run.js generate front module --name=automation/rules-engine-decision` (add `--force` only if files already exist). Revert `automation.navigation.ts`, `automation-icons.providers.ts` and `automation.types.ts` to their pre-regen content with `git checkout --` (design D7; catalyst-cli "The blind spot"); keep the `create`-less `actions.yaml` untouched (the generator appends nothing because `create` is excluded from `ui` — confirm). Verify: `git status` lists the new `rules-engine-decision/` folder and no unexpected change outside it, and `catalyst origin list` is empty.
- [x] 1.3 Measure the three open links of the design against the running app (`pnpm dev` from the worktree): (a) a list row returned by `automationPaginateRulesEngineDecisions` carries `rules` with the columns list-hidden; (b) `findById` returns `entity` and `account` for the detail fragment, or only with `relations` in the statement; (c) a `contains` filter on `itemId` fails on the backend. Record the three results as a note under this task. Verify: the note exists and D4/D6 are applied or dropped accordingly in groups 2–3.
  > **1.3 measurement note (2026-12-14).** No credentials were available to log in to the running app
  > (backend 9149 / frontend 4269 booted from the worktree and stopped afterwards), so no authenticated
  > GraphQL call was made. What was measured and what was not:
  > (a) NOT measured live. Code reading: `paginationQuery` selects `rows` as an opaque JSON scalar (no
  > field selection), so each row carries every column, `rules` included; `isListHidden` only drops the
  > table column. The matched-rules accessor therefore reads `row.rules`. Re-check once in the browser.
  > (b) NOT measured live. Code reading: the server eager-loads only the relations named in `constraint`
  > (comment in `rules-engine-definition-panel.resolvers.ts`; `clientDetailResolver` passes
  > `constraint: { relations }` to `queryFindById` for the same reason). D6 fallback applied: the detail
  > resolver passes `constraint: { relations: { entity: true, account: true } }`.
  > (c) MEASURED against Postgres (`pnpm db:query`): `item_id ILIKE '%ab%'` on the uuid column fails with
  > `operator does not exist: uuid ~~* unknown`, and `drizzle.criteria.ts` maps `iLike` to `ilike` with no
  > cast. D4 is applied (item filter rewritten to an exact match). The GraphQL path itself was not called.

## 2. List: columns, item filter, view action (TDD; T-496 AC #1)

- [x] 2.1 TDD IS ACTIVE. Write the FAILING specs in `rules-engine-decision/data-access/rules-engine-decision.derive.spec.ts` for `matchedRuleNames` (matched names in recorded order; empty when none matched; tolerant of a missing or non-array `rules`) and, only if 1.3(c) confirmed the failure, for the item-filter rewrite (any operator on `itemId` → `equals` on the trimmed value; a non-UUID value → `equals` on the nil UUID; leaves on other columns unchanged) (design D4, D5). Verify: they fail for the expected reason with the task's test command.
- [x] 2.2 Implement those functions in `rules-engine-decision/data-access/rules-engine-decision.derive.ts` (pure, no Angular imports) and export them from the module barrel. Verify: 2.1 passes.
- [x] 2.3 Write the FAILING specs in `rules-engine-decision/rules-engine-decision.columns.spec.ts` (pattern: `state-machine-history.columns.spec.ts`): the Date column (`createdAt`, sortable, `DateCell` dateTime), Item (`itemId`, `filter: { type: 'text' }`, not sortable), Account (`account.email`, `relation: { association: 'account' }`, not sortable or filterable), Matched rules (accessor from `matchedRuleNames`, not sortable or filterable), and the generated Entity column still filtering by `entityId`. Verify: they fail.
- [x] 2.4 Edit the generated `rules-engine-decision.columns.ts` in place (HR-CODEGEN-001, design D3) and add the labels to `frontend/public/i18n/automation/{en,es}.json`. Verify: 2.3 passes.
- [x] 2.5 Write the FAILING spec for a hand-written `features/rules-engine-decision-list-actions-cell.component.ts` (one "View" item that calls `onRequestView` with the row) following `rules-engine-action-type-list-actions-cell.component.ts`. Verify: it fails.
- [x] 2.6 Implement the actions cell, wire it as the first column of the generated list component with navigation to `/automation/rules-engine-decision/<id>`, pass the item-filter rewrite as `resolveFilter` in the list and in the list resolver (only if 1.3(c) confirmed it), and remove any write control the generated list may carry. Verify: 2.5 and the list spec (add one if the generated module has none: the list shows no create control) pass.

## 3. Detail: read-only view of one decision (TDD; T-496 AC #2)

- [x] 3.1 TDD IS ACTIVE. Write the FAILING specs in `rules-engine-decision.derive.spec.ts` for `projectFacts` (null → no value; list values with all elements; insertion order) and `projectRules` (every rule in recorded order; `isStoppedAt` from `stoppedAtRuleId`; condition operand from `value` or joined `values`; fact from `facts[fieldCode]` with `hasFact` false when the key is absent; outcome and error message; actions in recorded order with type, parameters as name/value pairs, status and error message; a rule without actions; missing arrays tolerated) (design D5). Use fixtures with the backend's exact JSON shape (the YAML description of `rules`; the portal `view.ts` as reference only, not imported). Verify: they fail.
- [x] 3.2 Implement `projectFacts` and `projectRules`. Verify: 3.1 passes.
- [x] 3.3 Write the FAILING spec `features/rules-engine-decision-detail.component.spec.ts`: renders date, entity, item and account; every fact; every rule matched or not with its conditions (field, operator, operand, fact or "not resolved", translated outcome, error) and its actions (type, parameters, translated status, error); the stop marker on exactly one rule; "no actions" on a rule without them; no create, edit, delete or save control; a back link to the list. Verify: it fails.
- [x] 3.4 Rewrite the generated `features/rules-engine-decision-detail.component.ts` in place as the read-only view (design D6; Spartan components chosen through `catalyst-component-catalog`), add the detail labels (outcome `held | not-held | error`, status `succeeded | failed | excluded`, raw value as fallback) to `frontend/public/i18n/automation/{en,es}.json`, and, if 1.3(b) required it, add `relations` for `entity` and `account` to the generated detail resolver. Verify: 3.3 passes and the view passes AXE checks (headings, table semantics, badge contrast).

## 4. Routes, navigation and manual (T-496 AC #1, #3, #5)

- [x] 4.1 Add to `automation.routes.ts` the list route `rules-engine-decision` (generated list resolver) and the detail route `rules-engine-decision/:id` (generated detail resolver), with no `permissionGuard` (design D7). Verify: opening `/automation/rules-engine-decision` and a detail address in the running app shows the screens, and reloading the detail address shows the same decision.
- [x] 4.2 Add the navigation entry `navigation.RulesEngineDecisions` (url `/automation/rules-engine-decision`, icon `lucideScale`, permission `automation.rulesEngineDecision.access`) as the last item of the "RulesEngine" group in `automation.navigation.ts`, `lucideScale` in `automation-icons.providers.ts`, and the key in `frontend/public/i18n/navigation/{en,es}.json`. Verify: an account with the permission sees the entry; one without it does not.
- [x] 4.3 Write the manual chapter `blueprint/automation/manual/{es,en}/rules-engine-decision.md` with `catalyst-user-manual` (template: `state-machine-history.md`; front matter `route: /automation/rules-engine-decision`): purpose, reading the list (link `general.02-listados` for generic actions, the entity and item filters), reading a decision (facts, why each rule held or not, the stop marker, actions and their status), read-only. No tour and no guided action (design D8). Verify: `pnpm manual:compile` passes.

## 5. Verification before the pull request

- [x] 5.1 Regenerate the CLI mirror of the `automation` package: `node scripts/packager/publish.mjs`; `git status --porcelain packages/cli/src/templates` lists only the expected `automation` files. Verify: `pnpm test:packager` passes and rerunning the packager leaves the tree clean.
- [x] 5.2 `automation`: `/processes:check` and `/business-rules:check` over the branch; record `sin cambios | actualizados <ids>` in T-496 (AC #4; expected `sin cambios`: proposal declares no process and only `mantiene` BR-AUTOMATION-RULES-ENGINE-035).
- [x] 5.3 `automation` manual: review with `catalyst-user-manual` (task, diff and chapter) against the final diff; record `actualizado rules-engine-decision` in T-496 (AC #5).
- [x] 5.4 Technical documentation: review with `catalyst-docs-from-spec` (task and diff); the docs PR #42 states the decision record has no browse screen, so the expected outcome is an update of that sentence. Record `sin cambios | actualizada <docs PR>` in T-496 (AC #6).
- [x] 5.5 Scoped runner green: `pnpm --filter aurora-front test --include=src/app/domains/admin/apps/automation/rules-engine-decision/**/*.spec.ts --watch=false`; Prettier (from inside `frontend/`) and `pnpm hr:lint-barrels` clean on the diff. Verify: all pass.
- [x] 5.6 SPEC CONFORMITY, in FRESH context by a READ-ONLY verifier (Read/Grep/Glob plus Bash for scoped tests, never edits): walk every requirement and scenario of `specs/rules-engine-admin-panel/spec.md` and classify each as implemented, partial or missing with file:line and the covering test. Checked boxes do not count as evidence. Any partial or missing item returns to implementation before 5.7.
- [x] 5.7 FINAL verification with `judgment-day` in single-judge mode (Medium), in FRESH context, not by the implementer; the judge also checks test quality (would each new test fail if the logic broke?). No security-review task: the change adds no endpoint, permission, secret or auth wiring (security surface untouched). Verify: verdict without open severe findings and 5.5 still green.

## Workflow follow-up

- `/openspec-archive-change`. The proposal declares no rule change (only `mantiene`), so `/business-rules:promote` has nothing to crystallize; record `sin cambios` in T-496.
- The change touches only bounded-context code (`frontend/.../automation`, `blueprint/automation`), so the archive guidance asks for no `catalyst-docs-from-spec` step; AC #6 is covered by 5.4.
