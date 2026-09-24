## Why

Backlog task: **T-179**.

A custom field cannot hold a credential today. The definition types are TEXT, NUMBER, DATE, BOOLEAN, SELECT and MULTISELECT, so a password would be stored in clear in the satellite value table and returned by every read of `customFieldValues`. IAG7 keeps each legal entity's SFTP configuration as custom fields of `legal-entity` (owner decision of 2026-09-21, T-168), and that configuration includes a password. The `encrypted` property type now exists in core-back and in the CLI (T-177), so the capability can store such a value as ciphertext and never return it.

## What Changes

- `ENCRYPTED` becomes a valid `custom-field-definition.type` (enum in `cliter/tools/custom-field-definition.aurora.yaml`, regenerated `tools` BC).
- The generated satellite table `<bc>_<module>_custom_field_value` of every `hasCustomFields` module gains a dedicated `valueEncrypted` column typed `encrypted`: a `text` column, a nullable SDL field and a FieldSchema entry of type `'encrypted'`. It is not indexed.
- The generated value service routes an ENCRYPTED value to `valueEncrypted` as ciphertext, encrypted exactly once with the framework's public key. A non-string value is rejected with a 400.
- No API read returns the value. The FieldSchema masks it on every formatted read, including `customFieldValues` loaded as a relation. The masked-property query guard rejects `valueEncrypted` in `where`, `order` and `aggregation`. The generated frontend fragment does not select it.
- Server-side code recovers the plaintext by reading the row through the value repository and calling `Crypt.decryptWithAuroraPrivateKey`.
- The custom-field capture form renders an ENCRYPTED definition as a write-only password input with no generate button. The input is never seeded. Leaving it empty on edit keeps the stored value. A required ENCRYPTED definition counts as answered on edit when a persisted row exists for it.
- The generated list never searches, filters or sorts by an ENCRYPTED definition.
- Accepted consequence: the capture form cannot clear a stored ENCRYPTED value.
- The fixture BC (`fixture/custom-field-parent`, `fixture/custom-field-child`) is regenerated with a Drizzle migration for the new column, and its end-to-end suite covers the new type.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `custom-fields`: the supported definition type set adds `encrypted`.
- `custom-field-value-generation`: the value table gains `value_encrypted`; the type-to-column routing and the per-type validation add ENCRYPTED; a new requirement fixes storage as ciphertext, masking on every read and server-side recovery through the repository.
- `custom-field-value-frontend`: a new requirement fixes the write-only capture of an ENCRYPTED definition, the kept-on-empty edit behavior and the client-side required rule that reads the persisted row.
- `custom-field-search`: a new requirement fixes that an ENCRYPTED definition is never a search, filter or sort target, and that the backend guard rejects a predicate on `valueEncrypted`.

## Business rules affected

- `BR-TOOLS-CUSTOM-FIELD-001` — mantiene. An ENCRYPTED definition still belongs to exactly one group and its key stays immutable.
- `BR-TOOLS-CUSTOM-FIELD-004` — mantiene. An ENCRYPTED `definitionId` resolves fail-closed like any other type.
- `BR-TOOLS-CUSTOM-FIELD-006` — mantiene. The resulting-state rule is unchanged: an update that does not send the ENCRYPTED value keeps the persisted row, which satisfies the required check (case 4). The frontend required rule for ENCRYPTED on edit reads that same persisted row.

### Nuevas

- en `tools/custom-field` — Un valor de campo personalizado ENCRYPTED se guarda cifrado, ninguna lectura de la API lo devuelve y el formulario de captura no puede vaciarlo
- en `tools/custom-field-definition` — El `type` de una definición es fijo desde su creación: una actualización que lo incluya se rechaza y el tipo almacenado no cambia. Cambiar el tipo dejaría filas ya persistidas en la columna de valor antigua, ilegibles bajo la nueva.

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY. The fixture BC and the `tools` BC are regenerated with `--force` and every `.origin` is reconciled hunk by hunk; generated files keep their `@aurora-catalyst-generated` header.
- `HR-MODES-001` — COMPLY. The change runs in Framework mode (generator templates); no solution-mode shortcut widens the scope past the ENCRYPTED type.
- `HR-PORTS-001` — COMPLY. The capture form and the data-table libs under `frontend/src/@aurora/` gain the `encrypted` type through their own local types; nothing imports the `tools` domain.
- `HR-BRIDGES-002` — COMPLY. The regenerated satellite `*.field-schema.ts` adds a scalar entry only; no cross-BC relation is added and `@bridges/tools/custom-field` is not modified.
- `HR-BARRELS-002` / `HR-BARRELS-004` — COMPLY. No new barrel or deep import crosses a module boundary; the capture form imports the password input by leaf path, as it already does for its other controls.
- `HR-PERSISTENCE-001` — COMPLY. No update delta is computed by this change; the value service keeps its upsert-by-definition write plan.
- `HR-FLOWS-001` — COMPLY. No hand-written flow is added; the write path stays the generated create/update-by-id handler.
- `HR-ACL-001` — COMPLY. The ENCRYPTED control reuses the component's existing string field reader; no new `as unknown as` cast is written.

## Impact

- **Schema**: `cliter/tools/custom-field-definition.aurora.yaml` (`type` enum).
- **Generator** (`packages/cli`): `src/generator/domain/custom-field-value.ts` (value property set) and the value service template under `src/templates/codegen/backend/@app/__module_name__/application/custom-field-value/`; the generated frontend form templates (`__module_name__-form.component.ts.eta`, `__module_name__-form-embed.component.ts.eta`) for the persisted-row required rule; generator tests.
- **Backend**: regenerated `tools/custom-field-definition` (GraphQL enum `ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED`) and fixture modules; one Drizzle migration adding `value_encrypted` to both fixture value tables; `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts`.
- **Frontend**: `frontend/src/@aurora/components/data-table/` (`CustomFieldValueType`, `pickCustomFieldValue`, `mergeCustomFieldColumns`, `resolveCustomFieldFilter`), `frontend/src/@aurora/components/custom-field-capture-form/` (component, entry schema, capture-model builder), the `tools` catalog adapter mapping and the `tools` admin i18n label; regenerated fixture frontend modules.
- **Packager mirror**: regenerated with `node scripts/packager/publish.mjs`.
- **Security surface**: crypto (public-key encryption on write) and masked data (read masking, query guard). A fresh-context `/security-review` runs before the judges.
- **Operational**: worktrees share the dev database, so booting a worktree applies the new migration to it.
