## Why

The rules editor renders every `TEXT` action parameter with a single-line input, so the `body` of a
`FORWARD_PDF` rule (Backlog T-257) cannot hold line breaks: greeting, paragraph and signature reach the
recipient on one line. `TEXT` cannot simply become a textarea, because the same control also edits the
values of text conditions (Backlog T-302).

## What Changes

- The rules engine gains a new action-parameter type, `MULTILINE_TEXT`: a string whose line breaks are
  part of the value. It is a parameter type only, never a field value type, so condition values keep
  their single-line control.
- The boot declaration validator accepts `MULTILINE_TEXT` as a known parameter type; like `TEXT`, it
  forbids an options resolver.
- The definition save validates a `MULTILINE_TEXT` parameter as a string, the same check as `TEXT`.
- The rules editor renders a `MULTILINE_TEXT` parameter with a textarea that keeps the line breaks the
  user types. `TEXT` parameters and text condition values keep the single-line input.
- The `business-partner-portal` declaration of `FORWARD_PDF` declares its `body` parameter as
  `MULTILINE_TEXT`. The forwarder already sends the body as plain text, so the line breaks of the rule
  reach the mail unchanged.
- No migration: parameter types live in the action type's `parameters` jsonb, which the registrar
  rewrites at boot; stored `body` values are strings and stay valid.
- The name states the property that separates the type from `TEXT` (line breaks), not length: `TEXT`
  parameters already have no length limit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `rules-engine`: the typed vocabulary admits `MULTILINE_TEXT` as a parameter type (never a field
  value type) and forbids an options resolver on it.
- `rules-engine-decision-tables`: the save validates a `MULTILINE_TEXT` parameter as a string.
- `rules-engine-admin-panel`: a `MULTILINE_TEXT` parameter is edited with a textarea that keeps line
  breaks; `TEXT` stays a single-line input.
- `business-partner-portal-purchase-invoice-identification`: the `FORWARD_PDF` `body` parameter is
  `MULTILINE_TEXT` and the forwarded mail keeps its line breaks.

## Business rules affected

- `BR-AUTOMATION-RULES-ENGINE-025` — deroga: its statement lists the parameter types (`TEXT`, `NUMBER`,
  `EMAIL_LIST`, `OPTIONS`, `REFERENCE`); a successor adds `MULTILINE_TEXT`, validated as a string.
- `BR-AUTOMATION-RULES-ENGINE-024` — mantiene: the registrar still rewrites `parameters` from code and
  allows an options resolver only on `OPTIONS` and `REFERENCE`; `MULTILINE_TEXT` falls under that rule
  with no change to its text.

### Nuevas

- en `automation/rules-engine` — Sustituye a BR-AUTOMATION-RULES-ENGINE-025: Los valores de condición, cada elemento de una lista de valores y los parámetros de acción se validan contra el tipo que declara el código antes de escribir; un valor `BOOLEAN` solo puede ser `true` o `false`, un parámetro `MULTILINE_TEXT` es una cadena como `TEXT`, y una lista vacía o con un elemento vacío se rechaza.

## Harness rules applicable

- `HR-BRIDGES-003` COMPLY — the new type is a value of the existing port union in
  `@bridges/automation/rules-engine/ports`; no new port or adapter.
- `HR-BARRELS-002` COMPLY — no new export; the port barrel already exposes the union.
- `HR-BARRELS-005` COMPLY — no new import paths are introduced.
- `HR-CODEGEN-001` COMPLY — no generated file is touched; the frontend `PARAMETER_TYPE` constant and the
  cell component are hand-written.
- `HR-ACL-001` COMPLY — no cast is added; `MULTILINE_TEXT` is part of the declared type union.
- `HR-PERSISTENCE-001` COMPLY — no persistence delta is computed or changed.
- `HR-FLOWS-001` COMPLY — no flow or composite handler is touched.

## Impact

- Backend: `@bridges/automation/rules-engine` (port union, declaration validator),
  `@app/automation/shared/functions` (save validation), the purchase invoice header rules engine
  registration in `business-partner-portal`.
- Frontend: `automation/rules-engine-definition` (`PARAMETER_TYPE`, `CELL_CONTROL`, the cell component
  with an `hlmTextarea`).
- Public contract: `AutomationRulesEngineParameterType` gains a value; existing consumers compile
  unchanged.
- Docs: `backend/.claude/skills/catalyst-automation/SKILL.md` (plus the skill registry regeneration),
  `blueprint/automation/CONTEXT.md`, the business rules catalog of `automation/rules-engine`.
- Data: none; no migration.
