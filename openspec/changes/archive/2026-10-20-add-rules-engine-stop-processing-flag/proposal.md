## Why

The rules engine runs the actions of every matching rule and never stops (BR-AUTOMATION-RULES-ENGINE-001).
A rule that sends an invoice to review cannot keep later rules (the mail sending, say) from acting
unless every later rule repeats a condition on `STATE`, a condition that is easy to forget and whose
absence fails silently. The owner decided on 2026-10-20 (T-277 exploration, T-299) to give each rule
a "stop here" flag, like Outlook's "Stop processing more rules"; a per-table First Match hit policy was
rejected because it would also cut the mails of a valid invoice.

## What Changes

- New boolean `isStopsEvaluation` on the decision-table row (the authored unit), default `false`, copied
  by the save to the rule the row generates exactly like `isActive`. Declared in
  `rules-engine-definition-row.aurora.yaml` and `rules-engine-rule.aurora.yaml`, regenerated, with one
  Drizzle migration that adds both columns with default `false`.
- Evaluation: when a rule flagged `isStopsEvaluation` matches, its actions run as usual (each in its own
  savepoint, a failure still reported and rolled back alone) and then the evaluation ends: no rule of
  later priority is evaluated in that `evaluate` call, whichever definition it belongs to. The stop
  depends on the match, never on the outcome of the actions; a matched flagged rule with no actions
  also stops. A flagged rule that does not match, or is inactive, stops nothing.
- Result: `AutomationRulesEngineEvaluationResult` gains `stoppedAtRuleId` (`null` when the evaluation
  ran to the end). Rules after the stop are not evaluated and do not appear in `rules[]`.
- Save: the save input row gains a required `isStopsEvaluation` (GraphQL `GraphQLBoolean!`, REST
  required boolean); changing it is a change of the rows part, guarded by
  `automation.rulesEngineDefinitionRow.update` like the active flag.
- Admin panel: the decision-table editor has a per-row "stops here" switch next to the active switch;
  the compact table in the list marks the rows that stop the evaluation with a badge.
- **BREAKING** (API contract): the save input row requires `isStopsEvaluation`; the result type gains a
  required `stoppedAtRuleId`. The only clients are the panel and the fixture e2e, both updated in this
  change; consumers read `result.rules` and keep working.
- Out of scope: per-definition hit policies (the deferred D16 of
  `2026-10-08-add-rules-engine-decision-tables`), and any change to the purchase-invoice trace recorder
  (the trace already shows which rules acted).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `rules-engine`: the evaluation stops after a matching rule flagged `isStopsEvaluation`; the result
  records where it stopped; re-evaluation re-runs the actions of the matching rules it reaches.
- `rules-engine-decision-tables`: a row carries the `isStopsEvaluation` flag, the save copies it to the
  generated rule, and changing it is a rows-part change.
- `rules-engine-admin-panel`: the editor toggles the flag per row and the compact table shows which
  rows stop the evaluation.

## Business rules affected

### Existentes

- deroga BR-AUTOMATION-RULES-ENGINE-001 — the evaluation is no longer unconditionally cumulative: a
  matching rule flagged `isStopsEvaluation` ends it after running its actions.
- mantiene BR-AUTOMATION-RULES-ENGINE-002 — rules are still processed one at a time and a later rule
  still sees the effects of earlier ones; the stop only removes the rules after it.
- mantiene BR-AUTOMATION-RULES-ENGINE-003 — the fact memo is untouched; after a stop no rule reads it.
- mantiene BR-AUTOMATION-RULES-ENGINE-004 — a failed action still rolls back alone and does not stop the
  evaluation by itself; what stops it is the flag of a matched rule, whatever its actions did.
- mantiene BR-AUTOMATION-RULES-ENGINE-008 — re-evaluation still re-runs the actions of the matching
  rules, single pass, no history; "todas las reglas que se cumplen" is bounded by the successor of
  BR-001, which sets which rules an evaluation reaches.
- mantiene BR-AUTOMATION-RULES-ENGINE-014 — priority stays derived; the stop cuts by that priority
  across definitions.
- extiende BR-AUTOMATION-RULES-ENGINE-016 — the rows part also covers the stop flag (new sibling rule
  below).
- extiende BR-AUTOMATION-RULES-ENGINE-021 — the generated rule also copies the row's stop flag (same
  sibling rule below); its case 18 ("aplica COLLECT (BR-001)") now reads against the successor of
  BR-001.

### Nuevas

- en `automation/rules-engine` — Sustituye a BR-AUTOMATION-RULES-ENGINE-001: La evaluación es acumulativa (COLLECT / RULE ORDER) con corte por regla: se ejecutan las acciones de todas las reglas activas que se cumplen, por prioridad numérica ascendente y, a igual prioridad, por `rowId`, nunca en paralelo, hasta la primera regla con la marca «parar aquí» (`isStopsEvaluation`) que se cumple; esa regla ejecuta sus acciones, haya fallado alguna o no, y ninguna regla posterior de la entidad, sea de la tabla que sea, se evalúa ni aparece en el resultado, que registra en `stoppedAtRuleId` la regla que cortó.
- en `automation/rules-engine` — La marca «parar aquí» (`isStopsEvaluation`) se declara en la fila de una tabla de decisión, está desactivada por defecto y el guardado la copia a la regla que genera la fila, como `isActive`; cambiarla es un cambio de la parte de filas y exige `automation.rulesEngineDefinitionRow.update`.

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY: `isStopsEvaluation` is declared in the two YAML files and regenerated; hand
  edits to generated files are reconciled through `.origin`, one file at a time.
- `HR-PERSISTENCE-001` — COMPLY: the write plan adds the flag to the existing `Obj.diffAtomic` deltas
  of the row and of the rule, beside `isActive`.
- `HR-BRIDGES-003` — COMPLY: the result DTO and the evaluator adapter stay in
  `@bridges/automation/rules-engine/`; no new cross-BC import.
- `HR-BARRELS-002` — COMPLY: the `@bridges` module barrel keeps exposing contracts only; the adapter
  stays in its sub-barrel.
- `HR-BARRELS-005` — COMPLY: new imports go through the module or public sub-barrel; the deliberate
  leaf-path imports inside `automation` are not touched.
- `HR-FLOWS-001` — COMPLY: no new flow; the save stays the single composite handler.
- `HR-ACL-001` — COMPLY: the adapter maps the generated rule's `isStopsEvaluation` field directly; no
  `as unknown as` double cast.

## Impact

- **YAML (`blueprint/automation/`)**: `rules-engine-definition-row` and `rules-engine-rule` gain
  `isStopsEvaluation`. Regenerated backend modules (never the frontend of either), GraphQL types,
  `aurora.types.ts`, one Drizzle migration with the two columns.
- **Backend `@app/automation/shared/`**: run function (stop), write plan (copy and delta), permission
  parts (rows part), persisted-state reading and definition types.
- **Backend `@app/automation/rules-engine-definition/` and `@api/automation/rules-engine-definition/`**:
  save handler mapping, hand-written GraphQL save input and REST DTO.
- **Backend `@bridges/automation/rules-engine/`**: result DTO (`stoppedAtRuleId`), evaluator adapter
  (maps the flag into the run input).
- **Frontend `automation/rules-engine-definition/`**: GraphQL query, derive (draft, payload, dirty
  check), editor switch, compact-table badge; `frontend/public/i18n/automation/{en,es}.json`.
- **Tests**: unit specs of the touched functions and components, and
  `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts`.
- **Docs**: `blueprint/automation/CONTEXT.md`, `backend/.claude/skills/catalyst-automation/SKILL.md`,
  the business-rules catalog via `/business-rules:promote`.
