## Why

The rules engine can only be written rule by rule through the generated CRUD, and its vocabulary
declares no types, so a business user (IAG7, PRD F16 "Panel de administración del motor de reglas",
`.backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md:172`) would have to type JSON and orchestrate
several independent writes. A failure in the middle of that sequence can leave an ACTIVE rule
without conditions, and a rule without conditions matches every item
(`backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:229`), so its
actions would run on every invoice. The PRD Phase 2 budgets the visual panel and the "APIs
adicionales de gestión de reglas" (`PRD_Portal_Proveedores_IAG7.md:312-313`), and the owner decided
to model rules as decision tables and to remove the IAG7-specific mail destinations from the generic
core. This change plans the work of three Backlog tasks, in execution order: **T-246** (typed
vocabulary, generic options query, destinations removed), **T-247** (decision-table definitions,
atomic save and reorder, two permissions, generated rule screens and writes withdrawn) and
**T-139** (the visual panel). All three belong to milestone m-17.

## What Changes

- **Typed vocabulary (T-246).** A field declaration gains `valueType` (`TEXT`, `NUMBER`, `OPTIONS`,
  `REFERENCE`); an action declaration gains `parameters` (`code`, `label`, `type`, `required`), with
  the extra parameter type `EMAIL_LIST`. A field or parameter of type `OPTIONS` or `REFERENCE`
  declares a backend options resolver that returns `{ code, label }[]` for a search or a list of
  codes. Parameters keep storing codes, never foreign ids. **BREAKING** for every consumer of
  `AUTOMATION_RULES_ENGINE_REGISTRAR` (today only `fixture`): `valueType` is mandatory.
- **Catalog metadata follows the code (T-246).** `rules-engine-field` gains `valueType` and
  `rules-engine-action-type` gains `parameters`, both `readOnly` and rewritten by the boot
  registration whenever the code changes them; the client label is still never overwritten.
- **Generic options query (T-246).** One query returns the options of a field, or of an action
  parameter, of one entity, with search or by codes, filtered by the entity's catalog.
- **Destinations removed (T-246). BREAKING.** The modules `rules-engine-mailbox`,
  `rules-engine-destination-code` and `rules-engine-destination-code-mailbox` (tables, generated
  backend and frontend, permissions, i18n), the `destinations` member of the action context and the
  snapshot types in the port disappear. Recipients become an inline `EMAIL_LIST` parameter. The
  fixture action `RECORD_DESTINATIONS` is replaced by a fake vocabulary that imitates PRD F8.
- **Decision tables (T-247).** A definition belongs to one entity and has a name, ordered
  condition columns (field, operator, optional allowed values) and ordered action columns (action
  type); each row holds one cell per column. Saving a definition generates, updates and deletes
  one ordinary rule per row in one transaction; every generated rule stores its definition and its
  row. Hit policy stays COLLECT. The evaluator is untouched.
- **Atomic APIs (T-247).** Save a definition with its columns and rows; reorder the definitions of
  an entity; reorder the rows of a definition. Each runs in one transaction and renumbers the
  priority of every generated rule of the entity in two levels (definition position, then row
  position).
- **Single write door (T-247). BREAKING.** The write operations of `rules-engine-rule`,
  `rules-engine-condition` and `rules-engine-action` are excluded from the API and the UI; reads
  stay for debugging and tracing. Their generated frontend modules and navigation entries are
  removed. Existing rules without a definition are purged by a migration (only fixture and test data
  exist today, to be counted before writing it).
- **Two permissions (T-247).** `automation.rulesEngineDefinition.update` guards the structure
  (name, columns, definition order, deleting a definition); `automation.rulesEngineDefinitionRow.update`
  guards the rows (add, edit, order, delete rows).
- **Visual panel (T-139).** One routed page in the automation frontend domain: entity selector,
  draggable list of definitions rendered as compact decision tables, an editor with typed controls
  (no JSON) and one Save, row and definition drag-and-drop persisted through the reorder APIs. One
  "Reglas" navigation entry replaces the removed rule, condition and action entries.

## Capabilities

### New Capabilities

- `rules-engine-decision-tables`: definitions, columns, rows and cells; rule generation; atomic save,
  atomic reorder with two-level priority; single write door; two permissions.
- `rules-engine-admin-panel`: the frontend panel that composes decision tables and orders them.

### Modified Capabilities

- `rules-engine`: registration also syncs code-owned metadata; typed vocabulary and the options
  query are added; rules, conditions and actions become read-only through the API; the entity
  guards apply when a definition is saved; `MOVE_TO_STATE` declares its typed `stateCode`; mailboxes,
  destination codes and destination resolution are removed.
- `rules-engine-consumer`: the consumer declares value types, typed parameters and options
  resolvers; the fixture proof uses the PRD-like vocabulary instead of destinations.

## Architectural artifacts (consent required)

Implementation of every artifact below WAITS for explicit human consent. A Backlog task, a green
review or the closed design discussion is not that consent.

Mechanisms evaluated for the whole change (each artifact below refers back here):

| Existing mechanism | Fits? | Why |
| ------------------ | ----- | --- |
| `tools` custom fields (`cliter/tools/custom-field-definition.aurora.yaml:60-69`, types `TEXT`…`ENCRYPTED`) | Pattern only | They are client-defined fields whose VALUES are captured on a consuming aggregate. The rules vocabulary is declared in code and bound to code (resolvers, handlers); a decision table is not a value capture. Reusing their tables would couple `tools` to rules semantics. What is reused is the idea of a typed vocabulary and the frontend typed-control approach of `frontend/src/@aurora/components/custom-field-capture-form/custom-field-capture-form.component.ts:38-44`. |
| Existing catalog tables (`rules-engine-field`, `rules-engine-action-type`) | Yes, extended | They already hold one row per code; adding two `readOnly` metadata columns is cheaper and more declarative than a parallel metadata table. |
| Generated `grid-elements-manager` (rule detail, `cliter/automation/rules-engine-rule.aurora.yaml:73-90`) | No | Every child row is a separate request with no shared transaction (the partial-write failure above), and it edits one rule at a time; it cannot express rows × columns. |
| `tools` key-value | No | Runtime configuration and flags. Definitions stored as JSON blobs would lose foreign keys, querying and the rule link. |

### A1 — Four new aggregates in `automation`, plus two link columns on `rules-engine-rule`

1. **Reason.** There is no structure above a rule: `cliter/automation/rules-engine-rule.aurora.yaml:16-105`
   holds name, priority and active flag only, and writes are per aggregate with bulk operations
   excluded (`:106-116`). A decision table needs a definition, its columns, its rows and one cell per
   row and column. Cells cannot live in a jsonb keyed by column id: that is a foreign id inside
   jsonb, which `catalyst-schema` classifies as a schema defect. Modules:
   `rules-engine-definition`, `rules-engine-definition-column`, `rules-engine-definition-row`,
   `rules-engine-definition-cell`; the rule gains `definitionId` and `definitionRowId`.
2. **Conflicts and existing mechanisms.** See the table above. No existing aggregate models a table
   of rows by columns; the rule itself cannot be the row, because the owner fixed rules as a
   generated, evaluator-facing projection (design D2).
3. **Impact.** Four YAMLs, generated backend modules, four tables, two NOT NULL columns on
   `automation_rules_engine_rule` (requires purging legacy rules first), new generated permissions.
   From now on a rule exists only as the projection of a row. Removing the artifact later means
   dropping four tables and the two columns and restoring the rule write operations.
4. **Documentation for future AI executions.** Task: update `cliter/automation/CONTEXT.md` (modules
   table and "Rules engine capability") and `backend/.claude/skills/catalyst-automation/SKILL.md`
   (decision tables, the single write door, what NOT to write directly).

### A2 — Port contract change: typed vocabulary and options resolvers

1. **Reason.** `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-declaration.dto.ts:38-57`
   declares only `code`, `label` and the implementation; the action `parameters` is opaque jsonb
   (`cliter/automation/rules-engine-action.aurora.yaml:58-62`) edited through a JSON textarea
   (`frontend/src/app/domains/admin/apps/automation/rules-engine-action/features/rules-engine-action-parameters.ts:1-19`).
   A panel cannot render a typed control from that.
2. **Conflicts.** Custom-field types (table above) cover value capture, not code-bound vocabulary.
   The registrar never updates a catalog row
   (`backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:100-129`),
   so BR-AUTOMATION-RULES-ENGINE-006 is derogated and replaced by a rule where code-owned metadata
   follows the code while the label stays the client's.
3. **Impact.** Every consumer declaration must add `valueType` (today only `fixture`; the IAG7
   invoice consumer T-135 will be written against the new contract). Two catalog columns, one
   validator extension, metadata sync on every boot. Removing it later means dropping the two
   columns and the declaration members.
4. **Documentation.** Task: `catalyst-automation` skill ("Register at boot" example, value and
   parameter types, resolvers) and `cliter/automation/CONTEXT.md` ("Registration").

### A3 — New `additionalApis`: save definition, reorder definitions, reorder rows

1. **Reason.** No endpoint writes a rule with its conditions and actions together; a mid-sequence
   failure persists an active rule with no conditions that matches everything
   (`automation-rules-engine-run.function.ts:229`). PRD §5.3 budgets these APIs
   (`PRD_Portal_Proveedores_IAG7.md:313`). Priorities are free integers
   (`rules-engine-rule.aurora.yaml:51-56`) that nobody renumbers.
2. **Conflicts.** Generated CRUD and `grid-elements-manager` (table above) cannot span several
   aggregates in one transaction. The definition's generated `deleteById` is kept and its handler
   filled to cascade, instead of a fourth custom endpoint.
3. **Impact.** Three CLI-scaffolded controller/resolver/handler triples (HR-FLOWS-001), hand-written
   GraphQL inputs in the module schema, a hand-filled cascade in `deleteById`. They become the only
   write door of the engine. Removing them later means restoring the generated rule writes.
4. **Documentation.** Task: `catalyst-automation` skill (APIs, permissions, transaction contract)
   and `cliter/automation/CONTEXT.md`.

### A4 — Generic options query

1. **Reason.** A field or parameter of type `OPTIONS`/`REFERENCE` (state codes, a supplier with
   search) must be listed and searched by the panel, and its stored code must be shown with its
   label; the resolver is consumer code living in the in-memory registry, unreachable from GraphQL
   today.
2. **Conflicts.** Generated catalog queries return catalog rows, not consumer options. A registry
   diff API was rejected by the owner: stale codes already fail visibly (BR-AUTOMATION-RULES-ENGINE-005).
3. **Impact.** One query `additionalApis` on `rules-engine-entity`; every options resolver becomes
   reachable by anyone holding `automation.rulesEngineEntity.get`, so resolvers must not leak data
   beyond `{ code, label }`. Removing it later breaks the panel's typed controls.
4. **Documentation.** Task: `catalyst-automation` skill ("Options resolvers": what they may return).

### A5 — Removal of the destination modules and derogation of BR-AUTOMATION-RULES-ENGINE-010

1. **Reason.** Mailboxes and destination codes are an IAG7 concept inside the generic core:
   `automation-rules-engine-declaration.dto.ts:6-18,32-35`, `automation-rules-engine-run.function.ts:57-60,203`,
   `automation-rules-engine-evaluator.adapter.ts:138-142`. The owner wants recipients inline in the
   row ("no maestro de destinatarios"). The only consumer is the fixture action
   `RECORD_DESTINATIONS` (`backend/src/@app/fixture/shared/services/fixture-rules-engine.registration.ts:66-69,87-114`).
2. **Conflicts.** Keeping destinations was considered and rejected by the owner (design D7).
3. **Impact.** Three YAMLs, their backend and frontend modules, three tables, the resolver service,
   permissions purged from existing databases by a custom migration. An IAG7 mailbox master, if
   ever needed, belongs to the consumer BC.
4. **Documentation.** Task: remove destinations from `catalyst-automation` and `CONTEXT.md`.

### A6 — Single write door and the panel page

1. **Reason.** If the generated rule, condition and action screens and writes stayed, a rule could
   diverge from the row that generated it. The YAML `ui` layer only gates write operations
   (`packages/cli/src/generator/domain/excluded-operations.ts:47-54`), so the list screens and
   navigation entries cannot be removed by YAML; the generator appends a navigation entry only when
   that module's frontend is regenerated (`packages/cli/src/generator/engine/code-writer/code-writer.ts:913-923`).
2. **Conflicts.** A frontend-only orchestration over the generated CRUD was rejected (no
   transaction). The panel is a hand-written routed page inside the definition module's frontend
   folder, so no parallel module exists (HR-MODULES-001 spirit).
3. **Impact.** Write operations of three modules leave the API and UI; their frontend folders are
   deleted, and regenerating their frontend would bring read-only screens back (a visible failure,
   documented). The panel becomes the only place where rules are authored.
4. **Documentation.** Task: `cliter/automation/CONTEXT.md` (do not regenerate the frontend of rule,
   condition and action) and `catalyst-automation` skill.

## Business rules affected

### Existentes

- mantiene BR-AUTOMATION-RULES-ENGINE-001 — cada definición es COLLECT; las reglas generadas se evalúan todas por prioridad ascendente.
- mantiene BR-AUTOMATION-RULES-ENGINE-002 — una fila con todas las celdas de condición vacías genera una regla sin condiciones, que se cumple siempre.
- mantiene BR-AUTOMATION-RULES-ENGINE-003 — el evaluador no cambia.
- mantiene BR-AUTOMATION-RULES-ENGINE-004 — el evaluador no cambia.
- mantiene BR-AUTOMATION-RULES-ENGINE-005 — un código obsoleto sigue fallando de forma visible; por eso no hay API de diferencias del registro.
- deroga BR-AUTOMATION-RULES-ENGINE-006 — el registro pasa a reescribir los metadatos propiedad del código (tipo de valor, parámetros) en cada arranque; sigue sin tocar la etiqueta y sin borrar.
- extiende BR-AUTOMATION-RULES-ENGINE-007 — las mismas guardas (campo y tipo de acción de la entidad, valor si y solo si el operador lo exige) se aplican al guardar una definición, y se añaden las de tipo.
- mantiene BR-AUTOMATION-RULES-ENGINE-008 — re-evaluar sigue re-ejecutando.
- mantiene BR-AUTOMATION-RULES-ENGINE-009 — `MOVE_TO_STATE` solo declara además su parámetro tipado `stateCode`.
- deroga BR-AUTOMATION-RULES-ENGINE-010 — los buzones y códigos de destino desaparecen del motor; los destinatarios van en línea en la fila.
- mantiene BR-AUTOMATION-STATE-MACHINE-003 — `MOVE_TO_STATE` sigue usando la transición automática.
- mantiene BR-IAM-ACCOUNT-007 — tras purgar permisos, `dPermissions` se recalcula en la siguiente emisión de token.

### Nuevas

- en `automation/rules-engine` — El registro asegura la entidad, sus campos, sus tipos de acción y los operadores en cada arranque, reescribe los metadatos que declara el código (tipo de valor del campo, parámetros de la acción) cuando cambian, y nunca actualiza la etiqueta ni elimina filas (sustituye a BR-006).
- en `automation/rules-engine` — Una definición (tabla de decisión) genera una regla por fila al guardarse; una celda de condición vacía no genera condición; las reglas, condiciones y acciones solo se escriben desde su definición.
- en `automation/rules-engine` — Guardar una definición escribe la definición, sus columnas, sus filas, sus celdas y sus reglas generadas en una sola transacción, o no escribe nada.
- en `automation/rules-engine` — La prioridad de las reglas de una entidad se deriva en dos niveles, posición de la definición y posición de la fila, y se renumera completa en cada guardado y reordenación; no se intercalan filas de definiciones distintas.
- en `automation/rules-engine` — Los valores de condición y los parámetros de acción se validan contra el tipo que declara el código (número, lista de correos, valor permitido de la columna, código existente en las opciones) antes de escribir.
- en `automation/rules-engine` — Cambiar la estructura de una definición exige el permiso de estructura y cambiar sus filas exige el permiso de filas.

## Harness rules applicable

- HR-FLOWS-001 COMPLY — the save, reorder and options operations are `additionalApis`: one handler per operation shared by its REST controller and GraphQL resolver, no dispatch in the transports, no flow module.
- HR-MODULES-001 COMPLY — the four new modules are CLI-generated and registered in the generated `automation.module.ts`; no parallel module is created.
- HR-CODEGEN-001 COMPLY — generated files (YAML-driven handlers, seed, navigation, routes) are edited in place and reconciled through `.origin`.
- HR-PERSISTENCE-001 COMPLY — every update computed against a persisted row (definition, column with its `options` array, row, cell with its jsonb `parameters`, generated rule) uses `Obj.diffAtomic`.
- HR-BRIDGES-002 COMPLY — the port contract stays in `@bridges/automation/rules-engine/ports/`; consumers inject the registrar by token and pass their resolvers through it; no consumer imports `automation` application code.
- HR-BARRELS-002 COMPLY — the module barrel of `@bridges/automation/rules-engine` keeps exporting only contracts (new types and tokens); adapters stay in `adapters/index.ts`.
- HR-BARRELS-004 COMPLY — new imports go through module barrels; the deliberate leaf imports that avoid DI cycles inside `automation` are kept (catalyst-automation "Measured traps").
- HR-ACL-001 COMPLY — jsonb `parameters` are validated at runtime against the declared parameter types and narrowed with localized assertions; no `as unknown as`.

## Impact

- **Backend**: `cliter/automation/` (four new YAMLs, rule/condition/action/field/action-type YAML
  edits, three YAMLs deleted), `backend/src/@app/automation/**`, `backend/src/@api/automation/**`,
  `backend/src/@bridges/automation/rules-engine/**`, `backend/src/@app/automation/automation.seed.ts`,
  `backend/src/@config/drizzle/*` registries, `backend/src/@app/fixture/shared/services/fixture-rules-engine.registration.ts`,
  `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts`, i18n `backend/src/i18n/*/automation.json`,
  Drizzle migrations (drop destinations, permission purge, legacy-rule purge, new tables and columns),
  regenerated `@api/graphql.ts`.
- **Frontend**: `frontend/src/app/domains/admin/apps/automation/` (new panel inside
  `rules-engine-definition/`, removed rule, condition, action, mailbox and destination modules,
  routes, navigation, icons), `frontend/public/i18n/automation/*.json`, `frontend/public/i18n/navigation/*.json`,
  regenerated `frontend/src/app/aurora.types.ts`.
- **APIs**: new mutations (save definition, reorder definitions, reorder rows) and one query
  (options); removed write mutations/routes of rule, condition and action and all destination
  operations.
- **Docs**: `cliter/automation/CONTEXT.md`, `cliter/fixture/CONTEXT.md`,
  `backend/.claude/skills/catalyst-automation/SKILL.md`, `openspec/specs/rules-engine*`.
- **Not in scope**: hit policies other than COLLECT, a per-definition trigger/moment, the IAG7
  invoice consumer (T-135) and its mail and SAP actions (T-140).
