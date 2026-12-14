## Why

The rules engine records one decision per evaluation (change `add-rules-engine-decision-record`, T-494),
but the only place a person can read it is the timeline of a portal invoice. For any other entity, or
to look across decisions, the record is reachable only through the API or the database: the
`automation` bounded context has no screen for it. The backend is already in place (read-only API,
permissions seeded); only the frontend module was never generated.

## What Changes

- **New read-only list in `automation`** under the "Rules engine" navigation group: one row per
  decision with its date, entity, item, account and the rules that matched, filterable by entity and
  by item. Its navigation entry requires `automation.rulesEngineDecision.access`.
- **New read-only detail of one decision**, reached from the list: the facts of the step and every
  evaluated rule, matched or not, with each condition (field, operator, operand, the fact it read,
  outcome, error) and each action (type, parameters, status, error), in evaluation order. The rule
  the evaluation stopped at is marked.
- **No write is offered anywhere**: no create, edit or delete control, on the list or the detail.
  The data stays protected by `automation.rulesEngineDecision.get`, already enforced by every backend
  resolver and controller; the route carries no `permissionGuard`, as no `automation` route does.
- **YAML front tweak only**: `widget.isListHidden: true` on `facts`, `rules` and `contentHash` of
  `blueprint/automation/rules-engine-decision.module.yaml`, so the generated list does not render two
  JSON blobs and a 64-character hash as columns. No property, relation or operation changes.
- **The detail is its own component** inside the `rules-engine-decision` module. The portal timeline
  is not extracted or touched (decision recorded in `design.md`).
- **User manual**: a new chapter `rules-engine-decision.md` in `blueprint/automation/manual/{es,en}/`.
- **Acceptance criterion #3 of T-496 is reworded** (the orchestrator updates the task) to: «La
  pantalla es solo de lectura; la navegación exige `automation.rulesEngineDecision.access` y los datos
  exigen `automation.rulesEngineDecision.get` en el backend». Reason: the screen follows the
  `automation` permission convention (navigation by `.access`, data by `.get` on the server); the
  original wording implied a route guard on `.get` that no `automation` screen has.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `rules-engine-admin-panel`: gains the read-only decision record screens (list and detail) beside
  the decision-table panel, in the same navigation group and translation scope. The decision record
  itself (what is stored, read-only API) stays in `rules-engine` and does not change.

## Processes affected

None. The screen is a consultation: it adds no step to `automation.shape-lifecycle` or
`automation.author-decision-table`, and reading a decision is not a business end of its own
(`catalyst-processes-guard`, «What a process is»). No guided action is added to
`blueprint/automation/actions.yaml` (the history screen, its read-only precedent, has none either).

## Business rules affected

- `BR-AUTOMATION-RULES-ENGINE-035` — mantiene. The screen only reads decisions by entity and item,
  as the rule states for clients, and offers no create, update or delete. It shows the frozen copy
  of the rules as recorded (case 7) and never resolves the stored rule, definition or row ids
  against the current configuration.

No new rule: the screen introduces no business behavior.

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY. The module is generated with `catalyst generate front module`; the
  read-only detail, the list columns and the actions cell are written in the generated files of the
  module (edited in place), and any later regen reconciles through `.origin`. No parallel module or
  barrel is created.
- `HR-BARRELS-005` — COMPLY. Cross-module imports inside `automation` go through the module barrels
  (`../rules-engine-entity/data-access`, as the generated list already does); no deep path into
  another bounded context.
- `HR-BARRELS-002` — COMPLY. Matched by the `frontend/src/app/domains/admin/apps/**` glob only; the
  change touches no `@bridges/` code.

## Impact

- `blueprint/automation/rules-engine-decision.module.yaml` — `widget.isListHidden` on three properties.
- `frontend/src/app/domains/admin/apps/automation/rules-engine-decision/` — new module (generated,
  then customized: list columns, a "view" row action, read-only detail, pure projection of the
  `facts`/`rules` JSON with its specs).
- `frontend/src/app/domains/admin/apps/automation/automation.routes.ts`, `automation.navigation.ts`,
  `automation-icons.providers.ts`, `automation.types.ts` — list and detail routes, one navigation entry
  in the "Rules engine" group, the `lucideScale` icon.
- `frontend/public/i18n/automation/{en,es}.json`, `frontend/public/i18n/navigation/{en,es}.json`.
- `blueprint/automation/manual/{es,en}/rules-engine-decision.md`.
- No backend, API, permission, migration or dependency change. The security surface is not touched.
