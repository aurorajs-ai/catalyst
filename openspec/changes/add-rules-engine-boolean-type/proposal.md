## Why

The rules engine knows only `TEXT`, `NUMBER`, `OPTIONS` and `REFERENCE`, so a yes/no fact is published
as `TEXT` (the author types `true` by hand) or as an `OPTIONS` field with two invented options (T-277's
discrepancies), and the editor offers every operator for every field type, so `IN` or `EXISTS` can be
picked where they mean nothing. A first-class `BOOLEAN` type with a yes/no control, and operators that
declare which value types they accept, close both gaps before more consumers copy the workarounds.

## What Changes

- New field value type `BOOLEAN`: a consumer declares it, its resolver returns `true` or `false` (or
  `null` when the item has no value), and a condition cell on it stores `'true'` or `'false'`. The save
  rejects any other value. `BOOLEAN` takes no allowed values and has no options resolver.
- `BOOLEAN` is a field type only: it is explicitly excluded from the action parameter types.
- Every operator declaration carries a REQUIRED `valueTypes` list (no default, no inference). The boot
  fails on a missing, empty or unknown list. The registrar persists it in a new read-only column of the
  operator catalog and rewrites it on every boot when it differs, like `valueKind`.
- Built-in operators: `EXISTS`, `NOT_EXISTS`, `IN` and `NOT_IN` declare `TEXT`, `NUMBER`, `OPTIONS` and
  `REFERENCE` (behaviour unchanged); `EQUALS` and `NOT_EQUALS` declare those four plus `BOOLEAN`.
- The save rejects a condition column whose operator does not declare its field's value type, with a
  new translated error.
- Admin panel: the operator dropdown of a condition column offers only the operators whose
  `valueTypes` include the column field's type; a `BOOLEAN` cell is a yes/no control; the client checks
  mirror the two new server checks.
- Purchase invoice (business-partner-portal): `BOOLEAN` custom fields (header and line) are published
  as `BOOLEAN` instead of `TEXT`, and T-277's discrepancy fields become `BOOLEAN` fields instead of
  `OPTIONS` with Yes/No options. Existing rules keep their result because the evaluator compares the
  text form (`true` equals `'true'`).
- **BREAKING** (code contract): `AutomationRulesEngineOperatorDeclaration` gains a required
  `valueTypes`. Only the built-in registration declares operators today, so no consumer breaks.
- Out of scope: `SUPPLIER_EXISTS` and `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY` stay `TEXT`; no "stop here"
  flag (T-299); no panel polish (T-251); no data migration of stored cells or rules.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `rules-engine`: the typed vocabulary gains `BOOLEAN` for fields (not for parameters); every operator
  declares the value types it accepts, validated at boot and synced to the catalog as code-owned
  metadata.
- `rules-engine-decision-tables`: the save validates that a condition column's operator declares its
  field's value type, that a `BOOLEAN` value is `'true'` or `'false'`, and forbids allowed values on any
  type other than `TEXT` and `NUMBER`.
- `rules-engine-admin-panel`: the operator dropdown is filtered by the field's value type, a `BOOLEAN`
  cell is a yes/no control, and the client checks flag an operator that does not accept the field type
  and a `BOOLEAN` value other than yes or no.
- `business-partner-portal-purchase-invoice-identification`: `BOOLEAN` custom fields (header and line)
  and every discrepancy field are published as `BOOLEAN` fields.

## Business rules affected

### Existentes

- deroga BR-AUTOMATION-RULES-ENGINE-020 — the code-owned metadata the registrar rewrites now also
  includes the operator's `valueTypes`, and an operator declaration without a valid `valueTypes` list
  fails the boot.
- deroga BR-AUTOMATION-RULES-ENGINE-022 — the list of declared types gains `BOOLEAN`, whose condition
  value must be `'true'` or `'false'`; allowed values are forbidden on every type other than `TEXT` and
  `NUMBER`.
- mantiene BR-AUTOMATION-RULES-ENGINE-023 — the `valueKind` guard is unchanged; the type check is a
  sibling rule (see Nuevas).
- mantiene BR-AUTOMATION-RULES-ENGINE-018 — a `BOOLEAN` line field is evaluated position by position
  like any other type.
- mantiene BR-AUTOMATION-RULES-ENGINE-019 — `IN` and `NOT_IN` keep their text comparison; they simply
  do not accept `BOOLEAN` fields.
- deroga BR-BPP-PURCHASE-INVOICE-HEADER-032 — `BOOLEAN` custom fields (header and line) are published as
  `BOOLEAN` instead of `TEXT`, and the discrepancy fields as `BOOLEAN` instead of `OPTIONS` Yes/No.
  BR-032 is T-277's successor of BR-BPP-PURCHASE-INVOICE-HEADER-025; it becomes the active rule when
  T-277 merges, which the last task group of this change requires before archive.
- mantiene BR-BPP-PURCHASE-INVOICE-HEADER-033 — when a discrepancy is `true` does not change, only its
  type.

### Nuevas

- en `automation/rules-engine` — El registro asegura en cada arranque el catálogo del motor: crea lo que falta y nunca borra; el identificador se fija al crear, la etiqueta es del cliente y los metadatos que declara el código (`valueType` e `isLine` del campo, `parameters` del tipo de acción, `valueKind` y `valueTypes` del operador) son del código y el registro los reescribe.
- en `automation/rules-engine` — Los valores de condición, cada elemento de una lista de valores y los parámetros de acción se validan contra el tipo que declara el código antes de escribir; un valor `BOOLEAN` solo puede ser `true` o `false`, y una lista vacía o con un elemento vacío se rechaza.
- en `automation/rules-engine` — Una columna de condición solo usa un operador que declara el tipo de valor de su campo; el guardado rechaza cualquier otra combinación antes de escribir.
- en `business-partner-portal/purchase-invoice-header` — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-032: la tabla de negocio publica los campos personalizados `BOOLEAN` de cabecera y de línea y los campos de discrepancia como campos `BOOLEAN`, y las reglas guardadas con `true` o `false` dan el mismo resultado.

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY: `BOOLEAN` and the operator's `valueTypes` are declared in the YAML and
  regenerated; hand edits to generated files are reconciled through `.origin`.
- `HR-PERSISTENCE-001` — COMPLY: the registrar syncs `valueTypes` with `Obj.diffAtomic`, on the same
  path that syncs `valueKind`, with the label absent from the delta.
- `HR-BRIDGES-003` — COMPLY: the declaration DTO, the boot validator and the registrar stay in
  `@bridges/automation/rules-engine/`; no new cross-BC import.
- `HR-BARRELS-002` — COMPLY: the `@bridges` module barrel keeps exposing contracts only; adapters stay
  in their sub-barrel.
- `HR-BARRELS-005` — COMPLY: new imports go through the module or public sub-barrel; the deliberate
  leaf-path imports inside `automation` are not touched.
- `HR-FLOWS-001` — COMPLY: no new hand-written flow; the save stays the single composite handler.
- `HR-ACL-001` — COMPLY: no `as unknown as` double cast; the catalog service maps the canonical
  `@api/graphql` operator type.

## Impact

- **YAML (`cliter/automation/`)**: `rules-engine-field` (`valueType` gains `BOOLEAN`),
  `rules-engine-operator` (new `valueTypes`, `readOnly`). Regenerated back and front modules, GraphQL
  types, `aurora.types.ts`, and one Drizzle migration that adds the operator column.
- **Backend `@bridges/automation/rules-engine/`**: declaration DTO (value, parameter and operator
  types), boot validator, registrar (`valueTypes` sync).
- **Backend `@app/automation/shared/`**: built-in operator registration, definition catalog service,
  definition validation function; `backend/src/i18n/{en,es}/automation.json` (two new keys).
- **GraphQL API**: `BOOLEAN` in the field value type enum; `valueTypes` on the operator type (additive,
  read-only).
- **Frontend `automation/`**: regenerated `rules-engine-field` and `rules-engine-operator` modules;
  the decision-table editor, cell component and derive file; `frontend/public/i18n/automation/{en,es}.json`.
- **business-partner-portal**: the header rules-engine registration (before T-277) and the
  dictionary-fields service (after T-277), with their specs.
- **Docs**: `cliter/automation/CONTEXT.md`, `backend/.claude/skills/catalyst-automation/SKILL.md`,
  the business-rules catalog via `/business-rules:promote`.
- **Dependency**: T-277 must be merged into `main` before the last task group and before archive.
