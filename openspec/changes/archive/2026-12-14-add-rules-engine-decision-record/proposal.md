## Why

The rules engine returns what one evaluation did and keeps nothing, so every consumer builds its own
record. The portal did it with its `RULE_ACTION` trace: one row per executed action, without the input
facts, without the rules that did not match and without any reference to the table that was used. Today
nobody can explain, with facts, why a rule held or did not hold for an invoice. This is piece P2 of the
rules-engine evolution (doc-19 §4, context task T-492); piece E (versions) and G2 (the engine calls an
agent) build on it.

## What Changes

- **New engine record, owned by `automation`.** Every `evaluate` call writes ONE decision row: the
  entity and item it evaluated, the account that caused it, a content hash of the active rules it
  loaded, the rule the collection stopped at, a map of every fact resolved in the step (also the facts
  only an action read), and a snapshot of every evaluated rule (matched or not) with its conditions
  (operands and outcome) and, for a matched rule, its actions (parameters, status, output, error). The
  row is written inside the evaluation's transaction, after the actions are applied, always, with no
  consumer-specific exception. Rows are never edited or deleted.
- **New module `automation/rules-engine-decision`** (architectural artifact; explicit human consent
  given on 2026-12-14). Read-only API: the generated queries only; no create, update or delete for
  clients.
- **Table reference = content hash only.** SHA-256 of a canonical serialization of the active rules
  loaded for the evaluation. No `version` field until piece E exists.
- **BREAKING (port, one consumer):** `IAutomationRulesEngineEvaluator.evaluate` receives the account
  that caused the evaluation; the result gains a `facts` map and each rule result gains its
  `definitionId` and `definitionRowId`; the per-condition `fact` leaves the result (no consumer reads
  it — measured).
- **BREAKING (portal):** the `RULE_ACTION` trace is replaced by the engine record. The value leaves the
  `eventType` enum of `purchase-invoice-trace` and every generated echo; the migration that creates the
  decision table deletes the existing `RULE_ACTION` rows (production holds no data). The portal
  recorder service, its spec and its wiring are removed.
- **Portal invoice header** gains the cross-bounded-context navigation `decisions` (by `itemId`, no
  foreign key), the same shape as `stateHistories`.
- **Invoice timeline:** one entry per decision. First level, always visible: the actions (rule, action
  type, status, parameters, error), as the trace shows them today. Second level, collapsed by default:
  why — every evaluated rule with its conditions, operand, fact and outcome. A decision where no rule
  matched is shown too. The title tells the invoice table from the supplier-identification table.
- **Retention:** decisions are kept, also for an invoice a rule `DELETE` or the API deletes, as the
  state history is today. Purge and archive policies are out of scope.
- **Correction to the task text:** the PDF forwarder does NOT read `RULE_ACTION`; only its doc comments
  mention it (`business-partner-portal-purchase-invoice-header-pdf-forwarder.service.ts:10, 23-25`).
  Only those comments change: the "the action still says succeeded" semantic now refers to the
  decision record.

## Capabilities

### New Capabilities

None. The decision record is behavior of the engine, so it lives in `rules-engine`.

### Modified Capabilities

- `rules-engine`: the evaluation result carries the facts map and the definition reference of each
  rule; the engine records every decision (new requirements) instead of persisting nothing.
- `rules-engine-consumer`: the consumer passes the account that caused the evaluation and no longer
  logs the result to get a trace; it reads the engine's record by entity and item.
- `business-partner-portal-purchase-invoice-lifecycle`: excluded and failed business actions are read
  from the engine's decision, not from a `RULE_ACTION` trace; both tables of an invoice leave one
  decision per evaluation, kept after the invoice is deleted.
- `business-partner-portal-purchase-invoice-review`: the timeline shows the engine's decisions with
  their reasons; the save records no decision.

## Processes affected

- `business-partner-portal.review-supplier-invoice` — changes: its `rules` list cites
  BR-BPP-PURCHASE-INVOICE-HEADER-089, which this change derogates; after `/business-rules:promote` it
  cites the successor. Steps unchanged.
- `automation.author-decision-table` — unchanged: it cites none of the derogated rules, and authoring
  a table does not change.

## Business rules affected

### Existentes

- deroga BR-AUTOMATION-RULES-ENGINE-008 — el motor deja de «no guardar historial»: registra cada
  decisión; la re-evaluación sin deduplicar y la pasada única no cambian.
- deroga BR-BPP-PURCHASE-INVOICE-HEADER-022 — deja de nombrar las filas `RULE_ACTION` y su supresión
  tras un `DELETE`; las decisiones del motor se conservan como el historial de estados.
- deroga BR-BPP-PURCHASE-INVOICE-HEADER-088 — su cascada termina en «un `RULE_ACTION` por acción» y su
  caso 15 registra la acción excluida como `RULE_ACTION`; ahora es la decisión del motor.
- deroga BR-BPP-PURCHASE-INVOICE-HEADER-089 — «la traza muestra las dos» pasa a «la decisión del motor
  registra las dos».
- mantiene BR-AUTOMATION-RULES-ENGINE-032 — la memoria de hechos del paso no cambia; el resultado solo
  la expone.
- mantiene BR-AUTOMATION-RULES-ENGINE-027 — recogida y corte por `isStopsEvaluation`; la decisión
  guarda la regla del corte.
- mantiene BR-AUTOMATION-RULES-ENGINE-004 — cada acción en su punto de guardado; la decisión se escribe
  fuera de ellos, después de aplicar.
- mantiene BR-AUTOMATION-RULES-ENGINE-033 — la exclusión declarada; la decisión guarda la acción
  `excluded`.
- mantiene BR-BPP-PURCHASE-INVOICE-HEADER-021 — el borrado del documento enlazado no cambia.

### Nuevas

- en `automation/rules-engine` — Sustituye a BR-AUTOMATION-RULES-ENGINE-008: re-evaluar un elemento
  vuelve a ejecutar las acciones de todas las reglas que se cumplen; el motor no deduplica ni lee su
  registro para decidir; la evaluación es de una sola pasada.
- en `automation/rules-engine` — El motor registra cada decisión: una fila por llamada a `evaluate`,
  en la transacción de la evaluación y después de aplicar las acciones, con la entidad, el elemento,
  la cuenta, el hash del contenido de las reglas activas usadas, la regla del corte, los hechos
  resueltos en el paso y todas las reglas evaluadas con sus condiciones y acciones; se escribe
  siempre, sin excepción por consumidor, y no se edita ni se borra.
- en `business-partner-portal/purchase-invoice-header` — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-022:
  borrar una factura borra en la misma transacción sus líneas, los impuestos de esas líneas, su
  desglose y sus trazas; las decisiones del motor y el historial de estados de la factura se conservan.
- en `business-partner-portal/purchase-invoice-header` — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-088:
  igual que -088, con la cascada terminando en la decisión del motor (una por evaluación, con cada
  acción `succeeded`, `failed` o `excluded`) en lugar de un `RULE_ACTION` por acción.
- en `business-partner-portal/purchase-invoice-header` — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-089:
  igual que -089, y si el `HOLD` falla y el `APPROVE` se excluye, la decisión del motor registra las
  dos.

## Harness rules applicable

- `HR-BRIDGES-004` — COMPLY: the port change stays in `@bridges/automation/rules-engine/ports/` and the
  decision is written by the supplier adapter; the cross-bounded-context `decisions` navigation is a
  declarative persistence relation declared in the package manifest and its generated assembly point
  (E2), with `avoidConstraint` and no import from `@app` to `@app`.
- `HR-BARRELS-002` — COMPLY: the `@bridges` module barrel keeps exposing contracts only (port, DTOs);
  the adapter stays in its sub-barrel.
- `HR-BARRELS-005` — COMPLY: new imports go through module or public sub-barrels; the deliberate
  leaf-path imports inside `automation` are not "tidied".
- `HR-CODEGEN-001` — COMPLY: the new module and every YAML echo come from `catalyst generate`; any
  `.origin` is reconciled file by file.
- `HR-PERSISTENCE-001` — COMPLY: the decision is an insert; no update delta is computed.
- `HR-FLOWS-001` — COMPLY: no new hand-written flow or composite handler; the record is written by the
  existing evaluator adapter.
- `HR-ACL-001` — COMPLY: the adapter maps the generated rule model to the run input and the jsonb
  snapshot with typed projections; no `as unknown as` double cast.
- `HR-MODULES-001` — COMPLY: the portal module only loses the recorder provider; no shadow module.

## Impact

- **Schemas:** new `blueprint/automation/rules-engine-decision.module.yaml`;
  `blueprint/business-partner-portal/purchase-invoice-header.module.yaml` (`decisions` navigation);
  `blueprint/business-partner-portal/purchase-invoice-trace.module.yaml` (`RULE_ACTION` out of the enum
  and of the descriptions); package manifests `blueprint/packages/automation.yaml` and
  `blueprint/packages/business-partner-portal.yaml`.
- **Backend:** generated `@app/automation/rules-engine-decision/` and `@api/automation/rules-engine-decision/`;
  `@app/automation/shared/functions/automation-rules-engine-run.function.ts` (facts, definition
  reference); a pure content-hash function; `@bridges/automation/rules-engine/` (port, result DTO,
  evaluator adapter); portal rules-evaluation service, PDF forwarder comments, recorder removal and
  `business-partner-portal.module.ts`; regenerated trace echoes (`@api/graphql.ts`, DTOs, field schema);
  `aurora-drizzle-schema.ts`; one Drizzle migration (table + `DELETE` of `RULE_ACTION` rows).
- **Frontend:** `aurora.types.ts`; invoice detail query and resolver relations; timeline view and
  component; trace enum echoes (columns, form, i18n); `business-partner-portal` i18n in `en` and `es`.
- **Docs:** `blueprint/automation/CONTEXT.md` module table; `backend/.claude/skills/catalyst-automation/SKILL.md`
  (and the skill registry); the portal user manual chapter of the invoice in `en` and `es`; doc-19 §2
  and §4; the T-492 criterion for P2.
- **Volume:** about 2–3 evaluations per invoice; the portal tables hold about 7 and 3 rules.
