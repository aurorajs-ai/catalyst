# Tools

## Purpose

Cross-cutting platform capabilities offered to every other bounded context: database migrations, stored procedures, webhooks, application-wide key-value configuration, runtime-defined custom fields, and a configurable state machine. Central hub for cross-cutting technical concerns.

## Modules

| Module | Responsibility |
|--------|----------------|
| migration | Database schema migration management. Tracks migration scripts (up/down), versioning, execution status, and provides APIs for running migrations programmatically. |
| procedure | Database stored procedure, function, and trigger management. Tracks versioning, execution, and hash-based change detection for procedural database objects. |
| webhook | Outbound webhook configuration. Defines endpoints, events to trigger, HMAC secrets for signature verification, and service-specific metadata. |
| webhook-log | Append-only audit log for incoming webhook requests. Records URL, headers, and body of each webhook invocation for debugging and compliance. |
| key-value | Application-wide configuration store. Supports multiple data types (string, number, boolean, date, object, array, secret) with caching and activation control. |
| custom-field-group | Visual section rendered on a consuming entity's form and reuse unit for its definitions. Associates to N entities via its own `entityTypes` array (aggregateName strings, array-contains resolution). `sort` orders it among sibling groups (ascending, NULLs last, ties by `rowId`). `isTab` renders it as its own runtime tab instead of a section, in the standalone view-mode form only. `icon` is an image URL (not a Lucide name) rendered as an `<img>` beside the label/tab trigger. `headerClasses` merges Tailwind utility classes over the default section-header style. |
| custom-field-definition | Typed field definition (TEXT/NUMBER/DATE/BOOLEAN/SELECT/MULTISELECT/ENCRYPTED), belonging to exactly one group. Carries `required`, `searchable` and, for NUMBER, `scale`. `type` is fixed at creation (`createOnly`) — an update cannot change it, since existing rows would be left in the old value column, unreadable under a new one. ENCRYPTED is stored as ciphertext (`value_encrypted`), masked on every read, and never searchable/filterable/sortable. `sort` orders it among sibling definitions within its group (same rule as `custom-field-group.sort`). `classes` merges Tailwind utility classes over the field's per-type default width. Consuming aggregates resolve it through `IToolsCustomFieldDefinitionReader`. |
| custom-field-option | Option catalog backing SELECT/MULTISELECT definitions. Each option belongs to exactly one definition and carries an immutable machine `code` plus a translatable label. |
| custom-field-entity | Registry of aggregates enabled for custom-field association, self-registered at boot by each consuming BC through `IToolsCustomFieldEntityRegistrar`. Populates the `custom-field-group` form's `entityTypes` selector. |
| state-machine-machine | One row per consuming entity (`entityType`, unique) and the scope that owns its categories, states, transitions and history. Created only by the consumer's boot registration; the client edits the `label` and can neither create nor delete a machine. |
| state-machine-category | Consumer-owned category codes per machine (for example `ENTRY`, `ERROR`), scoped to one machine so two machines may each declare their own. Created only by registration; the client edits `label` and `sort` and cannot create or delete a category. |
| state-machine-state | A machine's states: `code` and `machineId` fixed at creation, `name`, `color`, `sort` and category. Exactly one state per machine is initial (`isInitial`); `isMinimum` (`readOnly`, written only by registration) marks states the consumer's code depends on. |
| state-machine-transition | Allowed edges (from state, to state, `isAutomatic`), unique per edge and mode, with the authorized roles as a many-to-many to `iam/role` through the pivot `state-machine-transition-role` (declared inside this module's YAML). |
| state-machine-history | Append-only row per entry and per transition: machine, item, from state (null on entry), to state, account (null when automatic), mode and instant. Only read operations are exposed. |

## Custom fields capability

`hasCustomFields: true` on a consuming module's YAML (outside `tools`) opts that aggregate into
value capture. The generator then emits, per module: a satellite table
`<bc>_<module>_custom_field_value` (typed columns), a value repository and value service, a
`customFieldValues` GraphQL relation and input, and a boot registration provider — no hand-written
seeder.

- **Write path.** The generated `create` and `updateById` take `customFieldValues:
  [{ definitionId, value }]` in the same payload as the parent entity, and persist the parent plus
  every value in ONE database transaction. Each value is validated, fail-closed, through
  `IToolsCustomFieldDefinitionReader` before any write: an unknown or unassociated `definitionId`
  is rejected, and each value is type-checked against its definition (NUMBER rounded to `scale`;
  SELECT/MULTISELECT option ids checked against `listActiveOptionIds`; ENCRYPTED — a string —
  encrypted exactly once into `value_encrypted`, never returned by any read, recoverable only
  server-side through the value repository plus `Crypt.decryptWithAuroraPrivateKey`).
- **Required semantics.** `create` rejects a missing required definition. `updateById` evaluates
  the RESULTING state — persisted values merged with submitted ones, where a submitted `null`
  deletes and an unsubmitted definition is left untouched — even when the update sends no
  `customFieldValues` at all. Consequence: once a new required definition is associated with an
  entity type, existing records cannot be updated until that field is filled.
- **Bulk operations.** The generated `createBatch` and `upsert` reject with 400 any item carrying
  a non-empty `customFieldValues`; they run no required check. The programmatic bulk write path is
  a separate, not-yet-built capability.
- **Read and filtering.** `customFieldValues` is read like any other eager-loaded relation (via
  the query's `relations` block), and filtered the same way: a predicate nested under the
  `customFieldValues` relation key in `where` compiles to an EXISTS, including the paginated
  `count`. No custom-field-specific backend filter code exists.
- **Registration.** Each opted-in module's boot provider registers its `aggregateName` in
  `custom-field-entity` through `IToolsCustomFieldEntityRegistrar`, so it appears in the group
  form's `entityTypes` selector with no manual seeding.
- **Frontend.** The generated form, its form-embed variant (a child edited inside its parent's
  grid) and the generated list reach the catalog through the abstract `CustomFieldCatalogService`
  port (`@aurora/components/custom-field-capture-form/`), never by importing the `tools` domain.
  The concrete adapter lives in the `tools` domain and is bound in `app/aurora.provider.ts`; an
  application that installs `tools` must add that binding, because the packager strips it from the
  scaffold.
- **Live example.** `cliter/fixture/` (`custom-field-parent`, `i18nStrategy: table`;
  `custom-field-child`, no i18n) exercises the whole capability end to end, covered by
  `backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts`.
- **Layout (add-custom-field-layout).** Groups/definitions order by `sort` (ascending, NULLs last,
  ties by `rowId`); a group with `isTab: true` renders as its own runtime tab in the standalone
  view-mode form only (dialog mode and the form-embed always render it as a section). Admin
  `classes`/`headerClasses` merge over the type/section defaults with `hlm()`. Because these classes
  arrive from the database, `frontend/src/styles.css` carries a Tailwind `@source inline(...)`
  safelist forcing the grid-span and spacing utilities into every build — see
  `backend/.claude/skills/catalyst-tools/SKILL.md` § Layout for the full contract.
- **Required role permissions.** Any role that uses an entity with `hasCustomFields: true` must
  also be granted `tools.customFieldGroup.get`, `tools.customFieldDefinition.get` and
  `tools.customFieldOption.get` — the generated list/form calls the catalog adapter, which reads
  through these three. Permission-to-role assignment is manual (seeds ship `roleIds: []`); a role
  missing them breaks the list/form for that entity with no generator-side guard against it.

## State machine capability

A consuming entity gets a lifecycle whose states and transitions live in editable tables. The
consumer declares its entity, categories and minimum states in code; the client edits everything
else without a deploy. The machine only answers "is this edge allowed for this caller" and records
it: retry counting, scheduling, notices and concurrency on the consumer's row stay in the consumer.

- **Ports** (tokens exported by `BridgesModule`, adapters in `@bridges/tools/state-machine/`):
  `TOOLS_STATE_MACHINE_REGISTRAR` (`register`), `TOOLS_STATE_MACHINE_TRANSITIONER` (`enter`,
  `transition`) and `TOOLS_STATE_MACHINE_READER` (`findStateByCode`). A consumer never imports
  `tools` application code.
- **Registration.** On every boot the machine, each declared category and each declared minimum
  state are found by code and created when missing; an existing row is never updated, so client
  edits survive. The initial configuration (other states, transitions, transition roles) is seeded
  only on the boot that creates the machine, in one transaction. A malformed declaration (not
  exactly one initial state, duplicate codes, unknown category or state code) fails boot naming the
  entry and writes nothing. A minimum state added to the declaration later is created not initial.
- **Guards** live in the generated handlers of each module, so the admin screens and the ports
  share them: a state's category and a transition's two states belong to the row's own machine; a
  minimum state cannot be deleted or change category (name and color stay editable); marking a state
  initial clears the previous initial in the same transaction, and the initial state can be neither
  unflagged nor deleted.
- **Transitions.** A transition runs only when the row (from, to, mode) exists. A manual one needs
  an account holding one of the row's roles; a manual row with no roles runs for nobody
  (fail-closed). An automatic one ignores roles and records no account. The consumer passes its
  STORED state as `from`, so a stale request is rejected when that edge does not exist. A
  non-initial state with no incoming transition is unreachable: there is no "reserved" flag.
- **Consumer contract.** The consumer stores its state as a `stateId` relation to
  `tools/state-machine-state` declared `readOnly: true`, sets it through `enter` on create and
  moves it only through `transition`, inside the same transaction as the history row. Filtering a
  listing by category is a query DSL relation predicate,
  `where: { state: { category: { code: { in: [...] } } } }`; no category-specific filter code exists.
- **Live example.** `cliter/fixture/stateful-item` exercises the whole capability, covered by
  `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts`.

## Key Business Rules

- **Migration Workflow**: Create migration -> isActive=true to enable -> Run up-script -> isExecuted=true on success.
- **Procedure Versioning**: Procedures tracked by version; hash comparison detects drift between code and database.
- **Webhook Signatures**: HMAC-SHA signatures using secret field enable receivers to verify payload authenticity.
- **Configuration Types**: key-value supports 9 types including SECRET for encrypted sensitive data.
- **Append-Only Logs**: webhook-log excludes update operations to ensure audit trail integrity.

## Main Flows

1. **Run Migrations**: Query active, unexecuted migrations -> Execute up-scripts in order -> Mark isExecuted=true -> Set executedAt timestamp.
2. **Deploy Procedure**: Create/update procedure record -> Run up-script API -> Mark isExecuted=true -> Hash stored for drift detection.
3. **Rollback Migration**: Execute down-script -> Set isExecuted=false -> Migration can be re-run after fixes.
4. **Send Webhook**: Event occurs -> Find matching webhook by events array -> POST to endpoint with HMAC signature -> Log response.
5. **Get Configuration**: Query key-value by key -> Check isActive -> Parse value according to type -> Return (use cache if isCached=true).

## Dependencies

- **Uses**: `iam` (the `role` aggregate, through the declarative pivot `state-machine-transition-role` only: a generated cross-BC relation, no behavioral port and no import of `iam` code)
- **Used by**: All bounded contexts (configuration), external systems (webhooks)

## Technical Notes

- **Script Content**: upScript and downScript store raw SQL/DDL for direct database execution.
- **Hash Verification**: procedure.hash is SHA-256 of upScript for detecting local vs. deployed differences.
- **Event Patterns**: webhook.events supports wildcards (e.g., "user.*") for flexible event subscription.
- **Secret Encryption**: key-value with type=SECRET should be encrypted at rest (application responsibility).
- **Execution Order**: migration.executionOrder and procedure.sort control execution sequence within same version.
- **Webhook Digest**: digest API generates HMAC signatures for manual testing.
