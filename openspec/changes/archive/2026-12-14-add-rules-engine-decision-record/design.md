## Context

See proposal.md (Why). The state of the code that shapes the approach, measured on 2026-12-14:

- `automationRulesEngineRun` (`backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts`)
  is a pure function. Its almanac (`createAlmanac`, :73-88) memoizes every fact the step reads, by a
  condition (COLLECT) or by an action (APPLY), but keeps it internal; the only fact that leaves is the
  per-condition `fact` (:195, :204).
- The result DTO (`@bridges/automation/rules-engine/ports/automation-rules-engine-evaluation-result.dto.ts`)
  says "The engine persists none of it" (:46). No consumer reads `condition.fact` (backend and
  frontend searched).
- The evaluator adapter (`@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts`)
  reads the active rules on every call (:68-78), maps them to run rules without `definitionId` or
  `definitionRowId` (:80-101), joins the consumer's transaction or opens its own (:51-60), and gives
  each action a savepoint (:138-141).
- The only production caller is the portal's `evaluateAndRecord`
  (`business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:182-213`), used by the
  identification table and the business table. It writes one `RULE_ACTION` trace row per action
  through the recorder, skipped when a `DELETE` succeeded (:205-210).
- The write plan recreates every condition and action with new ids on each save
  (`automation-rules-engine-write-plan.function.ts:292-293, :318-336`); rule id, definition id and
  definition row id are stable.
- `automation/state-machine-history` is the precedent for an append-only engine record: a soft
  `itemId`, an `iam/account` relation with `avoidConstraint`, a read-only API, and the portal reads it
  through the cross-bounded-context navigation `stateHistories` declared in
  `blueprint/packages/business-partner-portal.yaml` and the generated
  `backend/src/@config/drizzle/aurora-drizzle-schema.ts`.

## Goals / Non-Goals

**Goals:**

- One engine-owned record per `evaluate` call that explains every rule outcome with the facts that
  produced it, and identifies the content of the table that was used.
- The portal reads that record; its `RULE_ACTION` trace and recorder disappear.

**Non-Goals:**

- Versions of a table (piece E). The record keeps only a content hash; E can join versions by hash.
- Purge or archive of decisions.
- A screen in `automation` to browse decisions. The only reader today is the invoice timeline.
- Fixing the other trace events' rendering in the timeline beyond what removing `RULE_ACTION` forces.

## Decisions

### D1 — One row per `evaluate` call, result snapshot in jsonb

One `automation_rules_engine_decision` row per call, the evaluated rules and the facts as two jsonb
columns.

- Rejected: normalized decision / decision-rule / decision-condition / decision-action tables. Four
  modules and four admin surfaces for a record nobody queries per condition: its only reader asks
  "the decisions of this entity and item".
- Market reference: DecisionRules stores one log per execution with input, output and rule version;
  Camunda 7 normalizes because it is a generic history platform; GoRules ZEN only returns a trace and
  the caller stores it.

### D2 — Module `blueprint/automation/rules-engine-decision.module.yaml`

Architectural Artifact Gate passed: explicit human consent given in session on 2026-12-14. Modeled on
`state-machine-history.module.yaml`.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | id, pk | |
| `rowId` | bigint, autoIncrement, unique | insertion-order tie-break |
| `entityId` | id, not null, index | many-to-one to `automation/rules-engine-entity` (real FK: catalog entities are never deleted) |
| `itemId` | id, not null, index | soft reference, no relationship: the consumer's table is unknown to the engine |
| `accountId` | id, nullable | many-to-one to `iam/account`, `avoidConstraint: true`, exactly like `state-machine-history.accountId` |
| `contentHash` | varchar(64), not null | see D4 |
| `stoppedAtRuleId` | id, nullable | NO relationship and NO FK: the rule may be deleted later and the decision must survive |
| `facts` | jsonb, not null | map `fieldCode → value` of every fact resolved in the step (D5) |
| `rules` | jsonb, not null | array of `{ ruleId, definitionId, definitionRowId, ruleName, priority, isMatched, conditions: [{ fieldCode, operatorCode, value, values, outcome, error? }], actions: [{ actionTypeCode, sort, parameters, status, output?, error? }] }` |
| `createdAt` / `updatedAt` / `deletedAt` | dateTime, nullable | as `state-machine-history` (append-only; `deletedAt` never written) |

- `facts` and `rules` descriptions state they are deliberate frozen snapshots (catalyst-schema,
  "JSONB Arrays vs Real Relationships", category 2): drift from later rule edits is the feature; the
  rule ids inside are references for reading, never resolved by a join.
- `conditionId` and `actionId` are deliberately NOT stored: the write plan recreates them on every
  save, so they point nowhere after the next save. Each condition's fact moves to the top-level
  `facts`, found by `fieldCode`.
- `excludedOperations` copied from `state-machine-history`: every write operation excluded, `create`
  excluded from the `api` and `ui` layers only (the adapter uses the application create service).
- `hasOAuth: true`, `hasTenant: false` (the engine is tenant-agnostic, as the history).
  `hasAuditing: false`: the row IS the record, and auditing would copy each jsonb snapshot into the
  audit table on every evaluation that runs with auditing options. This is the one deliberate
  difference from `state-machine-history`.
- Backend only: `catalyst generate back module`; no `generate front` for this module (as the four
  definition modules, `blueprint/automation/CONTEXT.md:122`). The portal gets the GraphQL type
  through `aurora.types.ts`.
- Index names fit 63 characters (`automation_rules_engine_decision_entity_id` is 42).

### D3 — Writer: the evaluator adapter, inside `evaluate`, after APPLY

The adapter, which already owns the I/O around the pure run, writes the row through the generated
`AutomationCreateRulesEngineDecisionService` with the run's options (the transaction, never a
savepoint), right after `automationRulesEngineRun` returns. It resolves `entityId` by reading the
entity row by `entityType` in the same transaction: the active rules cannot supply it when there are
none, and a decision is still written then.

- Always written, with no consumer-specific exception (golden rule 1: the engine does not infer that
  a consumer wants no record). The `DELETE` skip of the portal disappears with the recorder.
- A failed insert is NOT caught: it fails the evaluation and rolls the consumer's transaction back.
  The record is part of the evaluation; swallowing the error would be a net over a visible failure
  (golden rule 2).
- Rejected: a separate port the consumer calls (the consumer could forget, and the facts would have
  to cross the port); an event listener (outside the transaction, so a rollback would leave a decision
  of actions that never happened).
- The adapter now maps `definitionId` and `definitionRowId` into the run rules; the run copies them
  into the rule results.

### D4 — Table reference: `contentHash` only

`contentHash` = SHA-256 (hex, 64 characters) of a canonical serialization of the active rules loaded
for the evaluation. A pure function in `@app/automation/shared/functions/` computes it (`node:crypto`),
so it is unit-tested without Nest. Canonical form: rules sorted by `id`; per rule `id`, `definitionId`,
`definitionRowId`, evaluation order (rank: position by `priority` then `rowId`), `isStopsEvaluation`; conditions as `{ fieldCode, operatorCode, value,
values }` sorted by that tuple (a rule's conditions are a conjunction, so order carries no meaning);
actions as `{ actionTypeCode, sort, parameters }` sorted by `sort` then the canonical text; object
keys sorted recursively (parameters included). Row ids of conditions and actions are excluded because
the write plan regenerates them. The rule name is excluded: renaming changes no behavior.

- Rejected: a `version` field now. The owner proposed it and agreed to drop it: it would be always
  null, its type depends on the undecided design of piece E, and adding a nullable column later is
  additive; E can match its versions to decisions by hash.
- Rejected: hashing the whole definition (cells, columns). The engine evaluates generated rules, not
  definitions; the hash describes what ran.

### D5 — The run exposes the facts; the per-condition `fact` leaves the DTO

The almanac gains a read of its settled entries; after APPLY, `automationRulesEngineRun` awaits every
memoized resolution and returns `facts`: the fulfilled ones by field code. A rejected resolution is
absent (its conditions already carry `FACT_RESOLUTION_FAILED`). `undefined` is normalized to `null`
so the key survives the jsonb serialization and "resolved to nothing" stays distinct from "not
resolved". The condition result loses `fact`; the rule result gains `definitionId` and
`definitionRowId`; the DTO comment "The engine persists none of it" is replaced. BR-AUTOMATION-RULES-ENGINE-032
is untouched: the memo itself does not change, only its read at the end of the step.

### D6 — Port signature: a required evaluation context

```ts
export interface AutomationRulesEngineEvaluationContext {
  /** The account that caused the evaluation; null when the system acted. */
  accountId: string | null;
}

evaluate<TItem extends AutomationRulesEngineItem>(
  entityType: string,
  item: TItem,
  options: RepositoryOptions,
  context: AutomationRulesEngineEvaluationContext,
): Promise<AutomationRulesEngineEvaluationResult>;
```

- Required, like `field` in every state-machine port call: every caller declares who acted, and the
  compiler points at each one (golden rule 1; one production caller, the fixture e2e and the specs).
- Rejected: an optional argument (a forgotten account would silently record "system"); a key inside
  `RepositoryOptions` (a core-back type the engine does not own); the full `AuthenticatedAccount`
  (the engine needs only the id; it runs no role check).
- The portal passes `handlerMeta.currentAccount?.id ?? null`, the value `evaluateAndRecord` already
  computes.

### D7 — Retention and the portal cascade

Decisions are kept forever by this change, also for an invoice deleted by the API or by a rule
`DELETE`, exactly as `stateHistories`: `itemId` has no FK and the invoice delete service never touches
`automation` tables. BR-BPP-PURCHASE-INVOICE-HEADER-022 is derogated and replaced (proposal) because
its statement names the `RULE_ACTION` skip. The successors of -088 and -089 move "the trace shows the
actions" to "the decision records them". Derogation plus successor, not an exception: the old
statements become false, they do not gain a special case.

### D8 — Existing data and the trace enum

The Drizzle migration that creates the table also runs
`DELETE FROM business_partner_portal_purchase_invoice_trace WHERE event_type = 'RULE_ACTION';`
(appended to the generated `migration.sql`; DML does not change the schema snapshot, and
`pnpm db:check` proves no drift). `RULE_ACTION` leaves the `eventType` enum and the descriptions of
`purchase-invoice-trace.module.yaml` (enums are validated in the application layer, no native enum),
and `catalyst generate` propagates it to every echo. Production holds no data; a leftover enum value
would be dead; converting rows into decisions would force nullable `facts` and `contentHash`.

### D9 — Cross-bounded-context navigation `decisions` (HR-BRIDGES-004 E2)

`purchase-invoice-header.module.yaml` gains `decisions`: one-to-many to
`AutomationRulesEngineDecision` (`automation/rules-engine-decision`), `key: itemId`,
`avoidConstraint: true`, mirroring `stateHistories` (:394-405). The package manifests declare the new
aggregate (`blueprint/packages/automation.yaml`: aggregate, `account` relation to `iamAccount`) and the
navigation (`blueprint/packages/business-partner-portal.yaml`:
`decisions: { many: automationRulesEngineDecision, from: id, to: itemId }`), and
`aurora-drizzle-schema.ts` (`crossBcRelations`) carries them. Reading a decision of one entity for the
navigation is fine: the timeline shows both tables and tells them apart by the decision's entity.

### D10 — Timeline: one entry per decision, two levels

`buildPurchaseInvoiceTimeline` (pure, `purchase-invoice-header-timeline.view.ts`) gains a third entry
kind, `decision`, built from `invoice.decisions`: `entityType` (from the `entity` relation) for the
title, the account, and two projections of `rules`:

- `actions`: the actions of the matched rules in order, each with rule name, action type, status,
  parameters and error message (what the `RULE_ACTION` trace entry shows today);
- `reasons`: every evaluated rule with `isMatched` and its conditions (field, operator, value or
  values, the fact looked up in `facts` by field code, outcome, error message).

`isNoRuleMatched` is true when no rule matched. The component renders the actions always and the
reasons inside a Spartan collapsible (`libs/ui/collapsible`), closed by default. The title is an i18n
key per entity type of the portal (`BusinessPartnerPortalPurchaseInvoiceHeader`,
`BusinessPartnerPortalPurchaseInvoiceSupplierIdentification`); the portal names its own tables, the
engine's client-editable entity `label` is not used because it is one language only. The trace entry
loses `ruleName`, `actionTypeCode`, `status`, `parameters` and `errorMessage`: they existed only for
`RULE_ACTION`, so removing it forces it; nothing else of the trace rendering changes. The detail query
(`purchase-invoice-header.graphql.ts:301-316`) and the resolver relations
(`purchase-invoice-header.resolvers.ts:100`) gain `decisions` with `entity` and the author relations.
i18n keys in `en` and `es`.

### D11 — Test strategy and runners

TDD for every hand-written piece, the failing test first:

| Piece | Spec file | Runner |
| --- | --- | --- |
| Run: `facts`, no `fact` per condition, definition reference | `automation-rules-engine-run.function.spec.ts` | `pnpm --filter aurora-back test src/@app/automation/` |
| Content hash | new `automation-rules-engine-content-hash.function.spec.ts` | same |
| Adapter: entity lookup, decision insert in the run transaction, context, mapping | `automation-rules-engine-evaluator.adapter.spec.ts` | `pnpm --filter aurora-back test src/@bridges/automation/` |
| Portal evaluation service: account passed, no recorder | `business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts` | `pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/` |
| Timeline projection and rendering | `purchase-invoice-header-timeline.view.spec.ts`, `purchase-invoice-header-timeline.component.spec.ts` | `pnpm --filter aurora-front test --include <file>` |
| End to end | `test/acceptance/fixture/rules-engine-capability.e2e-spec.ts`, `test/acceptance/business-partner-portal/purchase-invoice-trace.e2e-spec.ts` | the user launches the e2e (they migrate the shared database) |

Files with the `@aurora-catalyst-generated` header are never TDD'd. The DI graph is proven with the
`AppModule` compile probe (`backend/test/app.e2e-spec.ts`), since the adapter gains a dependency on
two more automation services.

### D12 — Documentation

`blueprint/automation/CONTEXT.md` gets a row in its module table. `catalyst-automation` gets a section
"Decision record": what it stores, what it does not (the consumer's effects outside the database, the
`PDF_FORWARD_FAILED` kind of correction, which stays the consumer's), how to read it (by entity and
item; a consumer navigation by `itemId` like `stateHistories`), and its "The engine persists nothing"
bullets are replaced. The skill edit triggers `catalyst-update-skill-registry`.

## Risks / Trade-offs

- [Facts can hold personal or business data (tax ids, amounts) and now persist] → The read API sits
  behind `automation.rulesEngineDecision.get`; the portal reads them only through the invoice header,
  under its own permission; the security review of the change covers the new endpoints. Consumers
  must not declare a secret as a rules field (none does today).
- [A fact that is not JSON-serializable (BigInt, a cyclic object) would fail the insert and the
  evaluation] → Visible failure by design (D3). Current resolvers return strings, numbers, booleans,
  null and lists of them.
- [Unbounded growth: no purge] → About 2–3 decisions per invoice, a few kilobytes each; purge is a
  later piece when a size problem is measured.
- [The `decisions` navigation loads every decision of an invoice] → Same profile as `stateHistories`;
  re-evaluations per invoice are few.
- [Regenerating `business-partner-portal` and `automation` modules rewrites the BC-scope seed,
  navigation and icons with no `.origin`] → Revert those three unless the change owns the line; only
  the new `automation.rulesEngineDecision.*` permissions belong to this change.

## Migration Plan

1. Deploy runs the migration at boot: the decision table is created and `RULE_ACTION` trace rows are
   deleted in one transaction.
2. Rollback: revert the release; the empty decision table is harmless, the deleted `RULE_ACTION` rows
   are not restored (production holds none).
