## Context

See proposal.md (Why) for the motivation. The pieces this design moves:

- **Authoring.** A row of a decision table (`rules-engine-definition-row`) carries `isActive` and
  `sort`; the save turns each row into one rule (`rules-engine-rule`), copying `isActive` row→rule in
  the pure write plan (`automation-rules-engine-write-plan.function.ts`: `createRows`, the row
  delta, `ruleFields` and the rule delta, all through `Obj.diffAtomic`,
  BR-AUTOMATION-RULES-ENGINE-021, HR-PERSISTENCE-001). The persisted state the plan diffs against is
  read by `automation-rules-engine-persisted-state.function.ts` into the types of
  `automation-rules-engine-definition.types.ts`.
- **Save input.** Hand-written: `AutomationSaveRulesEngineDefinitionRowInput` in
  `backend/src/@api/automation/rules-engine-definition/graphql/automation-rules-engine-definition.graphql`
  (`id`, `isActive: GraphQLBoolean!`, `cells`) and its REST twin
  `.../dto/automation-save-rules-engine-definition.dto.ts`. REST has no validation pipe: an omitted
  `isActive` is not rejected over REST today.
- **Permissions.** `automation-rules-engine-definition-permission-parts.function.ts` (`rowChanged`)
  counts a changed `isActive` as a rows change (BR-AUTOMATION-RULES-ENGINE-016).
- **Evaluation.** The evaluator adapter
  (`@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts`) loads the
  ACTIVE rules of the entity (all definitions, no definition awareness), maps them to
  `AutomationRulesEngineRunRule` and calls the pure `automationRulesEngineRun`, which sorts by
  `(priority, rowId)` and loops once over every rule (BR-AUTOMATION-RULES-ENGINE-001/002/003/008).
  The result type lives in `ports/automation-rules-engine-evaluation-result.dto.ts`; it is a
  TypeScript interface, not a GraphQL type.
- **Consumers.** The purchase invoice (business-partner-portal) evaluates two entities in turn and
  reads `result.rules`; its trace recorder iterates `result.rules`. Nothing reads a field that this
  change removes.
- **Panel.** Hand-written in `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/`:
  the editor's row table has an `hlm-switch` for `isActive` (`setActive` → `patchRow`); the derive
  file builds the draft, the payload and the dirty check; the compact table shows an "Inactive" badge.
  None of the four definition modules, nor `rules-engine-rule`, has a generated frontend, and none may
  be regenerated (catalyst-automation skill).

## Goals / Non-Goals

**Goals:**

- One flag per authored row decides whether a matching rule ends the evaluation, with the same
  lifecycle as `isActive` (row → rule, rows permission, panel switch).
- The run stops deterministically on the match and says where it stopped.
- Rules saved before the change evaluate exactly as before.

**Non-Goals:**

- No per-definition hit policy (First Match, Unique…): that is the deferred D16 of
  `2026-10-08-add-rules-engine-decision-tables`, a different feature.
- No stop that spans several `evaluate` calls: a consumer that evaluates two entities in turn decides
  itself whether to call the second.
- No change to the purchase-invoice trace (D5).
- No REST input validation for the new flag beyond what `isActive` already has (D6).

## Decisions

### D1. The flag lives on the row and is copied to the rule, like `isActive`

Declare `isStopsEvaluation` (`type: boolean`, `nullable: false`, `defaultValue: false`, a description
saying why) in `blueprint/automation/rules-engine-definition-row.aurora.yaml` and
`blueprint/automation/rules-engine-rule.aurora.yaml`, next to `isActive`, and name it in each module
description. Regenerate the BACKEND of both modules only (`catalyst generate back module … --force`),
then `back:graphql:types` and `front:graphql:types`; generate one Drizzle migration that adds both
columns as `boolean NOT NULL DEFAULT false`. The write plan copies the row's flag to the rule on
create and diffs it in both deltas, beside `isActive`; the persisted-state reader and the definition
types carry it.

*Why the row:* the row is the authored unit the user edits; the rule is generated and has no write
door of its own (BR-AUTOMATION-RULES-ENGINE-021). *Why also the rule:* the evaluator reads rules and
knows nothing about definitions; reading the flag through the row relation would make the evaluator
definition-aware for one boolean. Copying keeps the evaluator's contract "rules in, result out".

*Naming:* the owner chose `isStopsEvaluation` on 2026-10-20. It keeps the `is*` prefix of the schema
skill's boolean convention, like every other boolean of the BC (`isActive`, `isAutomatic`).

*Alternative rejected:* a flag on the definition (per-table hit policy). It is the First Match option
the owner rejected: it would cut the mails of a valid invoice.

### D2. The scope of a stop is one `evaluate` call, across definitions

The run receives every active rule of the entity flattened by the derived global priority
(BR-AUTOMATION-RULES-ENGINE-014), so "later priority" already crosses definitions. A stop in the
first definition therefore also skips every rule of the later definitions (Outlook semantics: stop
processing more rules). The run needs no knowledge of definitions.

*Alternative rejected:* stop only the rest of the same definition. It re-introduces the
definition-aware evaluator of D1 and is the per-definition hit policy of D16, not this feature.

### D3. The stop is triggered by the match, not by the action outcome

In `automationRulesEngineRun`, after a matched rule's actions ran (and the memo was cleared when an
action ran, BR-AUTOMATION-RULES-ENGINE-003), push its result and, when `rule.isStopsEvaluation` is
true, record `stoppedAtRuleId = rule.id` and `break` the rule loop. A failed action is still reported
failed and rolled back alone (BR-AUTOMATION-RULES-ENGINE-004); the stop still applies. A matched
flagged rule with zero actions also stops. A not-matched flagged rule (including a condition in
`error`) continues the loop. An inactive flagged rule never reaches the run (the adapter filters
`isActive = true`), so it stops nothing.

*Why (decision A, owner 2026-10-20):* the declaration states it, so the framework does exactly what
the row says (golden rule 1); the outcome is deterministic and does not depend on an external
service; and it avoids the silent failure T-299 removes: if a review rule's action failed and the stop
were cancelled, the mail rules would run on an invoice that should have stopped.

*Alternative rejected (B):* stop only when every action succeeded. A transient failure of the
review action would then let the later rules act on an invoice the author wanted held, the very
silent failure this change removes.

### D4. The result records the stop; rules after it are absent

`AutomationRulesEngineEvaluationResult` gains `stoppedAtRuleId: string | null` (`null` when the loop
ran to the end). It is a required member, so every literal result (run function, specs, consumer
mocks) states it explicitly. Rules after the stop are not evaluated and are not listed in `rules[]`,
consistent with "the result lists the rules in the order they ran". `AutomationRulesEngineRunRule`
gains `isStopsEvaluation: boolean`, mapped by the evaluator adapter from the loaded rule. The JSDoc of
the run function and of the result DTO cite the BR-001 successor (`@rule`) once promote assigns its
id (see D8).

*Alternative rejected:* listing the skipped rules with a "skipped" status. It would report rules the
engine never evaluated, and consumers that count `rules[]` would change behaviour for no criterion.

### D5. The purchase-invoice trace does not change

No criterion asks for it (YAGNI). The trace already records which rules acted from `result.rules`,
and a stopped evaluation simply lists fewer rules. The only consumer-side edit is mechanical: a test
literal typed `AutomationRulesEngineEvaluationResult` gains `stoppedAtRuleId: null` if the compiler
asks for it.

### D6. The save input requires the flag

`AutomationSaveRulesEngineDefinitionRowInput` gains `isStopsEvaluation: GraphQLBoolean!` and the REST
DTO a required `@ApiProperty({ type: Boolean })`. The handler maps it into the desired rows; the
permission parts count a changed flag in `rowChanged`, beside `isActive`, as a rows-part change.

*Why required, not optional with default `false`:* the save is a full replacement. An optional field
defaulting to `false` would let a client that does not know the flag silently clear every flag it
re-saves, the exact silent failure T-299 removes (golden rule 2: fix it where it is born). Required
makes such a client fail visibly at the GraphQL schema. The only clients are the panel and the
fixture e2e, both updated in this change. Over REST the flag has the same (absent) validation as
`isActive`; adding a REST validation pipe is out of scope (no incident, YAGNI).

### D7. Frontend: a per-row switch and a badge

In `rules-engine-definition/`: the GraphQL query selects `isStopsEvaluation` of each row; the derive
file adds it to `DraftRow`, `draftFromDefinition`, `draftToSavePayload` and the row comparison of the
dirty check (so a toggle is a rows-part change, like `isActive`); the editor adds a second
`hlm-switch` column next to the active one (`setStopsEvaluation` → `patchRow`, disabled without
`canEditRows`, an accessible label with the row position) and new rows start with `false`; the
compact table shows a `hlmBadge` "Stops here" / "Para aquí" on flagged rows, next to the existing
"Inactive" badge. i18n keys go to `frontend/public/i18n/automation/en.json` and `es.json` (header,
switch label, badge). All layout through Spartan Helm primitives, no hand-written markup.

### D8. Business rules: one successor, one sibling

- **deroga BR-AUTOMATION-RULES-ENGINE-001** → successor: cumulative evaluation with a per-rule stop
  (the statement quoted in the proposal). Its case table must add: flagged rule matches (stop),
  flagged rule does not match, flagged rule with a condition error, flagged rule whose action fails,
  flagged rule with no actions, inactive flagged rule, stop across definitions, and no flag (same as
  before).
- **extiende BR-AUTOMATION-RULES-ENGINE-016 and -021** with one sibling rule: the flag lives on the
  row, defaults to off, is copied to the rule like `isActive`, and is a rows-part change.
- **mantiene** BR-002, BR-003, BR-004, BR-008 and BR-014: none of their statements is contradicted;
  the stop removes later rules, it does not change how a reached rule is processed.

*Why derogate only BR-001:* its statement says "no se detiene en la primera" and its severity note
names "cortar" as the forbidden change; that is the only statement the change falsifies. BR-016 and
BR-021 keep every case they list and gain one member, which is what a sibling rule expresses without
rewriting them. Code citations: `@rule BR-AUTOMATION-RULES-ENGINE-001` stays on the run function
until promote creates the successor; promote then replaces it, and the sibling's id is cited on the
write plan's copy and on `rowChanged` (task 8.9).

### D9. Documentation

`blueprint/automation/CONTEXT.md` and `backend/.claude/skills/catalyst-automation/SKILL.md` both state
that every definition is evaluated with COLLECT and that the result is `{ entityType, itemId,
rules[] }`; both are rewritten for the stop and `stoppedAtRuleId`, and the row/rule module rows of
CONTEXT.md name `isStopsEvaluation`. Editing the skill triggers the registry sync
(`catalyst-update-skill-registry`).

### D10. Test strategy

TDD on every hand-written piece (red → green → refactor, `superpowers:test-driven-development`),
never on generated output:

- Backend runner: `pnpm --filter aurora-back test <spec path>` scoped; the Backlog command
  `pnpm --filter aurora-back test src/@app/automation/` and `pnpm --filter aurora-back test
  src/@bridges/automation/` for the sweeps.
- Pure run function spec: the eight stop scenarios of the `rules-engine` delta, plus a compatibility
  case (AC5) that runs a fixed scenario set with every rule unflagged and asserts the result is the
  same as before apart from `stoppedAtRuleId: null`.
- Write plan, permission parts, persisted state, save handler and evaluator adapter specs for the
  copy, the delta, the rows part and the mapping.
- Frontend runner: `pnpm --filter aurora-front exec ng test --include='<spec path>' --watch=false`
  scoped (derive, editor, table specs).
- e2e: `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts` gains the flag in every
  save payload and a stop case authored through the save API; the main session launches it (shared
  database).

## Risks / Trade-offs

- [A flagged rule high in the order silences every later rule of the entity, also of other tables]
  → That is the requested semantics; the compact table's badge shows where the evaluation can end,
  and the result's `stoppedAtRuleId` tells the consumer's log why later rules are missing.
- [Making `stoppedAtRuleId` required breaks literal results in consumer specs at compile time] →
  Intended: the compiler lists every place; each gets `stoppedAtRuleId: null` (D5).
- [A stale panel bundle saving without the flag] → Rejected by the GraphQL schema (D6), visible to
  the user; reloading fixes it.
- [A regen of the row module rewrites the hand-written parts of the definition modules' GraphQL] →
  Only the backend of `rules-engine-definition-row` and `rules-engine-rule` is regenerated; the
  `.origin` reconciliation keeps the hand-written reorder input and excluded operations; the
  BC-scope files (`automation.seed.ts`, navigation, icons) are reverted unless they belong here.

## Migration Plan

1. Deploy the migration (`ADD COLUMN is_stops_evaluation boolean NOT NULL DEFAULT false` on the row and
   rule tables); every stored row and rule reads `false`, so every evaluation is unchanged (AC5).
2. Deploy backend and frontend together (the save input requires the flag).
3. Rollback: revert the code; the columns can stay (ignored by the old code) or be dropped by a
   reverse migration. Production holds no data yet.
