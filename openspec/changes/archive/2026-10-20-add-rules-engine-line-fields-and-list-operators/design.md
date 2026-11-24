## Context

See proposal.md (Why) for motivation and the specs for the behaviour contract. The current shape the
design builds on:

- An operator is `{ code, label, requiresValue, evaluate(fact, value: string | null) }`
  (`@bridges/automation/rules-engine/ports/automation-rules-engine-declaration.dto.ts:100-105`). The
  four built-ins are plain functions (`@app/automation/shared/functions/automation-rules-engine-operators.function.ts:7-37`)
  registered through the registrar port (`shared/services/automation-rules-engine-built-in-operators.registration.ts:14-29`).
- `registerOperator` is find-or-create and never updates an existing row
  (`adapters/automation-rules-engine-registrar.adapter.ts:195-222`); fields sync `valueType` with
  `Obj.diffAtomic` (`:140-147`). BR-011 records the operator gap in its "Diferencias" note.
- The run resolves each fact once through a memoising almanac and calls
  `operator.evaluate(fact, condition.value)` (`shared/functions/automation-rules-engine-run.function.ts:142-157`);
  a rule matches when every condition is `held` (`:223`). `findField` is served by the evaluator from
  the in-memory declaration of the entity (`adapters/automation-rules-engine-evaluator.adapter.ts:111`),
  and condition rows are mapped to run input at `:85-91`.
- "Value iff the operator requires one" lives in one guard
  (`shared/functions/automation-rules-engine-condition-guard.function.ts:33-49`), reused by the save
  validation (`automation-rules-engine-definition-validation.function.ts:176-183`) and by the
  condition create handler's `#region AI customizations`. Per-type cell checks (255 length,
  `NUMBER`, column `allowedValues`, `OPTIONS`/`REFERENCE` codes) sit at `:185-230`.
- The save copies `cell.value` into the condition (`automation-rules-engine-write-plan.function.ts:294-301`)
  and diffs cells on `{ value, parameters }` (`:230-252`). The permission split diffs cells the same
  way (`automation-rules-engine-definition-permission-parts.function.ts:84`).
- The save input (`AutomationSaveRulesEngineDefinitionCellInput`) is hand-written inside the
  generated `@api/automation/rules-engine-definition/graphql/automation-rules-engine-definition.graphql:107-111`
  and its REST DTO `dto/automation-save-rules-engine-definition.dto.ts`. The definition YAML does not
  change, so that module is NOT regenerated and its "MANUALLY MAINTAINED" save handler needs no edit:
  `values` reaches it through the payload type.
- `blueprint/automation/rules-engine-definition-column.aurora.yaml:92-98` (`allowedValues`, `array` of
  `varchar`, emitted as `varchar(255)[]`) is the precedent for `values`;
  `rules-engine-field.aurora.yaml:58-69` (`valueType`, `readOnly`, `defaultValue` only so the
  migration can add a NOT NULL column) is the precedent for `isLine` and `valueKind`.

## Goals / Non-Goals

**Goals:**

- One place applies the line quantifier, so every operator (built-in or a consumer's) is per-position
  for free.
- Operators stay pure `(fact, operand) => boolean` functions; the run stays free of Nest and DB.
- Every schema change goes YAML → regen → generated Drizzle migration; the only hand-written SQL is
  the `value_kind` backfill.

**Non-Goals:**

- Line correlation, OR groups, publishing invoice line fields (proposal, out of scope).
- A runtime error for a stored condition whose operator later changed `valueKind` (see Risks).
- A multi-select picker for `OPTIONS`/`REFERENCE` list cells: chips are the agreed control.

## Decisions

### D1 — Operator signature: one `operand` object mirroring the condition row

`evaluate(fact: unknown, operand: AutomationRulesEngineOperand): boolean` with
`AutomationRulesEngineOperand = { value: string | null; values: readonly string[] | null }`, declared
in the bridges port beside the operator declaration. `EQUALS` reads `operand.value`; `IN` reads
`operand.values` and holds when `automationRulesEngineFactText(fact)` (the EQUALS text rule) is one
of them; `NOT_IN = !IN`; `null` values never contain anything, so `NOT_IN` with `null` holds — the same
parity `NOT_EQUALS` has with a `null` value today.

- Alternative: a third positional parameter `(fact, value, values)`. Rejected: `IN` would take an
  unused `value` slot, and positional nullable strings are easy to swap.
- Alternative: a declaration discriminated by `valueKind` (`LIST` → `evaluate(fact, values: string[])`).
  Strongest typing, but the run would then need a dispatch plus a new error path for a row whose shape
  disagrees with the operator — runtime code for a case no one has hit (golden rule 3). The save guard
  (D5) already guarantees the shape of every row it writes.

### D2 — The "some position" quantifier lives in `evaluateCondition`, not in the operators

After the fact resolves, `evaluateCondition` branches on the field declaration:

- not a line field → `operator.evaluate(fact, operand)`, unchanged (an array fact keeps today's scalar
  result: `EQUALS` false, `NOT_EQUALS` true);
- line field and `Array.isArray(fact)` → `fact.some((position) => operator.evaluate(position, operand))`.
  `some` on an empty list is `false`, which is exactly "no positions never holds" for every operator,
  `NOT_*` included, with no special case.

Each condition calls `some` on its own, so two line conditions may match on different positions
(no correlation). The almanac memoises the whole list once per field, as today. The condition result
gains `values` beside `value`, and its `fact` is the list of positions (spec "loggable result").
BR-002 is untouched: the quantifier is inside one condition; `conditions.every(held)` stays.

- Alternative: each operator handles arrays. Rejected: every consumer operator would reimplement the
  quantifier, and `NOT_EQUALS` would need to know about empty lists.

### D3 — `isLine` reaches the run through the in-memory field declaration

`findField` already returns the declaration (evaluator adapter `:111`); its `Pick` widens from
`'resolve'` to `'resolve' | 'isLine'`. The resolver and the quantifier then come from the same object
in the same process: they cannot disagree.

- Alternative: read `field.isLine` from the catalog row, already loaded with the conditions (`:72`).
  Rejected: the row is shared by every process. During a rolling deploy a new replica syncs
  `is_line = true` while an old replica's resolver still returns a scalar; reading the row would make
  the old replica quantify over a scalar. The row stays what it is today: the catalog the admin panel
  and clients read.

### D4 — A line resolver that returns a non-array is an explicit error

When the field is a line field and the fact is not an array (`null` and `undefined` included), the
condition outcome is `error` with a new code `LINE_FACT_NOT_A_LIST` (added to
`AutomationRulesEngineErrorCode`), naming the field and the entity; the rule does not match.

- Alternative: treat a scalar as one position, or `null` as no positions. Rejected: it guesses the
  consumer's intent (golden rule 1) and hides a resolver bug the consumer would otherwise see at once
  (golden rule 2). It follows the principle of BR-005 case 6 (`FACT_RESOLUTION_FAILED`): a broken
  fact is an explicit error, never a silent result.

### D5 — `valueKind` replaces `requiresValue` everywhere, and registration syncs it

- Port: `AUTOMATION_RULES_ENGINE_VALUE_KIND = { NONE, SINGLE, LIST } as const` plus its type (const
  object so the declaration validator has the runtime list); the operator declaration carries
  `valueKind`. The validator rejects a missing or unknown `valueKind` at boot, mirroring `valueType`.
- Field declaration: optional `isLine?: boolean`; the registrar normalises it to `false` before
  creating the row or diffing it, so an undeclared `isLine` against a stored `false` writes nothing.
- `registerOperator` becomes find → create, or `Obj.diffAtomic({ valueKind }, existing)` → update
  through `AutomationUpdateRulesEngineOperatorByIdService` (exported by the operator module; the
  service path bypasses the `readOnly` sanitising exactly as the field sync does). Fields diff
  `{ valueType, isLine }`. Labels stay out of both deltas (HR-PERSISTENCE-001).
- Guard (`condition-guard.function.ts`): the input becomes `operator: { code, valueKind }`, `value`,
  `values`. A list counts as present only with at least one element (parity with `''` counting as no
  value). `SINGLE`: value required, values forbidden. `LIST`: values required (this also rejects
  `[]`), value forbidden. `NONE`: both forbidden. New translated keys
  `rulesEngineConditionValuesRequired` / `rulesEngineConditionValuesForbidden`; the value keys stay.
- BR effect: BR-011 is derogated by its successor (the code-owned metadata now includes `isLine` and
  `valueKind`, and the "operator does not sync" note disappears); BR-017 by its successor (value,
  values or neither). Derogation over exception because the old statements become false, not
  narrower. There are no `@rule` citations in the automation code today; new code cites the successor
  ids once `/business-rules:promote` assigns them.

### D6 — Save validation and write plan handle `values` element by element

- Column: allowed values are forbidden when `valueKind === NONE` (was `!requiresValue`,
  `definition-validation.function.ts:134`); they restrict each element of a `LIST` cell.
- Condition cell: after the guard, the existing per-type checks run on `value` or on every element of
  `values`, with the same error keys and the element as `{{value}}`, so a rejection names the column
  and the offending element. `OPTIONS`/`REFERENCE` push one pending check per element.
- Action cell: `values` present is a `rulesEngineDefinitionCellKindMismatch`, like `value` (`:240`).
- Write plan: cell `next` becomes `{ value, values, parameters }` with `values: cell.values ?? null`
  on both sides of the delta; the condition copies `values: cell.values ?? null`. `Obj.diffAtomic`
  compares arrays deeply and emits the whole new list (HR-PERSISTENCE-001).
- Permission parts (`:84`) and persisted state (`persisted-state.function.ts:36`) include `values`.
  Without it a save that only edits a list would be judged "no row change" and skip the rows
  permission check (BR-016) — this is an authorization boundary, not a cosmetic diff.
- Catalog service (`definition-catalog.service.ts:86`) maps `valueKind`.

### D7 — YAML, regeneration and `.origin` reconciliation

YAML edits (`blueprint/automation/`):

- `rules-engine-field`: `isLine`, `boolean`, `nullable: false`, `readOnly: true`, `defaultValue: false`.
- `rules-engine-operator`: `valueKind`, `enum` [`NONE`, `SINGLE`, `LIST`], `nullable: false`,
  `readOnly: true`, `defaultValue: SINGLE` (only so the migration can add a NOT NULL column to
  existing rows, the `valueType` precedent; the backfill and every registration overwrite it), then
  `requiresValue` removed (two phases, D8).
- `rules-engine-condition` and `rules-engine-definition-cell`: `values`, `array` of `varchar`,
  `nullable: true`, beside `value`; `value` descriptions say "for a SINGLE operator".
- `rules-engine-condition` and `rules-engine-definition-column`: the `operatorId` descriptions name
  `valueKind` instead of `requiresValue`. `blueprint/automation/CONTEXT.md:18` too.

Regeneration (after `pnpm cli:build`, always with `--force`): back `rules-engine-field`,
`rules-engine-operator`, `rules-engine-condition`, `rules-engine-definition-cell`,
`rules-engine-definition-column`; front `rules-engine-field`, `rules-engine-operator` (the only two
with a front lock; the panel reads the operator catalog through the operator module's generated
`getQuery`). Expected `.origin`: `rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.ts`
(the `#region AI customizations` is not a merge-engine region): accept the proposal and re-apply the
region, now passing `values` to the guard. Every other `.origin` is reconciled hunk by hunk per
`catalyst-cli`, and the three BC-scope files (`automation.seed.ts`, `automation.navigation.ts`,
`automation-icons.providers.ts`) are reverted unless the diff belongs to this change.

Hand edits outside regen: the save cell input gains `values: [GraphQLString!]` in the definition
`.graphql` and the REST DTO, then `pnpm back:graphql:types` and `pnpm front:graphql:types`.

### D8 — Migration: three migrations in name order, no hand-edited generated SQL

1. Phase 1 YAML (all additions, `requiresValue` still present) + regen →
   `pnpm db:generate --name add-rules-engine-line-fields-and-list-operators`: `ADD COLUMN is_line`,
   `value_kind`, and `values` on condition and cell.
2. `pnpm db:generate --name backfill-rules-engine-operator-value-kind --custom`, filled with
   `UPDATE "automation_rules_engine_operator" SET "value_kind" = CASE WHEN "requires_value" THEN 'SINGLE' ELSE 'NONE' END;`
3. Phase 2 YAML (remove `requiresValue`) + regen operator →
   `pnpm db:generate --name drop-rules-engine-operator-requires-value`: `DROP COLUMN requires_value`.
4. `pnpm db:check` exits 0.

- Alternative: one regen to the final state and one generated migration. Rejected: a column that
  disappears and one that appears in the same table make drizzle-kit ask for rename `--hints`; the
  `create` answer emits DROP + ADD in one file and leaves no point where the backfill can still read
  `requires_value`, and inserting the UPDATE by hand edits a generated `migration.sql`.
- Alternative: rely on the next boot's sync instead of a backfill. Rejected: a code that the
  declaration dropped keeps its last metadata (BR-011), so only the backfill gives it a true kind.

### D9 — Admin panel

- `CELL_CONTROL.LIST`; `conditionControlKind({ valueType, valueKind, allowedValues })`: `NONE` →
  `TOGGLE`, `LIST` → `LIST`, `SINGLE` → today's branches.
- `DraftCell` = `{ value: string | null; values: string[] | null; parameters }`;
  `draftFromDefinition` copies `cell.values`; `draftToSavePayload` sends a condition cell as
  `{ columnId, value, values }` (absent ones as `null`, which the server reads as absent);
  `isRowChanged` compares `values` too.
- The LIST cell is an `au-string-list` (as `EMAIL_LIST`, cell component `:164`) whose `validator`
  applies the element checks; the cell writes `{ value: null, values, parameters: null }`, and an
  emptied list is a blank cell to fix, like an emptied text.
- Validation: `NONE` with value or values → `VALUE_FORBIDDEN`; `SINGLE` with values →
  `VALUE_FORBIDDEN`; `LIST` with no element → new `VALUES_REQUIRED`; each element through the existing
  `VALUE_TOO_LONG` / `VALUE_NOT_NUMBER` / `VALUE_NOT_ALLOWED`.
- `setOperator` (editor `:796-806`) compares `valueKind` before and after: a different kind empties
  the column's cells; allowed values are cleared only when the new kind is `NONE`, because they
  still restrict each element across `SINGLE` ↔ `LIST`. `canRestrictValues` takes
  `valueKind !== NONE`.
- `cellDisplayText` joins the elements, each through the option label for `OPTIONS`/`REFERENCE`; the
  page's label prefetch (`panel.page.ts:111-118`) adds every element of `values`.
- i18n (`frontend/public/i18n/automation/{en,es}.json`): `Issues.VALUES_REQUIRED`, a list placeholder,
  the two new backend error keys (also in `backend/src/i18n/{en,es}/automation.json`), and the
  `valueKind` / `isLine` column labels of the regenerated catalog screens if the regen does not emit
  them.

### D10 — Test strategy (TDD, red first)

| Layer | Spec file | What |
| --- | --- | --- |
| Operators | `operators.function.spec.ts` | `it.each` over IN/NOT_IN: exact text, case, number/boolean facts, non-scalar, `null` fact, `null` values |
| Run | `run.function.spec.ts` | `it.each` over the six operators on a line field (empty list never holds), uncorrelated conditions, scalar array keeps scalar result, `LINE_FACT_NOT_A_LIST`, result carries `values` and the positions |
| Built-ins | `built-in-operators.registration.spec.ts` | six operators with their `valueKind` |
| Guard / validation | `definition-validation.function.spec.ts` | value on LIST, values on SINGLE/NONE, empty list, bad element per type, allowed values per element, option code per element, values on action cell |
| Write plan / permission | `write-plan.function.spec.ts`, `permission-parts.function.spec.ts` | values copied to the condition, list edit produces a cell delta, list-only edit needs the rows permission |
| Bridges | `registrar.adapter.spec.ts`, `declaration.validator.spec.ts`, `evaluator.adapter.spec.ts` | `isLine`/`valueKind` create and sync, no write when equal, unknown `valueKind` fails boot, `values` mapped |
| Frontend | `derive.spec.ts`, `cell.component.spec.ts`, `editor.component.spec.ts` | control kind, validation, save mapping and dirty parts, chips emit `values`, reshape on kind change only |

Runners, from `backend/`: `npx vitest run src/@app/automation/` and, separately,
`npx vitest run src/@bridges/automation/` (the first path does not cover the bridges specs). From
`frontend/`:
`npx ng test --include='src/app/domains/admin/apps/automation/rules-engine-definition/**/*.spec.ts' --watch=false`.
The existing `test/acceptance/fixture/rules-engine-capability.e2e-spec.ts` must stay green; it gains
an `IN` case on the scalar `CODE` field saved through a definition (the fixture declares no line
field, per the proposal).

## Risks / Trade-offs

- [A code change flips an operator's `valueKind`; stored conditions keep the old shape and evaluate
  with a `null` operand] → The panel shows those cells as invalid (`VALUE_FORBIDDEN` /
  `VALUES_REQUIRED`) and re-saving fixes them; no built-in changes kind in this change.
- [`OPTIONS`/`REFERENCE` list cells are typed as codes in chips, not picked from a list] → Server
  validates every code against the resolver and the table shows labels; a picker is built when a user
  trips over it.
- [GraphQL `requiresValue` disappears (BREAKING)] → The admin panel is its only consumer and ships in
  the same change.
- [Booting this branch's worktree applies the three migrations to the shared dev database] → Known
  environment fact (`catalyst-schema-migrations`, gotcha 2); boot only when the migrations are final.

## Migration Plan

Deploy: the three migrations run in name order, in one transaction, at boot (`DrizzleMigrationsRunner`)
or through `pnpm db:migrate` before the app starts; the registration then rewrites `value_kind` and
`is_line` from the code. Existing rules keep their result: every field starts with `is_line = false`
and the four existing operators keep their scalar semantics.

Rollback: drizzle has no down migrations. A rollback is a forward migration that re-adds
`requires_value` from `value_kind` (`NONE` → false, otherwise true) after deleting the `IN`/`NOT_IN`
conditions and cells, plus redeploying the previous code. Code and schema must roll back together:
the old registrar writes `requires_value`, which no longer exists after step 3.

## Open Questions

- Resolved: the owner accepted D4, and the `rules-engine` delta spec now carries the scenario "A line
  resolver that does not return a list is an error" with code `LINE_FACT_NOT_A_LIST`.
