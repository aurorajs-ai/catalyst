## Why

The rules engine compares one scalar fact with one text value. It cannot evaluate a field position by
position, and it cannot test whether a value belongs to a list. The supplier portal needs both: "if
any invoice line has a locator outside [A, B, C], the invoice goes to review" (T-277, PRD doc-12).
Today an array fact silently misbehaves: `EQUALS` on it is always false and `NOT_EQUALS` always true.

## What Changes

- A field declaration gains an optional `isLine: boolean` (default `false`). A line field's resolver
  returns one value per position. The engine never infers a line field from an array fact.
- A condition on a line field holds when **at least one position** satisfies its operator. Each
  condition of a rule finds its own position: there is no correlation between line conditions (a
  rule with two line conditions may match on two different positions). An empty list of positions
  never holds. Every operator applies per position: `NOT_EQUALS` means "some position differs",
  `NOT_EXISTS` means "some position has no value".
- **BREAKING** — An operator declares `valueKind: NONE | SINGLE | LIST` instead of
  `requiresValue: boolean`, in the registrar declaration, the `rules-engine-operator` table and its
  GraphQL type. The registrar syncs `valueKind` on every boot, like `valueType`.
- Two new built-in operators: `IN` and `NOT_IN` (`valueKind: LIST`). They compare a scalar fact (or
  each position of a line field) with a list by exact text, the same comparison `EQUALS` uses.
- The condition and the decision-table cell gain a `values` column (`varchar(255)[]`) beside
  `value`. A condition carries `value` when its operator is `SINGLE`, `values` when it is `LIST`, and
  neither when it is `NONE`. Saving a definition copies `values` from the cell to the condition.
- Save-time validation checks every element of `values` with the existing per-type rules (length,
  `NUMBER`, the column's allowed values, `OPTIONS` / `REFERENCE` codes), and rejects an empty list.
- The decision-table editor edits `values` with the existing `au-string-list` chips. Changing a
  column's operator to another `valueKind` empties that column's cells.
- A migration adds `is_line`, `values` and `value_kind`, fills `value_kind` for the existing
  operators from `requires_value`, and drops `requires_value`.
- Existing rules and fields give the same result as before: no field is a line field until its
  consumer declares it, and `EQUALS` / `NOT_EQUALS` / `EXISTS` / `NOT_EXISTS` keep their scalar
  semantics.

Out of scope: correlating several line conditions on the same position, OR / nested groups inside a
rule, and publishing the invoice line fields (T-277).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `rules-engine`: pluggable operators gain `valueKind` and the `IN` / `NOT_IN` built-ins; a condition
  carries `value` or `values` by `valueKind`; line fields are evaluated per position; registration
  syncs `isLine` and `valueKind`.
- `rules-engine-consumer`: a consumer may declare a field as a line field.
- `rules-engine-decision-tables`: a condition cell holds `values` for a `LIST` operator, the save
  copies it to the condition and validates every element.
- `rules-engine-admin-panel`: the definition editor offers a list input for `LIST` operators and
  empties a column's cells when its operator changes `valueKind`.

## Business rules affected

- `BR-AUTOMATION-RULES-ENGINE-002` — mantiene (all conditions of a rule must hold; a line condition
  is one condition with its own "some position" quantifier).
- `BR-AUTOMATION-RULES-ENGINE-011` — deroga (the code-owned metadata the registrar rewrites now also
  includes the field's `isLine` and the operator's `valueKind`).
- `BR-AUTOMATION-RULES-ENGINE-012` — deroga (a condition cell carries `value` or `values`, and the
  save copies whichever its operator takes).
- `BR-AUTOMATION-RULES-ENGINE-015` — deroga (every element of a `values` list is validated against
  the declared type, and an empty list is rejected).
- `BR-AUTOMATION-RULES-ENGINE-017` — deroga (a condition carries `value`, `values` or neither
  according to its operator's `valueKind`, instead of "a value if and only if the operator requires
  one").

### Nuevas

- en `automation/rules-engine` — Un campo de línea declarado se evalúa posición a posición: una condición de línea se cumple cuando al menos una posición la cumple, cada condición busca su propia posición y una lista sin posiciones no la cumple nunca.
- en `automation/rules-engine` — Los operadores `IN` y `NOT_IN` comparan por texto exacto el hecho, o cada posición de un campo de línea, con la lista de valores de la condición.
- en `automation/rules-engine` — El registro asegura en cada arranque el catálogo del motor: crea lo que falta y nunca borra; el identificador se fija al crear, la etiqueta es del cliente y los metadatos que declara el código (`valueType` e `isLine` del campo, `parameters` del tipo de acción, `valueKind` del operador) son del código y el registro los reescribe.
- en `automation/rules-engine` — Una definición (tabla de decisión) genera una regla por fila al guardarse; una celda de condición vacía no genera condición y una presente pasa a su condición su `value` o su `values`; las reglas, condiciones y acciones solo se escriben desde su definición.
- en `automation/rules-engine` — Los valores de condición, cada elemento de una lista de valores y los parámetros de acción se validan contra el tipo que declara el código antes de escribir; una lista vacía o con un elemento vacío se rechaza.
- en `automation/rules-engine` — Una condición solo usa campos de la entidad de su regla y lleva `value`, `values` o ninguno según el `valueKind` de su operador; una acción solo usa tipos de acción de la entidad de su regla.

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY: the new columns are declared in the YAML and regenerated; hand edits to
  generated files (save handler, condition create handler) are reconciled through `.origin`.
- `HR-PERSISTENCE-001` — COMPLY: the registrar syncs `isLine` and `valueKind` with `Obj.diffAtomic`,
  the same path that syncs `valueType` today.
- `HR-BRIDGES-003` — COMPLY: the declaration DTO and registrar stay in
  `@bridges/automation/rules-engine/`; no new cross-BC import.
- `HR-BARRELS-002` — COMPLY: the `@bridges` module barrel keeps exposing contracts only; adapters
  stay in their sub-barrel.
- `HR-BARRELS-005` — COMPLY: new imports go through the module or public sub-barrel.
- `HR-FLOWS-001` — COMPLY: no new hand-written flow; the save stays the single composite handler.
- `HR-ACL-001` — COMPLY: no `as unknown as` double cast; the evaluator maps the canonical
  `@api/graphql` types.

## Impact

- **YAML (`blueprint/automation/`)**: `rules-engine-field` (`isLine`), `rules-engine-operator`
  (`valueKind` replaces `requiresValue`), `rules-engine-condition` and
  `rules-engine-definition-cell` (`values`). Regenerated modules and one Drizzle migration with a
  custom backfill.
- **Backend `@bridges/automation/rules-engine/`**: field and operator declaration DTOs, declaration
  validator, registrar (sync of `isLine` and `valueKind`), evaluator adapter (maps `values` and
  `isLine`).
- **Backend `@app/automation/shared/`**: operator functions (`IN`, `NOT_IN`, value signature), the
  run function (per-position evaluation), built-in operator registration, condition guard,
  definition validation, write plan, definition catalog.
- **GraphQL API**: `requiresValue` disappears from the operator type (**BREAKING**, consumed only by
  the admin panel); `values` appears on condition and cell types and on the save input.
- **Frontend `automation/rules-engine-definition/`**: draft cell, control kind, validation and save
  mapping in the derive file; cell and editor components; GraphQL documents; `aurora.types.ts`;
  i18n (`frontend/public/i18n/automation/{en,es}.json`).
- **Consumers**: no consumer registers an operator today, so the `valueKind` rename only touches the
  built-in registration. The purchase-invoice and fixture registrations declare no line field and
  keep their behaviour.
