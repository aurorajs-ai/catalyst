# Tools

## Purpose

Cross-cutting platform capabilities offered to every other bounded context: database migrations, stored procedures, webhooks, application-wide key-value configuration, runtime-defined custom fields, and a catalog of mailboxes the platform reads and sends from. Central hub for cross-cutting technical concerns.

## Modules

| Module | Responsibility |
|--------|----------------|
| migration | Database schema migration management. Tracks migration scripts (up/down), versioning, execution status, and provides APIs for running migrations programmatically. |
| procedure | Database stored procedure, function, and trigger management. Tracks versioning, execution, and hash-based change detection for procedural database objects. |
| webhook | Outbound webhook configuration. Defines endpoints, events to trigger, HMAC secrets for signature verification, and service-specific metadata. |
| webhook-log | Append-only audit log for incoming webhook requests. Records URL, headers, and body of each webhook invocation for debugging and compliance. |
| key-value | Application-wide configuration store. Supports multiple data types (string, number, boolean, date, object, array, secret) with caching and activation control. |
| mailbox | Catalog of e-mail addresses the platform logs into: one row per address, usable by any bounded context by id. Each direction (inbound = read, outbound = send) has its own provider (inbound `GOOGLE`/`IMAP`/`MICROSOFT_365`, outbound `GOOGLE`/`MICROSOFT_365`/`SMTP`), encrypted JSON secret and server-maintained status (`CONFIGURED`/`VERIFIED`/`CONNECTION_ERROR`). Not the supplier-portal PRD's "Buzones/Códigos" (destination addresses). |
| custom-field-group | Visual section rendered on a consuming entity's form and reuse unit for its definitions. Associates to N entities via its own `entityTypes` array (aggregateName strings, array-contains resolution). `sort` orders it among sibling groups (ascending, NULLs last, ties by `rowId`). `isTab` renders it as its own runtime tab instead of a section, in the standalone view-mode form only. `icon` is an image URL (not a Lucide name) rendered as an `<img>` beside the label/tab trigger. `headerClasses` merges Tailwind utility classes over the default section-header style. |
| custom-field-definition | Typed field definition (TEXT/NUMBER/DATE/BOOLEAN/SELECT/MULTISELECT/ENCRYPTED), belonging to exactly one group. Carries `required`, `searchable` and, for NUMBER, `scale`. `type` is fixed at creation (`createOnly`) — an update cannot change it, since existing rows would be left in the old value column, unreadable under a new one. ENCRYPTED is stored as ciphertext (`value_encrypted`), masked on every read, and never searchable/filterable/sortable. `sort` orders it among sibling definitions within its group (same rule as `custom-field-group.sort`). `classes` merges Tailwind utility classes over the field's per-type default width. Consuming aggregates resolve it through `IToolsCustomFieldDefinitionReader`. |
| custom-field-option | Option catalog backing SELECT/MULTISELECT definitions. Each option belongs to exactly one definition and carries an immutable machine `code` plus a translatable label. |
| custom-field-entity | Registry of aggregates enabled for custom-field association, self-registered at boot by each consuming BC through `IToolsCustomFieldEntityRegistrar`. Populates the `custom-field-group` form's `entityTypes` selector. |

## Custom fields capability

`hasCustomFields: true` on a consuming module's YAML (outside `tools`) opts that aggregate into
value capture. The generator then emits, per module: a satellite table
`<bc>_<module>_custom_field_value` (typed columns), a value repository and value service, a
`customFieldValues` GraphQL relation and input, and a boot registration provider — no hand-written
seeder.

- **Write path.** The generated `create` and `updateById` take `customFieldValues:
  [{ definitionId, value }]` in the same payload as the parent entity, and persist the parent plus
  every value in ONE database transaction. Inside it, after the parent row, the values go through
  `tools`' value store (`IToolsCustomFieldValueStore`), whose single validator checks each value
  fail-closed: an unknown or unassociated `definitionId` is rejected, and each value is
  type-checked against its definition (NUMBER rounded to `scale`; SELECT/MULTISELECT option ids
  checked against the definition's active options; ENCRYPTED — a string — encrypted exactly once
  into `value_encrypted`, never returned by any API read, recoverable only server-side through
  the ciphertext plus `Crypt.decryptWithAuroraPrivateKey`). Any rejection rolls the parent back.
- **Programmatic writes and reads.** Another bounded context (e.g. a handler filling invoice
  fields after OCR) writes and reads an item's values through the same port, token
  `TOOLS_CUSTOM_FIELD_VALUE_STORE`, identifying each field by its immutable definition `key`:
  `saveByKey` (update semantics, same validation as the form, unknown key = 404) and `readByKey`
  (key → typed value). Both accept the caller's transaction in `RepositoryOptions`; without one the
  store opens its own.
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
  form's `entityTypes` selector with no manual seeding, and hands `tools` its generated value
  repository — the only way the value store reaches that entity's satellite table.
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

## Mailbox capability

- **A catalog row is an address the platform authenticates against.** A consumer stores only the
  `mailboxId` (a real foreign key, `ON DELETE RESTRICT`) and never a connection of its own.
  Deleting an in-use mailbox answers 409 `tools.error.mailboxInUse`; `tools` does not name who uses it.
- **Secrets.** One JSON per direction, validated on save by the provider adapter's own parser and
  encrypted at rest; never returned by any read. An empty secret on update leaves the stored one
  untouched, and the form offers a per-provider template (`toolsGetSecretTemplateMailbox`) with a
  "reload template" action.
- **Statuses.** `CONFIGURED` after a valid save, `VERIFIED` / `CONNECTION_ERROR` after a connection
  test (`toolsTestInboundConnectionMailbox`, `toolsTestOutboundConnectionMailbox`, the latter sends a
  real e-mail to a given recipient) or after a consumer reports rejected credentials. The list shows
  the worst of the two directions.
- **Two ports.** Read: `TOOLS_MAILBOX_INBOUND` resolves a connection the consumer hands to
  `MailboxReaderService`, and `reportCredentialsRejected` makes the `CONNECTION_ERROR` transition
  exactly once. Send: `TOOLS_MAILBOX_SENDER.send(mailboxId, mail)`; the secret never leaves `tools`.
- **Requirements.** Sending needs `MAILER_ENABLED=true` (otherwise `tools.error.mailboxMailerDisabled`).
  Microsoft 365 outbound needs the Graph `Mail.Send` application permission; Google needs a service
  account with domain-wide delegation for `https://mail.google.com/`.
- **Out of scope.** System mail (password reset, notices) stays in `@config/mailer`.
- Detail: `backend/.claude/skills/catalyst-tools/SKILL.md` § mailbox.

## Key Business Rules

- **Migration Workflow**: Create migration -> isActive=true to enable -> Run up-script -> isExecuted=true on success.
- **Procedure Versioning**: Procedures tracked by version; hash comparison detects drift between code and database.
- **Webhook Signatures**: HMAC-SHA signatures using secret field enable receivers to verify payload authenticity.
- **Configuration Types**: key-value supports 9 types including SECRET for encrypted sensitive data.
- **Mailbox Secrets**: validated by the provider's own parser, encrypted at rest, masked on every read; one status per direction.
- **Append-Only Logs**: webhook-log excludes update operations to ensure audit trail integrity.

## Main Flows

1. **Run Migrations**: Query active, unexecuted migrations -> Execute up-scripts in order -> Mark isExecuted=true -> Set executedAt timestamp.
2. **Deploy Procedure**: Create/update procedure record -> Run up-script API -> Mark isExecuted=true -> Hash stored for drift detection.
3. **Rollback Migration**: Execute down-script -> Set isExecuted=false -> Migration can be re-run after fixes.
4. **Send Webhook**: Event occurs -> Find matching webhook by events array -> POST to endpoint with HMAC signature -> Log response.
5. **Get Configuration**: Query key-value by key -> Check isActive -> Parse value according to type -> Return (use cache if isCached=true).

## Dependencies

- **Used by**: All bounded contexts (configuration), external systems (webhooks); `business-partner-portal` (legal entity references a mailbox by id)

## Technical Notes

- **Script Content**: upScript and downScript store raw SQL/DDL for direct database execution.
- **Hash Verification**: procedure.hash is SHA-256 of upScript for detecting local vs. deployed differences.
- **Event Patterns**: webhook.events supports wildcards (e.g., "user.*") for flexible event subscription.
- **Secret Encryption**: key-value with type=SECRET should be encrypted at rest (application responsibility).
- **Execution Order**: migration.executionOrder and procedure.sort control execution sequence within same version.
- **Webhook Digest**: digest API generates HMAC signatures for manual testing.
