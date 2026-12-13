# Proposal

## Why

The rules engine runs the actions of each matched rule before it evaluates the next rule, and clears
the fact memo afterwards, so a later rule decides on the effects of earlier ones
(BR-AUTOMATION-RULES-ENGINE-002 and -003). That chaining is the only engine decision whose cost grows
with every new table and every new action type, and it blocks every planned piece of the engine
(pure decisions, simulator, conflict analysis, agents: doc-19 §4, piece P1). The measurement of
2026-12-13 (doc-19 §5) found 0 real dependencies on it in local and acme development, while code has
started to lean on it: the BPP `APPROVE` reads the persisted state to fail after a `HOLD` or a
`REVIEW` of the same evaluation. Removing it now costs nothing in data; later it would cost a
migration of real tables.

## What Changes

- **One `evaluate` call is one step with two phases.** COLLECT: rules are evaluated by ascending
  priority (ties by `rowId`) against one frozen view of the facts; the fact memo is never cleared
  during the step, and no action runs while rules are evaluated. Collection ends at the first matched
  rule flagged `isStopsEvaluation` (that rule is collected; later rules are neither evaluated nor
  reported). APPLY: the actions of every collected rule run in priority order, then action `sort`,
  then `rowId`, each in its own savepoint, exactly as today. **BREAKING** (semantic, engine-wide): a
  rule no longer sees the effect of an action of the same evaluation. Measured: no real table depends
  on it.
- **Steps between tables stay what they are today**: separate `evaluate` calls. BPP `PROCESSING`
  already evaluates the supplier-identification table and then the business table in two calls, so
  the business table still sees the supplier the identification step associated.
- **Declared exclusion between action types.** The action declaration of the evaluator port gains an
  optional `excludes?: readonly string[]` (additive). Before APPLY, the engine does not run an action
  whose `excludes` names the action type code of any OTHER action collected in the same step; it
  reports it with the new status `excluded` and the error code `ACTION_EXCLUDED`, naming the
  excluding actions and their rules. The engine infers nothing: only declared exclusions apply. The
  registrar rejects at boot an `excludes` entry that names the action itself or a code the entity
  does not offer.
- **BPP `APPROVE` declares `excludes: ['HOLD', 'REVIEW']`** and drops its persisted-state guard. An
  `APPROVE` collected with a `HOLD` or a `REVIEW` is never run, whatever the outcome of those actions:
  when the `HOLD` fails, the invoice stays in `PROCESSING` and the trace shows the `HOLD` failed with
  its error and the `APPROVE` excluded.
- The new status reaches the invoice trace unchanged (the recorder copies `status` and `error`) and
  the invoice timeline renders it with its own colour and translated label (`es`, `en`).
- Docs and comments that describe chaining are rewritten: run function, port JSDoc, BPP registration
  and fields service headers, `catalyst-automation` skill, automation `CONTEXT.md`, the automation
  manual chapter of decision tables, the BPP manual chapter of the invoice (trace statuses).
- Not built (measured, recorded in design.md): deferring a non-undoable send action after commit. No
  action type sends inside `execute` today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `rules-engine`: evaluation becomes collect-then-apply over a frozen fact view (replaces
  rule-by-rule chaining and the memo refresh); the stop flag cuts the collection; the result reports
  the new `excluded` status; new requirement for declared exclusion between action types.
- `rules-engine-consumer`: the consumer may declare `excludes` on an action; the guidance on resolving
  facts from persisted state is no longer about seeing earlier actions; the fixture proof covers a
  later rule NOT seeing an earlier rule's effect.
- `rules-engine-decision-tables`: the hit-policy description states that matched rows are collected
  first and their actions applied afterwards.
- `business-partner-portal-purchase-invoice-lifecycle`: `APPROVE` collected with `HOLD` or `REVIEW` in
  the same evaluation is excluded (not failed), including when the `HOLD` fails.
- `business-partner-portal-purchase-invoice-identification`: a later identification rule of the same
  evaluation no longer sees an earlier association; the business table, a later step, still does.

## Processes affected

- `business-partner-portal.review-supplier-invoice` — changes: its `rules` list cites
  BR-BPP-PURCHASE-INVOICE-HEADER-054, which this change derogates; after `/business-rules:promote` it
  cites the successor. Steps unchanged.
- `automation.author-decision-table` — unchanged: it cites BR-AUTOMATION-RULES-ENGINE-027, which this
  change extends but does not derogate.

## Business rules affected

### Existentes

- deroga BR-AUTOMATION-RULES-ENGINE-002 — una regla ya no ve los efectos de las anteriores de la
  misma evaluación: primero se recogen las reglas cumplidas y después se aplican sus acciones.
- deroga BR-AUTOMATION-RULES-ENGINE-003 — la memoria de hechos ya no se vacía tras una regla que
  actuó: es una vista fija durante todo el paso.
- extiende BR-AUTOMATION-RULES-ENGINE-027 — las acciones de las reglas recogidas se aplican en su
  orden salvo las excluidas por declaración (regla hermana nueva abajo); el corte por
  `isStopsEvaluation` corta la recolección y no cambia de significado.
- mantiene BR-AUTOMATION-RULES-ENGINE-004 — cada acción aplicada sigue en su punto de guardado y un
  fallo no impide las demás; una acción excluida no es un fallo.
- mantiene BR-AUTOMATION-RULES-ENGINE-005 — los códigos no inscritos siguen dando error explícito;
  `ACTION_EXCLUDED` es otro resultado explícito, de la regla nueva.
- mantiene BR-AUTOMATION-RULES-ENGINE-008 — pasada única y re-evaluación sin historial; su caso 3 (una
  regla anterior no se reevalúa) sigue igual.
- mantiene BR-AUTOMATION-RULES-ENGINE-018 — campos de línea, sin cambios.
- mantiene BR-AUTOMATION-RULES-ENGINE-031 — `MOVE_TO_STATE`: dos movimientos del mismo campo en la
  fase de aplicación siguen partiendo del estado que dejó el anterior.
- deroga BR-BPP-PURCHASE-INVOICE-HEADER-049 — su caso 9 («`APPROVE` tras `HOLD` o `REVIEW` falla»)
  pasa a «`APPROVE` recogido con `HOLD` o `REVIEW` en el mismo paso se excluye».
- deroga BR-BPP-PURCHASE-INVOICE-HEADER-054 — `APPROVE` deja de comprobar el estado guardado; la
  protección frente a `HOLD`/`REVIEW` del mismo paso es la exclusión declarada.
- mantiene BR-BPP-PURCHASE-INVOICE-HEADER-053 — la tabla de negocio solo se evalúa tras tomar la
  factura en `PROCESSING`; es lo que hace innecesaria otra guarda en `APPROVE`.

### Nuevas

- en `automation/rules-engine` — Sustituye a BR-AUTOMATION-RULES-ENGINE-002 y -003: una llamada a
  `evaluate` es un paso en dos fases; primero se recogen, por prioridad ascendente y `rowId`, las
  reglas que se cumplen contra una vista fija de los hechos (cada hecho se resuelve como máximo una
  vez y la memoria no se vacía en el paso), hasta la primera cumplida con «parar aquí» incluida;
  después se aplican las acciones de las reglas recogidas en orden de prioridad, `sort` y `rowId`,
  cada una en su punto de guardado; ninguna condición ve el efecto de una acción del mismo paso.
- en `automation/rules-engine` — Exclusión declarada entre tipos de acción: una acción cuyo tipo
  declara `excludes` no se ejecuta si en el mismo paso se recogió otra acción de un tipo que esa
  lista nombra, sea cual sea el resultado de esa otra acción; se informa con estado `excluded` y
  error `ACTION_EXCLUDED`, nombrando las acciones y reglas que la excluyen; el motor no deduce
  ninguna exclusión, y el registro rechaza al arrancar un `excludes` que nombra la propia acción o un
  tipo que la entidad no ofrece.
- en `business-partner-portal/purchase-invoice-header` — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-049:
  la tabla de negocio solo se evalúa en `PROCESSING` sin issues, ofrece `REVIEW`, `HOLD`, `APPROVE`,
  `DELETE` y `FORWARD_PDF`, no ofrece `MOVE_TO_STATE` ni `STATE`, y un `APPROVE` recogido en el mismo
  paso que un `HOLD` o un `REVIEW` se excluye.
- en `business-partner-portal/purchase-invoice-header` — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-054:
  `HOLD` pone `HELD` y pasa a `BLOCKED`; la liberación quita `HELD` y pasa a `APPROVED`; `APPROVE`
  declara que lo excluyen `HOLD` y `REVIEW` y mueve por la arista automática desde el estado
  guardado; si el `HOLD` falla y el `APPROVE` se excluye, la factura sigue en `PROCESSING` y la traza
  muestra las dos.

## Harness rules applicable

- `HR-BRIDGES-004` — COMPLY: the port change (`excludes`, `excluded`, `ACTION_EXCLUDED`) stays in
  `@bridges/automation/rules-engine/ports/`; no new cross-BC import.
- `HR-BARRELS-002` — COMPLY: the `@bridges` module barrel keeps exposing contracts only; the adapter and
  validator stay in their sub-barrel.
- `HR-BARRELS-005` — COMPLY: imports go through the existing module or public sub-barrels; the
  deliberate leaf-path imports inside `automation` and BPP are not touched.
- `HR-ACL-001` — COMPLY: the adapter passes the consumer's action declaration through as is; no
  `as unknown as` double cast.
- `HR-CODEGEN-001` — COMPLY: no YAML or generated file changes; every touched file is hand-written.
- `HR-PERSISTENCE-001` — COMPLY: no persistence delta is computed or changed.
- `HR-FLOWS-001` — COMPLY: no new flow or handler; the evaluation stays behind the existing port.

## Impact

- Backend, `automation`: `automation-rules-engine-run.function.ts` (two phases, exclusion), its spec;
  the evaluator adapter (passes `excludes` through `findAction`) and its spec; the declaration
  validator (rejects an invalid `excludes`) and its spec; port DTOs (`excludes`, `excluded`,
  `ACTION_EXCLUDED`) and the evaluator port JSDoc.
- Backend, `business-partner-portal`: the business-table registration (`APPROVE` `excludes`, guard
  removed, header comment), the fields service header comment, the trace recorder and evaluation
  service specs (the excluded action is recorded and nothing after commit fires for it).
- Backend acceptance: `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts` tests that
  assert chaining are rewritten to the step semantics.
- Frontend, BPP invoice timeline: one colour and two translations for `excluded`. No GraphQL change
  (the trace `detail` is JSON).
- Docs: `catalyst-automation` skill (then the skill registry), `blueprint/automation/CONTEXT.md`, the
  automation and BPP manual chapters (`es`, `en`); the CLI mirror under `packages/cli/src/templates/`
  is regenerated by the packager.
- Data: none. No migration, no YAML, no `catalyst generate`. The doc-19 annex query is rerun locally
  and on acme development before merge to confirm 0 real dependencies.
