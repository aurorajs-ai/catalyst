## Context

See proposal.md (Why, Architectural artifacts) for motivation and evidence. The constraints that
shape the approach, measured in the code:

- **Evaluator.** `automationRulesEngineRun`
  (`backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:100-254`)
  reads plain rules (priority, `rowId`, conditions, actions) and is pure. The adapter reads the active
  rules of the entity on every call (`backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:70-101`)
  and injects `destinations` into every action context (`:138-142`).
- **Registration.** The registrar creates missing catalog rows and never updates or deletes
  (`backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:80-129`);
  implementations live in `AutomationRulesEngineRegistryService`.
- **Guards.** BR-AUTOMATION-RULES-ENGINE-007 lives in the condition/action create and update
  handlers and in the pure guard
  `backend/src/@app/automation/shared/functions/automation-rules-engine-condition-guard.function.ts:18`.
- **Generator limits.** The `ui` layer of `excludedOperations` exists only for write operations
  (`packages/cli/src/generator/domain/excluded-operations.ts:47-54`); a module's navigation entry is
  appended only when that module's frontend is regenerated
  (`packages/cli/src/generator/engine/code-writer/code-writer.ts:913-923`). An `additionalApis`
  entry scaffolds a controller, a resolver and one shared handler, with defaults `<bc>.<mod>.update`
  for mutations and `<bc>.<mod>.get` for queries
  (`backend/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md`), and
  custom GraphQL inputs are hand-written in the module schema (precedent
  `backend/src/@api/fixture/stateful-item/graphql/fixture-stateful-item.graphql:56,96`).
- **Permissions.** Generated names follow `automation.<moduleCamel>.<action>`
  (`backend/src/@app/automation/automation.seed.ts:533-563`); custom suffixes are hand-added and
  must be re-applied after a regen (`backend/src/@app/business-partner-portal/business-partner-portal.seed.ts:276-281`).
  `@Auth` accepts several permissions and passes when the account holds any of them
  (`backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md`, `AuthorizationPermissionsGuard`).
- **Data.** The only consumer is `fixture`
  (`backend/src/@app/fixture/shared/services/fixture-rules-engine.registration.ts:43-85`); the IAG7
  consumer (T-135) does not exist yet. A shared development database is migrated on boot from any
  worktree (`backend/.claude/skills/catalyst-schema-migrations/SKILL.md`).

## Goals / Non-Goals

**Goals:**

- A decision-table authoring layer whose only output is ordinary rules, so the evaluator and
  BR-AUTOMATION-RULES-ENGINE-001..005, 008, 009 keep their meaning unchanged.
- One transaction per user intention (save, delete, reorder), and one write door to rules.
- A vocabulary typed enough for a panel to render every control without JSON.

**Non-Goals:**

- Hit policies other than COLLECT, and a per-definition trigger or "moment" (deferred, D16).
- Optimistic concurrency between two administrators editing the same definition (last write wins).
- Editing or translating code-owned parameter labels.
- The IAG7 actions themselves (T-135, T-140) and any mail or SAP side effect.

## Decisions

### D1 — Four aggregates: definition, column, row, cell

```
rules-engine-entity 1─* rules-engine-definition 1─* rules-engine-definition-column
                                               1─* rules-engine-definition-row 1─* rules-engine-definition-cell *─1 column
rules-engine-rule *─1 definition, 1─1 definition-row          (generated projection)
```

| Module | Properties (besides `id`, `rowId`, timestamps) |
| ------ | ----------------------------------------------- |
| `rules-engine-definition` | `entityId` (FK entity, `createOnly`, index), `name` varchar(128), `sort` smallint unsigned (position in the entity), navigations `columns`, `rows` |
| `rules-engine-definition-column` | `definitionId` (FK, `createOnly`, index), `kind` enum `CONDITION`/`ACTION` (`createOnly`; varchar + application validation, per the project's enum decision), `sort` smallint unsigned, `fieldId`, `operatorId`, `actionTypeId` (nullable FKs to the catalog), `allowedValues` varchar array nullable (category 1 "value array without identity") |
| `rules-engine-definition-row` | `definitionId` (FK, `createOnly`, index), `sort` smallint unsigned, `isActive` boolean default true, navigation `cells` |
| `rules-engine-definition-cell` | `definitionRowId` (FK, `createOnly`), `columnId` (FK, `createOnly`), unique (`definitionRowId`, `columnId`), `value` varchar(255) nullable (condition cell), `parameters` jsonb nullable (action cell; codes only, same justification as `rules-engine-action.parameters`) |
| `rules-engine-rule` (edited) | + `definitionId` (FK, `createOnly`, index, NOT NULL), + `definitionRowId` (FK, `createOnly`, unique, NOT NULL) |

The row FK is named `definitionRowId`, not `rowId`: every aggregate already has the mandatory
auto-increment `rowId` column. All generated index names stay under 63 characters (longest:
`automation_rules_engine_definition_cell_definition_row_id`, 57); Drizzle foreign-key constraint
names must be checked after generation (Risks).

Alternatives considered:

- **The row IS the rule** (rule + `definitionId` + `sort`; cells are conditions/actions with a
  `columnId`). Fewer tables, but the owner fixed rules as an evaluator-facing projection (D2), and
  an "any value" cell has no row of its own to live in.
- **Cells as jsonb on the row keyed by column id.** A foreign id inside jsonb: no FK integrity, no
  cascade, flagged by `catalyst-schema` as a defect.
- **Columns as jsonb on the definition.** Cells must reference a column with identity.
- **Only a definition aggregate with everything in jsonb.** Same defects, and no query by column.

### D2 — Authoring layer; the evaluator is untouched

Saving a definition writes rules, conditions and actions through their generated application
services; the evaluator keeps reading `rules-engine-rule`. Mapping per row: rule `entityId` =
definition's entity, `name` = definition name (128 = 128, no truncation), `isActive` = row flag,
`priority` = D4, `definitionId`, `definitionRowId`; one condition per present condition cell (field,
operator, cell value); one action per present action cell (action type, cell `parameters`, `sort` =
the column's position among action columns). Conditions and actions of an updated row are deleted and
recreated in the transaction: the rule id is stable, condition and action ids are not (only the
evaluation result references them, and it is not persisted).

Alternative rejected: the evaluator reading definitions directly. It would rewrite a tested core and
every BR attached to it for no behavioral gain; the generated link keeps D16 additive.

### D3 — Atomic writes through `additionalApis`, full-replacement payload

Three `additionalApis` entries, each one handler shared by its REST controller and GraphQL resolver
(HR-FLOWS-001, no dispatch in the transports), plus the generated `deleteById` of the definition:

| Operation | YAML path | GraphQL | Input | Returns |
| --------- | --------- | ------- | ----- | ------- |
| Save | `automation/rules-engine-definition/save` (mutation, post) | `automationSaveRulesEngineDefinition` | `AutomationSaveRulesEngineDefinitionInput` | the saved definition with columns, rows, cells |
| Reorder definitions | `automation/rules-engine-definition/reorder` (mutation, post) | `automationReorderRulesEngineDefinition` | `{ entityId: ID!, definitionIds: [ID!]! }` | `Boolean!` |
| Reorder rows | `automation/rules-engine-definition-row/reorder` (mutation, post) | `automationReorderRulesEngineDefinitionRow` | `{ definitionId: ID!, rowIds: [ID!]! }` | `Boolean!` |
| Delete | generated `deleteById` of the definition, handler filled to cascade | `automationDeleteRulesEngineDefinitionById` | `id` | the deleted definition |

```graphql
input AutomationSaveRulesEngineDefinitionInput {
  id: ID!                 # client-generated UUID; created when missing
  entityId: ID!           # must equal the persisted one when the definition exists
  name: GraphQLString!
  columns: [AutomationSaveRulesEngineDefinitionColumnInput!]!   # array order = sort
  rows: [AutomationSaveRulesEngineDefinitionRowInput!]!         # array order = sort
}
input AutomationSaveRulesEngineDefinitionColumnInput {
  id: ID!
  kind: AutomationRulesEngineDefinitionColumnKindEnum!   # CONDITION | ACTION
  fieldId: ID
  operatorId: ID
  actionTypeId: ID
  allowedValues: [GraphQLString!]
}
input AutomationSaveRulesEngineDefinitionRowInput {
  id: ID!
  isActive: GraphQLBoolean!
  cells: [AutomationSaveRulesEngineDefinitionCellInput!]!  # absent cell = "any" / action off
}
input AutomationSaveRulesEngineDefinitionCellInput {
  columnId: ID!
  value: GraphQLString
  parameters: JSON
}
```

The save handler, inside one transaction (`handlerMeta.repositoryOptions.transaction`):

1. Read the persisted definition with columns, rows and cells (if any); reject a changed `entityId`.
2. Compute which parts change (structure, rows) and check the account's permissions (D10).
3. Validate structure, then cells (D5, D6), entirely before the first write, through pure functions.
4. Plan and apply writes: definition, columns, rows, cells (create / update with `Obj.diffAtomic`
   per HR-PERSISTENCE-001 — `allowedValues` and `parameters` are atomic columns / delete), then the
   generated rules (D2), deleting rules of removed rows first.
5. Renumber the entity's priorities (D4).

The `@ApplySchema` decorator the scaffold emits is removed: the payload is not aggregate-shaped
(`additional-apis-workflow.md`, "The developer's three edits"). Pure logic is extracted to
`@app/automation/shared/functions/` (two-barrel rule, `backend/.claude/skills/catalyst-project-structure/SKILL.md`):
the write plan, the two-level priority, the typed value validation and the permission parts; each
gets a co-located spec.

Alternatives rejected:

- **Frontend-only orchestration over the generated CRUD** (owner): no transaction; a mid-sequence
  failure persists an active rule with no conditions, which matches everything.
- **Per-aggregate CRUD on the new modules.** Same partial-write problem one level up.
- **A patch (delta) payload.** Smaller requests, but the server would need to merge partial states
  and the panel always holds the whole definition; full replacement makes "deleted = absent" explicit.

### D4 — Two-level order, renumbered in steps of 10

`priority = 10 × (index of the row in the list of all rows of the entity ordered by (definition.sort,
row.sort))`. Every save, definition deletion and reorder renumbers the whole entity, so gaps and ties
never persist and a concurrent write is corrected by the next one. Reorder inputs must list exactly
the current set (no missing, repeated or foreign id) because the renumber needs every element.

Alternatives rejected (owner): **per-instance flat ordering** (one priority per rule across
definitions) — interleaving rows of different definitions makes a table unreadable as a unit; the
documented way to interleave is a second definition whose name states why (for example
"Equivalencias de CIF (tras reparto)"). **Client-supplied priorities** — the client could produce
ties and gaps the engine would have to resolve.

### D5 — Typed vocabulary in the port

`automation-rules-engine-declaration.dto.ts` gains:

```ts
export type AutomationRulesEngineValueType = 'TEXT' | 'NUMBER' | 'OPTIONS' | 'REFERENCE';
export type AutomationRulesEngineParameterType = AutomationRulesEngineValueType | 'EMAIL_LIST';
export interface AutomationRulesEngineOption { code: string; label: string }
export interface AutomationRulesEngineOptionsQuery { search?: string; codes?: string[]; limit: number }
export type AutomationRulesEngineOptionsResolver =
  (query: AutomationRulesEngineOptionsQuery) => Promise<AutomationRulesEngineOption[]>;

// field: + valueType, + options?: resolver (required iff OPTIONS | REFERENCE)
// action: + parameters?: { code; label; type; required; options?: resolver }[]
```

- The validator (`automation-rules-engine-declaration.validator.ts`) adds: value type present and
  known; resolver iff `OPTIONS`/`REFERENCE`; parameter codes non-empty and unique per action.
- `codes` exists so the panel can show the label of a stored code and so the save can check that a
  stored code exists; `limit` is fixed by the engine at 50.
- `MOVE_TO_STATE` declares `stateCode` (`OPTIONS`, required) whose resolver lists the states of the
  entity's machine through the state-machine-state application service (intra-BC).
- Value validation (save time, D3 step 3): `NUMBER` → text parses as a finite number; `allowedValues`
  → membership; `OPTIONS`/`REFERENCE` → `resolver({ codes: [value] })` returns it; `EMAIL_LIST` →
  non-empty array of distinct strings matching the email format; `TEXT` → string. Unknown parameter
  keys are rejected. Every array element is validated (the generated pipeline validates none).
- Boolean and date types are not added: no PRD action or field needs them (YAGNI).

Alternative rejected (owner): **generic lookup tables** where administrators keep value lists. The
options come from consumer data (states, suppliers); a copied list drifts from its source.

### D6 — Metadata persisted in the catalog and synced on every boot

`rules-engine-field.valueType` (enum varchar, `readOnly`, NOT NULL, `defaultValue: TEXT` so the
migration can add it to existing rows) and `rules-engine-action-type.parameters` (jsonb, `readOnly`,
nullable: no parameters) are written only by the registrar, which now, for an existing row, compares
the declared metadata with the stored one and updates only those columns when they differ (no write
when equal; label never touched; nothing deleted). Resolvers stay in the in-memory registry.

| Option | For | Against |
| ------ | --- | ------- |
| **Persist + sync (chosen)** | The panel reads the vocabulary through the generated catalog queries (no new vocabulary API); save validation reads the same metadata the panel rendered; metadata is queryable | BR-006 must be derogated; an update path appears in the registrar |
| Read metadata from the registry through a new query | No schema change; always fresh | A second vocabulary API next to the catalog queries; the panel joins two sources; a dropped code has no metadata at all |

BR trade-off: BR-AUTOMATION-RULES-ENGINE-006 states "no actualiza" as its core invariant, so an
exception would contradict its own statement; it is **derogated** and replaced by a new rule (label
never updated, rows never deleted, code-owned metadata follows the code).

### D7 — Options query as an `additionalApis` query on `rules-engine-entity`

`automation/rules-engine-entity/get-options` (`resolverType: query`, `httpMethod: post`), GraphQL
`automationGetOptionsRulesEngineEntity(payload: AutomationGetOptionsRulesEngineEntityInput!):
[AutomationRulesEngineOption!]!` with input `{ entityId: ID!, fieldCode: String, actionTypeCode:
String, parameterCode: String, search: String, codes: [String!] }`. Exactly one target (a field, or an
action type plus a parameter). The handler checks the code in the entity's catalog, then in the
registry, then the type; it calls the resolver with `limit: 50` and truncates defensively at 50.
Permission: the scaffold default `automation.rulesEngineEntity.get`. There is no registry-diff API
(owner): a stale code fails visibly at evaluation (BR-AUTOMATION-RULES-ENGINE-005).

### D8 — Destinations leave the engine

Removed: the three YAMLs and locks, their `@app`/`@api` trees and frontend modules, wiring in
`automation.module.ts`, `automation.relations.ts`, `@config/drizzle/aurora-field-schemas.ts` (the
only `@config` file naming them today; its spec counts the automation schemas), seed entries, navigation, routes, icons, i18n, `AutomationRulesEngineDestinationResolverService`,
`createDestinations` in the run input and the adapter, `destinations` and the two snapshot types in
the port. The fixture `RECORD_DESTINATIONS` becomes `FORWARD` with an inline `EMAIL_LIST` (D11).
Alternative rejected (owner): **keeping destinations** — a master of mailboxes is an IAG7 concept;
recipients inline in the row are what the PRD examples describe (`PRD_Portal_Proveedores_IAG7.md:109`).

### D9 — One write door

`rules-engine-rule`, `rules-engine-condition`, `rules-engine-action`: `create` moves to a qualified
entry `{ operation, layers: [api, ui] }` (the `app` layer stays: the save handler uses the services).
The generator accepts `layers` only on `create`, so `updateById` and `deleteById` are removed with a
plain `excludedOperations` entry plus `excludedFiles` for their api controllers, resolvers and DTO,
following the `rules-engine-entity` / `rules-engine-field` precedent; the column, row and cell writes
are removed the same way. `update`/`delete`/bulk remain fully excluded as today. Reads stay.
Because YAML cannot remove the list screens or navigation entries, their frontend folders are
deleted with their routes, navigation entries, icons and i18n; `blueprint/automation/CONTEXT.md`
records that their frontend must not be regenerated (doing so would only bring back read-only
screens: a visible failure). The four new modules get no generated frontend either (D13).

The BR-007 guards move from the (now unreachable) condition/action handlers to the save path, which
calls the same pure guard; the handlers keep their code untouched.

### D10 — Two permissions, generated names

Structure: `automation.rulesEngineDefinition.update`; rows: `automation.rulesEngineDefinitionRow.update`.
Both are generated by the seed of their module, follow the convention, and match the scaffold
defaults of the definition `save`/`reorder` (`.update` of the definition) and of the row `reorder`
(`.update` of the row). The save resolver and controller declare
`@Auth('automation.rulesEngineDefinition.update', 'automation.rulesEngineDefinitionRow.update')`
(any of), and the handler enforces the parts:

- structure part = definition name, columns (id, kind, field, operator, action type, allowed
  values, order) and creation;
- rows part = rows (id, active flag, order) and their cells restricted to columns that survive the
  save (deleting a column removes its cells under the structure permission alone);
- a part that changes without its permission → 403 before any write. The account comes from
  `@CurrentAccount()`, its permissions from `dPermissions.all`.

The definition `deleteById` resolver and controller change their `@Auth` from the generated
`.delete` to `.update` of the definition, so deleting stays a structure operation.

Alternative rejected: hand-added names (`…editStructure`, `…editRows`): they must be re-applied
after every regen of the seed, and the generated ones already express the split.

### D11 — Fixture vocabulary imitating PRD F8

Fields: `CODE` (`TEXT`), `CHANNEL` (`TEXT`, nullable, keeps `EXISTS`/`NOT_EXISTS` meaningful),
`STATE` (`OPTIONS`, resolver = machine states). Actions, without side effects, each returning its
parameters as output: `FORWARD` (`recipients` `EMAIL_LIST` required), `HOLD` (`days` `NUMBER`
required), `ASSOCIATE_PARTNER` (`partnerCode` `REFERENCE` required; resolver searches a constant list
of five fake partners in the registration file — no new aggregate, the fixture carries no business
logic), `FAIL`, and `MOVE_TO_STATE`. "Delete" and "approve" of F8 have no parameters and add nothing
the fixture does not already prove.

### D12 — Constraint recorded for T-135 / T-140 (not built here)

An external, irreversible side effect (an email, a call to SAP) must be emitted after the evaluation's
transaction commits (an event), never inside it: a savepoint cannot undo it and the consumer's
transaction may still roll back. State-changing actions (move to state, associate, hold) stay
synchronous inside the evaluation. Events and webhooks are the future no-code extension path for
complex cases; out of scope.

### D13 — The panel (T-139)

Placement: `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/`, the frontend
folder of the definition aggregate, so no parallel module exists. No `catalyst generate front` for
the four new modules (it would emit list/detail screens and navigation entries that duplicate the
panel); the panel's data-access is hand-written.

```
rules-engine-definition/
├── index.ts
├── data-access/  rules-engine-definition-panel.graphql.ts   (entities, catalog, definitions with relations, save, reorders, options)
│                 rules-engine-definition-panel.resolvers.ts (ResolveFn: entities)
│                 rules-engine-definition-panel.derive.ts    (+ .spec.ts: draft ↔ payload, dirty parts, cell control kind, reorder lists, display text)
├── features/     rules-engine-definition-panel.page.ts      (routed list: entity, compact tables, drag)
│                 rules-engine-definition-detail.page.ts     (routed detail: structure + rules, one Save)
└── ui/           rules-engine-definition-table.component.ts    (presentational compact table)
                  rules-engine-definition-editor.component.ts   (name, columns, rows)
                  rules-engine-definition-cell.component.ts     (typed control switch)
                  rules-engine-string-list-input.component.ts   (email list / allowed values)
```

- Container-presentational: the pages own data and calls; `ui/` components take inputs and emit.
- List and detail (owner, visual pass of 3.13): the list reads and orders definitions; the detail
  (`automation/rules-engine-definition/new` and `/:id`) composes one definition, with the structure
  (name, then condition columns, then action columns, never interleaved) visually apart from the
  rules (rows). Save returns to the list; leaving the detail with unsaved changes asks for
  confirmation through the route's `canDeactivate`. One page holding both distracted from the
  definition being composed.
- Data: fetchers and composables of `@aurora/modules/graphql` (discovery protocol of
  `catalyst-data-layer` at apply time); the catalog is read with the generated field, operator and
  action-type documents filtered by `entityId`.
- Controls: Helm primitives only (input, select, switch, button, table, badge, dialog); references
  through `@aurora/components/async-search-select` with the options query; the typed-control switch
  follows `custom-field-capture-form` (Signal Forms with `applyEach` over a record), the string-list
  input is panel-local (promote to `@aurora/components` only when a second consumer appears).
- Drag: `@angular/cdk/drag-drop` (`CdkDropList`/`CdkDrag` with handle), as in
  `production-planning/planner/features/planner.component.ts:1-8,103-125`; one drop list for
  definitions, one per definition for rows (no connected lists, so rows never cross definitions);
  optimistic move, restore on error.
- Permissions: `CurrentAccountService.hasPermission`
  (`frontend/src/@aurora/modules/authentication/shared/current-account.service.ts:59`) drives
  `canEditStructure` / `canEditRows`.
- Routing and navigation: hand-added route `automation/rules-engine-definition` in
  `automation.routes.ts`, one entry `navigation.RulesEngineDefinitions` ("Reglas" / "Rules") with
  permission `automation.rulesEngineDefinition.access` in `automation.navigation.ts`, its icon in
  `automation-icons.providers.ts`; page header icon + title + subtitle; container from
  `listContainerClass('standalone')` (`layout-design-system`). Texts in the `automation` Transloco
  scope.

Alternatives rejected (owner): **a diagram canvas (ngDiagram or similar)** — rules are tabular; a
canvas adds a dependency and hides the order the engine actually uses. **Generated grids per
aggregate** — no transaction, one rule at a time.

### D14 — Hit-policy types now: rejected

COLLECT is what the PRD asks ("acumulativo", `PRD_Portal_Proveedores_IAG7.md:34,102`) and what
BR-AUTOMATION-RULES-ENGINE-001 states. A `hitPolicy` with one value is a declaration nobody uses.

### D15 — Test strategy and runners

- Backend unit (Vitest, red → green): declaration validator, registrar metadata sync, options
  handler, the four pure functions of D3, the save / reorder / delete handlers with mocked services,
  the fixture registration. Runner: `pnpm --filter aurora-back test src/@app/automation/` scoped to
  the file under test (and `src/@bridges/automation/rules-engine/`, `src/@app/fixture/` likewise).
- Backend acceptance: `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts`
  rewritten to author rules through definitions; it boots the app and migrates the shared database,
  so the main session launches it (`npx vitest run --config ./vitest.config.e2e.ts …` from
  `backend/`), never a sub-agent.
- Frontend (Vitest through Angular): `*.derive.spec.ts` for the pure logic, component specs for the
  page (permission gating, save error keeps edits, reorder restore). Runner:
  `pnpm --filter aurora-front test --include=src/app/domains/admin/apps/automation/**/*.spec.ts --watch=false`.
- Every new test must fail when the logic it covers is broken (verification gate).

### D16 — Deferred extensions and their additive path

- **Per-definition hit policy (FIRST).** Add `hitPolicy` to the definition with default `COLLECT`;
  the evaluator reads the rule's `definitionId` and, for a FIRST definition, skips its remaining rules
  after the first match. Additive: existing definitions keep COLLECT.
- **Trigger / moment.** Add `trigger` to the definition with a default code; `evaluate` gains an
  optional trigger and filters rules by their definition's trigger. Additive: the default keeps
  today's behavior.

Both rely on the `definitionId` every generated rule carries (D1).

## Risks / Trade-offs

- [Two administrators save the same definition] → Last write wins; the full renumber of D4 makes
  priorities consistent again on the next save or reorder. A row lock (`SELECT … FOR UPDATE`, precedent
  `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:200-212`) is the
  remedy if an incident appears; not built now (no incident).
- [Running the backend from a worktree migrates the shared dev database] → The drop of the
  destination tables would break checkouts still on `main`. Do not boot the backend of this branch
  against the shared database before merge, or set `DATABASE_MIGRATE_ON_BOOT=false` and use a
  separate database.
- [Drizzle constraint names over 63 characters] → After `db:generate`, read the SQL; add
  `indexName` or adjust where a name would be truncated.
- [Dropping and creating tables in one diff triggers `missing_hints`] → One generated migration per
  task step (drops in T-246, creations in T-247); answer `create`, never `rename`, and check the SQL.
- [Regenerating the rule, condition or action frontend revives screens] → Documented in
  `CONTEXT.md`; the screens would be read-only (writes are excluded in the `ui` layer).
- [An options resolver leaks data] → Resolvers return `{ code, label }` only, documented in the
  skill; the query is behind authentication and `automation.rulesEngineEntity.get`.
- [Unused generated permissions (`create`, `delete`, `upsert` of the new modules, writes of rule,
  condition and action)] → They guard nothing; same situation as the catalog modules today. The
  collector re-registers them on every boot, so purging them would be undone.
- [Rule and condition ids churn on every save] → Only the non-persisted evaluation result references
  them; the consumer trace (F14) should log the rule's `definitionRowId` when it needs a stable link.

## Migration Plan

T-246 (in this order):

1. Count with `pnpm db:query`: permissions `LIKE 'automation.rulesEngineMailbox%'` and
   `LIKE 'automation.rulesEngineDestinationCode%'` (the second covers the pivot) and their role links.
2. Remove the three modules, regenerate the field and action-type modules with the new columns, then
   `pnpm db:generate --name drop-rules-engine-destinations` and
   `pnpm db:generate --name add-rules-engine-typed-vocabulary`; read both SQL files.
3. `pnpm db:generate --name purge-rules-engine-destination-permissions --custom`: pivot rows first,
   then `iam_permission` rows, comment with the measured counts (precedent
   `20260930204014_purge-tools-state-machine-permissions`).

T-247:

1. Count rules by entity with `pnpm db:query`. If any rule belongs to an entity other than
   `FixtureStatefulItem` or the e2e probe entities, STOP and ask the owner.
2. `pnpm db:generate --name purge-rules-engine-legacy-rules --custom` (actions, conditions, rules),
   generated BEFORE the schema migration so it runs first.
3. Add the four YAMLs and the rule columns, regenerate, `pnpm db:generate --name add-rules-engine-decision-tables`.

Rollback: Drizzle has no down migrations. Before merge, revert the branch; after deploy, a forward
migration recreates what is needed (no production data exists for these tables today).

## Open Questions

- Parameter labels are code-owned and single-language. If IAG7 needs them translated or editable,
  they can move to the catalog later without changing this design.
- The exact number of legacy rules and destination permissions in each environment is measured at
  apply time (Migration Plan); the plan only changes if non-fixture data appears.
