## Context

See proposal.md (Why) for the motivation. The pieces this design moves:

- **Types.** `AutomationRulesEngineValueType` and `AutomationRulesEngineParameterType` live in the
  declaration DTO (`backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-declaration.dto.ts`);
  the parameter type spreads the value type today, so adding `BOOLEAN` to one adds it to the other
  unless it is excluded explicitly. The boot validator mirrors both lists in `VALUE_TYPES` and
  `PARAMETER_TYPES`.
- **Catalog.** `rules-engine-field.valueType` and `rules-engine-operator.valueKind` are `readOnly`
  enums stored as `varchar` (no `pgEnum`, no `CHECK`), written only by the registrar, which syncs
  them on every boot with `Obj.diffAtomic` (BR-AUTOMATION-RULES-ENGINE-020, HR-PERSISTENCE-001).
- **Save.** `automationRulesEngineValidateDefinition` reads fields and operators from the catalog
  service, which reads the PERSISTED rows (not the in-memory registry). `validateColumn` checks the
  column targets; `validateConditionValue` checks each value by field type
  (BR-AUTOMATION-RULES-ENGINE-022).
- **Evaluation.** `EQUALS` compares `automationRulesEngineFactText(fact)` with the stored text, and a
  boolean fact's text form is `'true'`/`'false'`. The evaluator needs no change for `BOOLEAN`.
- **Panel.** The editor lists every operator; `conditionControlKind` picks the cell control by
  `valueKind`, allowed values and field type; `validateDraft` mirrors the server checks. The
  operators come from the generated `rules-engine-operator` `getQuery`, so the regenerated document
  carries any new column.
- **Portal.** On `main` the header registration maps `BOOLEAN` custom fields to `TEXT`
  (`customField`, `...-rules-engine.registration.ts:266-288`). T-277 (branch `task/T-277`, not yet in
  `main`) moves that mapping, for header and line, into
  `...-rules-engine-dictionary-fields.service.ts` and adds the discrepancy fields as `OPTIONS` with
  `YES_NO_OPTIONS`, and derogates BR-BPP-PURCHASE-INVOICE-HEADER-025 with BR-032.

## Goals / Non-Goals

**Goals:**

- `BOOLEAN` is a field type end to end: declaration, catalog, save, editor, evaluation.
- The operator ↔ type compatibility is declared by each operator and enforced at save, with the
  panel offering only valid combinations.
- The portal's yes/no facts use the new type with no change in the result of stored rules.

**Non-Goals:**

- No runtime check in the evaluator for an operator applied to a type it does not declare: a stored
  condition keeps evaluating; the save is the only gate (the panel marks the column on next edit).
- No data migration of stored cells, conditions or catalog rows (production holds no data and the
  stored `'true'`/`'false'` texts already compare equal; the registrar rewrites `valueType` on boot).
- No `BOOLEAN` action parameter and no `BOOLEAN` control for parameters.
- No change to `SUPPLIER_EXISTS` or `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY` (they stay `TEXT`).

## Decisions

### D1. `BOOLEAN` joins the field value type; parameters exclude it by name

Add `'BOOLEAN'` to `AutomationRulesEngineValueType`, to `VALUE_TYPES` and to the `valueType`
`enumOptions` of `cliter/automation/rules-engine-field.aurora.yaml`, then regenerate. Redefine the
parameter type as `Exclude<AutomationRulesEngineValueType, 'BOOLEAN'> | 'EMAIL_LIST'` and
`PARAMETER_TYPES` as the explicit list, so no parameter switch (validation function `:317-358`) and no
parameter control has to handle `BOOLEAN`, and a `BOOLEAN` parameter fails the boot as an unknown
type. `BOOLEAN` is outside `TYPES_WITH_OPTIONS`, so the existing resolver check already forbids an
options resolver on it.

*Alternative rejected:* letting parameters inherit `BOOLEAN`. No action needs it (YAGNI) and it would
force a parameter control and a parameter validation branch with no consumer.

### D2. Operators declare `valueTypes`; required, no default, no inference

`AutomationRulesEngineOperatorDeclaration` gains a REQUIRED `valueTypes:
AutomationRulesEngineValueType[]`. The declaration declares and the framework never infers (golden
rule 1): no default list, no derivation from `valueKind`. The boot validator rejects a missing,
non-array, empty or unknown-type list, naming the operator, before any write
(`assertValidAutomationRulesEngineOperatorDeclaration`). Built-ins: `EQUALS`, `NOT_EQUALS` declare
`TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE`, `BOOLEAN`; `EXISTS`, `NOT_EXISTS`, `IN`, `NOT_IN` declare the
first four, which keeps their behaviour for every existing type. Only the built-in registration
declares operators today, so the required field breaks no consumer.

*Alternatives rejected:* (B) a type → operators table in the engine — the engine would own knowledge
a custom operator must be able to declare for itself; (C) inferring from `valueKind` — `NONE` and
`LIST` say nothing about types, and it violates golden rule 1.

### D3. `valueTypes` is persisted, code-owned metadata of the operator catalog

The save validator and the panel both read operators from the catalog tables, so the list must be a
column, not only in-memory state. Add to `cliter/automation/rules-engine-operator.aurora.yaml`:

```yaml
- name: valueTypes
  type: array
  arrayOptions:
    type: enum
    enumOptions: [TEXT, NUMBER, OPTIONS, REFERENCE, BOOLEAN]
  nullable: false
  readOnly: true
  defaultValue: [TEXT, NUMBER, OPTIONS, REFERENCE]
```

`readOnly` keeps it out of every client input, like `valueKind`. The column default exists only so the
migration can add a `NOT NULL` column to rows that already exist; every boot overwrites it with the
declared list, so it decides nothing (the same pattern, and the same description wording, as
`valueKind`'s `SINGLE` default). Regenerate the back and front modules of `rules-engine-operator` and
generate the migration with `pnpm --filter aurora-back db:generate --name
add-rules-engine-operator-value-types` (it must add only that column). The registrar's
`registerOperator` writes `valueTypes` on create and adds it to the `Obj.diffAtomic` delta beside
`valueKind` (HR-PERSISTENCE-001; arrays are compared atomically, so a reordered list is a change and
is rewritten, which is harmless). The `@rule` of `registerOperator` moves to the successor of
BR-AUTOMATION-RULES-ENGINE-020 once promoted; during apply it keeps citing BR-020.

### D4. The save rejects an operator that does not declare the field's type, at column level

`AutomationRulesEngineDefinitionCatalogService` maps the operator row's `valueTypes` into the
validation catalog. `validateColumn` checks, right after the operator lookup (`:114-117`), that
`operator.valueTypes.includes(field.valueType)`, and otherwise throws
`automationStateMachineBadRequest('rulesEngineDefinitionOperatorTypeMismatch', ..., { columnId,
operatorCode, valueType })`. Checking the column (not the cells) rejects the combination even when
every cell is empty, because the column alone is the configuration error. It is a cheap check, so
it runs before any options resolver (BR-022 case 21 order is preserved). New i18n key in
`backend/src/i18n/{en,es}/automation.json`.

*Alternative rejected:* checking in the condition guard (`assertAutomationRulesEngineCondition`),
which also serves the condition create handler. The API exposes no condition write and the owner
scoped the check to the save; adding it to the guard would widen BR-023 for no incident.

### D5. A `BOOLEAN` value is exactly `'true'` or `'false'`

New branch in `validateConditionValue`: for a `BOOLEAN` field a value other than `'true'` or
`'false'` (exact, lower case, as `String(true)` produces) throws `rulesEngineDefinitionValueNotBoolean`
(`{ columnId, value }`), mirroring `ValueNotNumber`. Allowed values on a `BOOLEAN` column are already
rejected by the existing `takesFreeValue` test in `validateColumn`; only the key's English and Spanish
text ("its field offers options") must be widened to "its field takes no free value". `BOOLEAN` with
a `LIST` operator cannot reach this branch, because no built-in `LIST` operator declares `BOOLEAN`
(D4 rejects it first).

### D6. Panel: filter, yes/no control and mirrored checks in the pure derive file

- **Data.** `RulesEngineCatalog.operators` picks `valueTypes` too; the regenerated
  `rules-engine-operator` document fetches it, so `queryRulesEngineCatalog` needs no hand-written
  query (verify after the regen that the generated fields include `valueTypes`).
- **Filter.** A pure `operatorsForField(catalog, fieldId)` in `rules-engine-definition-panel.derive.ts`
  returns the operators whose `valueTypes` include the field's type (all of them while no field is
  chosen); the editor's `@for` over `catalog().operators` (`:347`) iterates it. `setOperator` and
  `setField` keep their current behaviour: changing the field keeps the operator, and the draft issue
  below marks the mismatch instead of silently clearing it (golden rule 2: a visible problem, not a
  silent correction).
- **Control.** New `CELL_CONTROL.BOOLEAN`; `conditionControlKind` returns it for a `SINGLE` operator on
  a `BOOLEAN` field (before the `ALLOWED_VALUES` and type switch). The cell component renders it with
  the same Spartan native select it already uses for `OPTIONS`/`ALLOWED_VALUES` (`hlmNativeSelect`,
  `hlmNativeSelectOption`): an empty "any value" option that removes the cell, Yes → `'true'`,
  No → `'false'`. A switch or checkbox is rejected because it cannot express the third state, "any
  value" (absent cell), that every condition cell has.
- **Checks.** New `DRAFT_ISSUE.OPERATOR_TYPE_MISMATCH` (column-level) in `buildDraftIssues`, and a
  `VALUE_NOT_BOOLEAN` issue from `conditionValueIssue` for a value other than `'true'`/`'false'`.
- **i18n.** `frontend/public/i18n/automation/{en,es}.json`: `ValueType.BOOLEAN` in the
  `rules-engine-field` section, the operator section's label for `valueTypes`, the yes/no/any labels
  of the cell, and the texts of both draft issues.
- The frontend `PARAMETER_TYPE` constant is independent of the field enum, so parameters stay
  untouched (D1).

### D7. Portal: publish yes/no facts as `BOOLEAN`, in two steps around T-277

- **Before T-277 merges** (main's code): in `customField` of the header registration, `BOOLEAN` returns
  `valueType: 'BOOLEAN'` with the same resolver (it already returns a real boolean or null); `DATE`
  stays `TEXT`. The JSDoc at `:266-272` is rewritten and its `@rule` keeps citing the header rule in
  force. The spec case at `...registration.spec.ts:299-309` flips to `['BOOLEAN', 'BOOLEAN']`.
- **After T-277 merges** (last task group): updating the branch from `origin/main` conflicts in the
  registration file, which T-277 rewrote; take T-277's version and apply the mapping in the
  dictionary-fields service instead (header and line custom fields, `~:190`), then switch every
  discrepancy field to `valueType: 'BOOLEAN'` and drop `YES_NO_OPTIONS`. The resolvers keep returning
  booleans. The header rule in force is then BR-BPP-PURCHASE-INVOICE-HEADER-032.
- **Same result for stored rules.** A stored rule holds `'true'`/`'false'` (typed for `TEXT`, or the
  option codes of `YES_NO_OPTIONS`); the evaluator compares the fact's text form, so `true` equals
  `'true'` before and after. The registrar rewrites `valueType` on the next boot. Tests assert it per
  field (D8).
- If T-277 is already in `main` when the portal group starts, the "before" step is skipped and the
  last group does all of it.

### D8. Test strategy (TDD, failing test first)

Runner: `pnpm --filter aurora-back test <path>` scoped to the spec file under work (umbrella:
`pnpm --filter aurora-back test src/@app/automation/`); frontend: `pnpm --filter aurora-front exec ng
test --include <spec path>` (scoped, never the whole suite). No test over CLI-generated files.

| Unit | Spec file | What fails first |
| ---- | --------- | ---------------- |
| Declaration validator | `automation-rules-engine-declaration.validator.spec.ts` | `BOOLEAN` field accepted; `BOOLEAN` with resolver rejected; `BOOLEAN` parameter rejected; operator `valueTypes` missing/empty/unknown rejected |
| Registrar | `automation-rules-engine-registrar.adapter.spec.ts` | operator created with `valueTypes`; only `valueTypes` rewritten when it differs; nothing written when equal; label never in the delta |
| Built-ins | `automation-rules-engine-built-in-operators.registration.spec.ts` | the declared `valueTypes` of each built-in |
| Operators | `automation-rules-engine-operators.function.spec.ts` | `EQUALS`/`NOT_EQUALS` on `true`, `false`, `null` facts against `'true'`/`'false'` |
| Catalog service | `automation-rules-engine-definition-catalog.service.spec.ts` | operator `valueTypes` carried into the catalog |
| Save validation | `automation-rules-engine-definition-validation.function.spec.ts` | type mismatch rejected (with and without cells); `BOOLEAN` value `true`/`false` accepted, `yes`/`1`/`TRUE` rejected; allowed values on `BOOLEAN` rejected; mismatch rejected before any resolver call |
| Derive | `rules-engine-definition-panel.derive.spec.ts` | `operatorsForField`; `conditionControlKind` → `BOOLEAN`; both new draft issues |
| Cell / editor | `rules-engine-definition-cell.component.spec.ts`, `...-editor.component.spec.ts` | yes/no/any writes `'true'`/`'false'`/absent; the operator list of a `BOOLEAN` column holds only `EQUALS`/`NOT_EQUALS` |
| Portal | `...-rules-engine.registration.spec.ts`, then T-277's `...-dictionary-fields.service.spec.ts` | `BOOLEAN` custom fields and discrepancies declared `BOOLEAN` without options; a stored `EQUALS true` rule keeps its result through `automationRulesEngineRun` |

Each test must fail if its logic is broken (no assertion on a mock's own return).

### D9. Documentation and catalog

`cliter/automation/CONTEXT.md` (field and operator rows), `backend/.claude/skills/catalyst-automation/SKILL.md`
("Value types", "Validated before the first write", "Operators" / `registerOperator`), and the header
business rules via `/business-rules:promote` after archive. The skill registry is regenerated only if
the skill's frontmatter `description` changes. Rule citations: `registerOperator` and the validator
(BR-020), `validateColumn` / `validateConditionValue` (BR-022, and the new operator-type rule once
promoted), the portal mapping (BR-BPP-PURCHASE-INVOICE-HEADER-025 on main, -032 after T-277).

## Risks / Trade-offs

- [T-277 not merged when the last group starts] → The group's first step stops and asks the owner;
  archive and `/business-rules:promote` wait for it, because the portal delta MODIFIES requirements
  and BR-032 that only exist once T-277 is in `main`.
- [Merge conflict in the header registration after T-277] → Expected and scripted in D7: keep T-277's
  file, re-apply the mapping in the dictionary-fields service, re-run its specs.
- [A stored condition with an operator the new list rejects, e.g. `IN` on a field that becomes
  `BOOLEAN`] → It keeps evaluating (no runtime check); the next save of its definition is rejected
  and the panel marks the column. No such rule exists: production holds no data.
- [A custom operator registered later forgets a type] → Its declaration must list every type; an
  omission is visible at once (the operator does not appear for that field), which is the intended
  declarative behaviour.
- [Regenerating `rules-engine-field`/`rules-engine-operator` front revives drift] → Reconcile each
  `.origin` hunk by relevance (catalyst-cli); revert unrelated changes to the BC-scope files
  (`automation.seed.ts`, navigation, icons).

## Migration Plan

1. One Drizzle migration adds `valueTypes` (`varchar[]`, `NOT NULL`, default of the four existing
   types) to the operator table; migrate-on-boot applies it. No DDL for `valueType` (varchar, no
   `CHECK`).
2. First boot: the built-in registration rewrites `valueTypes` of `EQUALS`/`NOT_EQUALS` to include
   `BOOLEAN`; the portal registration rewrites the `valueType` of its yes/no fields to `BOOLEAN`.
3. No data migration. Rollback: revert the change; the extra column is ignored by the old code and
   the next old boot rewrites the field types back.
