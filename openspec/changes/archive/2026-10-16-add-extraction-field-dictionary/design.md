## Context

See proposal.md (Why). Facts from the code that shape the approach:

- The extraction writes the header and line fields listed in `WrittenHeaderKey` / `WrittenPositionKey`
  (`business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:43-75`). Some of them
  are read from the document; others are constants, indexes or computed values (mapping at `:180-257`).
- Custom fields reach the OCR as the `key` of every active header and position definition
  (`readExtraFieldNames`, `business-partner-portal-supplier-document-extraction.worker.ts:340-346`), read
  through `listActiveDefinitions(entityType)` of `TOOLS_CUSTOM_FIELD_DEFINITION_READER`
  (`@bridges/tools/custom-field/ports/tools-custom-field-definition-reader.port.ts`). The entity types are
  `BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE.HEADER | POSITION`.
- A definition `key` is globally unique, `varchar(64)` and immutable (`blueprint/tools/custom-field-definition.aurora.yaml:31-37`,
  BR-TOOLS-CUSTOM-FIELD-001). A definition applies to an entity only through its group's `entityTypes`
  (BR-TOOLS-CUSTOM-FIELD-004).
- The `tools` handlers emit, after `main()` resolves and without awaiting listeners
  (`packages/core-back/src/domain/decorators/emit-event.decorator.ts:36-39`):
  `tools.customFieldDefinition.created` (single and batch), `.updated` (by id), `.deleted` (by id and
  many); `tools.customFieldGroup.created` (single and batch), `.updated` (by id), `.deleted` (by id and
  many). There is no bulk-update handler in either module.
- `@nestjs/event-emitter` 12 catches and logs a listener error by default (`suppressErrors ?? true`,
  `event-subscribers.loader.js:108-110`): a listener failure never reaches the emitting operation.
- Nothing in the backend writes custom field definitions or groups at boot (searched outside `tools`).

## Goals / Non-Goals

**Goals:**

- One generated aggregate whose only client-writable column is `context`, declared in the YAML, not
  hidden by hand.
- A FIXED seed, a CUSTOM reconciliation and a context lookup that each do one thing and fail visibly.

**Non-Goals:**

- The line tax percentage (`purchase-invoice-position-tax.percentage`, mapping `:258-263`) and the tax
  breakdown rows (`:290-294`) are read from the document but are not fields of the header or of the
  position row. They have no `scope` value and stay out of the dictionary; adding them is a new scope,
  out of this change.
- No change to what the OCR receives (BR-BPP-SUPPLIER-DOCUMENT-014 untouched); the extraction does not
  read the dictionary yet.
- No locking, retry or ON CONFLICT handling (see D6).

## Decisions

### D1. Schema: `blueprint/business-partner-portal/extraction-field.aurora.yaml`

`aggregateName: BusinessPartnerPortalExtractionField`, `hasOAuth: true`, `hasTenant: false`,
`hasAuditing: true` (same as every module of the BC; the dictionary is installation configuration,
like `legal-entity`). `front.detailMode: dialog` (one editable field), `front.displayField: code`.

| Property | Type | Flags | Why |
| --- | --- | --- | --- |
| `id`, `rowId` | `id`, `bigint` | `rowId` unique, `indexName: bpp_extraction_field_row_id` | Mandatory fields. |
| `scope` | `enum [HEADER, LINE]` | `nullable: false`, `createOnly: true`, `index: unique`, `indexName: bpp_extraction_field_scope_origin_code`, `indexFields: [scope, origin, code]` | Composite unique `(scope, origin, code)`, same shape as `blueprint/tools/procedure.aurora.yaml:30-36`. A FIXED and a CUSTOM row with the same code are two different fields (D5). |
| `code` | `varchar(64)` | `nullable: false`, `createOnly: true` | 64 = length of a definition `key`. |
| `origin` | `enum [FIXED, CUSTOM]` | `nullable: false`, `createOnly: true` | Tells the reconciliation which rows it owns. |
| `context` | `text` | `nullable: true` | The only editable column. `NULL` = no context yet. |
| `createdAt`, `updatedAt`, `deletedAt` | `dateTime` | `nullable: true` | Mandatory fields. |

- Enums are `varchar` columns validated by the generated field schema, no `pgEnum` or `CHECK`
  (verified: `payment-method` schema emits `varchar('direction')`).
- `createOnly`, not `readOnly`: the seeder and the reconciliation write `scope`, `code` and `origin`
  through the generated create handler, whose `@ApplySchema({ operation: 'create' })` rejects a
  `readOnly` key with `400` (catalyst-schema `types-reference.md`, "Property flags"). `createOnly`
  accepts them on create and rejects them on any update, which is exactly "only `context` is editable"
  (acceptance criterion 4). The edit dialog renders them disabled.
- Operations, all declared in `excludedOperations` (layer-qualified grammar,
  `packages/cli/src/generator/domain/excluded-operations.ts`):
  - excluded everywhere: `count`, `create`, `deleteById`, `getRaw`, `max`, `min`, `sum`, `update`,
    `updateAndIncrement`, `upsert` (`upsert` is also required by `createOnly`);
  - `createBatch` and `delete` excluded in `api` and `ui` only: the `@app` handlers stay for the seeder
    and the reconciliation, and neither the API nor the panel can create or delete a row;
  - kept: `find`, `findById`, `get`, `paginate`, `updateById`.
  
  Rejected: keeping the generated create/delete and hiding the buttons by hand (a UI lock the API
  still bypasses, and the next regen restores it); `excludedFiles` path by path (the layer-qualified
  entry is the declarative form; precedent `purchase-invoice-position.aurora.yaml`).

### D2. FIXED lists — what the mapping reads from the document

Code = the Aurora field name. Ids are literal uuidv5 of `businessPartnerPortal.extractionField.<SCOPE>.<code>`
under namespace `3eb6ecd7-2f06-4d41-934c-3f813c96982a` (convention of the payment-method catalog seed).

`HEADER` (16), each copied from an OCR value at mapping `:181-196`:
`supplierLegalName`, `supplierTin`, `supplierAddressLine1`, `supplierAddressLine2`, `supplierCity`,
`supplierPostalCode`, `supplierProvince`, `supplierCountryCode`, `legalEntityTin`,
`supplierInvoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, `subtotal`, `taxAmount`,
`totalAmount`. Out (owner): `discountAmount` and `paidAmount` (constant `0`, `:197-198`),
`legalEntityId` (resolved from the mailbox, `:199`).

`LINE` (4): `description` (`:247`), `quantity` (`:248`), `unitPrice` (`:249`), `positionTotal`
(printed line amount, `:256`, confidence `line.confidence.amount` at `:283`). Out:

- `positionNumber`: the line index plus one (`:246`), confidence always `null` (`:274`).
- `discountPercent`, `discountAmount`: constant `0` (`:250-251`), confidence `null` (`:278-279`).
- `subtotal`: computed `quantity x unitPrice` when both are read (`:253-254`); otherwise it takes the
  same printed `line.amount` that `positionTotal` already reads (`:255`). The document has nothing
  of its own to read for it.

The seed data types each `code` as a key of the generated create input of the header or the position
(`@api/graphql.js`), so a code that is not an Aurora field name does not compile.

### D3. Where each piece lives

All in the dictionary module, `@app/business-partner-portal/extraction-field/shared/services/`, with
the two barrels (`shared/services/index.ts`, `shared/index.ts`), registered in the
`/* #region customizations */` providers of `@api/business-partner-portal/business-partner-portal.module.ts`
(HR-MODULES-001: no parallel module). Every consumer is inside the BC, so plain DI; the only
cross-BC read is the existing `TOOLS_CUSTOM_FIELD_DEFINITION_READER` (HR-BRIDGES-001/002/003), and
the listener subscribes to `tools` event names as strings, importing nothing from `@app/tools`.

| File (prefix `business-partner-portal-extraction-field-`) | Role |
| --- | --- |
| `fixed-seed.data.ts` | The 20 FIXED rows (D2). |
| `fixed.seeder.ts` | `OnApplicationBootstrap`, D4. |
| `custom-reconciler.service.ts` | `main()`, D5; also `OnApplicationBootstrap` (calls `main()`). |
| `custom-field-changed.listener.ts` | The six `@OnEvent`, D7. |
| `context.service.ts` | The lookup for T-276, D8. |

Rejected: `@app/business-partner-portal/shared/services/` (where the payment-method seeder lives):
every piece serves one module, and `catalyst-project-structure` places a one-module piece in that
module.

### D4. FIXED seeder

Gate: `getHandler.main({ where: { origin: { eq: 'FIXED' } }, limit: 1 })`; any row → log one line and
return. Otherwise one `createBatch` of the 20 rows (`context: null`) inside one Drizzle transaction
(`DRIZZLE_CONNECTION.transaction`, `handlerMeta.repositoryOptions.transaction`), as
`business-partner-portal-payment-method-catalog.seeder.ts` does. A failure propagates and fails the
boot, like the precedent; the transaction leaves no partial seed.

The gate reads `origin = FIXED` only, so the CUSTOM reconciliation running first at boot (NestJS runs
bootstrap hooks of one module in parallel) cannot suppress the seed. Rejected: gating on an empty
table (a CUSTOM row would block the seed forever).

### D5. CUSTOM reconciliation

`main()`:

1. Read `listActiveDefinitions(HEADER)` and `listActiveDefinitions(POSITION)` through the port; map
   them to the wanted set `{ (HEADER, key) }` and `{ (LINE, key) }` (a key on both entity types gives
   two rows).
2. Read the existing rows with `origin = CUSTOM` (`getHandler`). FIXED rows are never read nor
   touched here.
3. Missing = wanted minus existing; stale = existing CUSTOM minus wanted.
4. If both are empty, return (idempotent, no write). Otherwise, in one Drizzle transaction:
   `createBatch` the missing rows (`origin: CUSTOM`, `context: null`, new uuid) and `delete` (the
   many-by-filter `@app` handler) with `where: { id: { in: staleIds } }`.

The handlers keep `@ApplySchema` and `Obj.diffAtomic` in play (HR-FLOWS-001, HR-PERSISTENCE-001).
JSDoc cites BR-TOOLS-CUSTOM-FIELD-001 (code = immutable key) and BR-TOOLS-CUSTOM-FIELD-004 (scope
decided by the group's `entityTypes`). The new BR-BPP-EXTRACTION-FIELD rules are cited once
`/business-rules:promote` assigns their ids.

A FIXED field and a CUSTOM field live in different namespaces: a fixed value is an invoice column, a
custom value lives in the custom field store (and its discrepancies carry the `CF_` prefix). So a
custom `key` equal to a FIXED code of the same scope is not a conflict: the unique index is
`(scope, origin, code)` and the reconciliation creates the CUSTOM row beside the FIXED one. There is
no special case for it in the code.

### D6. Concurrency — no lock

The boot run and an event run, or two event runs, can overlap. The unique `(scope, origin, code)` index
decides: the run that inserts second fails with a unique violation, its transaction rolls back, the
listener logs it, and the next trigger (any definition or group event, or the next boot) completes
the set. A stale delete is safe to repeat: the generated delete-many service returns without writing
when nothing matches. No lock, no retry, no `ON CONFLICT`: nothing writes definitions at boot and no
incident is recorded; an in-process mutex would not cover several replicas anyway (golden rule 3).

### D7. Listener

`BusinessPartnerPortalExtractionFieldCustomFieldChangedListener`, one `@OnEvent` per name (stacked, as
`business-partner-portal-business-partner-released.listener.ts`; an array registers a single name):
`tools.customFieldDefinition.created|updated|deleted` and `tools.customFieldGroup.created|updated|deleted`.
It ignores the payload and calls `reconciler.main()`: a group change can move definitions between
header and line, and a full reconcile is two reads. Fire-and-forget like the precedent: no
`try/catch`; the event-emitter loader logs a failure (`suppressErrors` default) and the `tools`
operation is never affected. Events for unrelated entity types also trigger a (no-op) run; filtering
them is an optimisation nobody needs.

### D8. Context lookup (for T-276)

```ts
BusinessPartnerPortalExtractionFieldContextService.main(
  scope: BusinessPartnerPortalExtractionFieldScopeEnum,
  origin: BusinessPartnerPortalExtractionFieldOriginEnum,
  codes: string[],
): Promise<Map<string, string | null>>
```

One `get` with `where: { scope: { eq: scope }, origin: { eq: origin }, code: { in: codes } }`;
returns `code → context` for the rows found. `origin` is part of the key because a FIXED and a CUSTOM
row may share a code. A code with no row is absent from the map: no error, no invented context. A missing
custom row is already a logged reconciliation failure; T-276 treats "absent" and `null` alike (no
context). Empty `codes` → empty map without a query.

### D9. Tests (TDD, `pnpm --filter aurora-back test`, specs beside each file)

| Spec | Fails if… |
| --- | --- |
| `fixed.seeder.spec.ts` | the gate stops filtering by `origin = FIXED` (a CUSTOM row must not skip the seed); a FIXED row present still writes; the rows are written outside the transaction or in more than one batch. |
| `fixed-seed.data.spec.ts` | a code is added to or dropped from the exact HEADER (16) and LINE (4) lists; an excluded code (`discountAmount`, `paidAmount`, `legalEntityId`, `positionNumber`, `discountPercent`, line `subtotal`) appears; ids are not unique literals. |
| `custom-reconciler.service.spec.ts` (port mocked as an object literal) | a missing definition is not created, or is created with the wrong scope (`POSITION` must map to `LINE`) / origin / non-null context; a stale CUSTOM row is not deleted; a FIXED row is deleted; a run already in sync writes anything; a key on both entity types yields fewer than two rows; a custom key equal to a FIXED code is skipped or touches the FIXED row; writes leave the transaction. |
| `custom-field-changed.listener.spec.ts` (real `EventEmitterModule`) | any of the six event names is misspelled or missing (emit each, assert `main()` ran). |
| `context.service.spec.ts` | the query stops filtering by scope or origin; a FIXED and a CUSTOM row sharing a code are mixed up; an unknown code appears in the map; `null` context is altered. |

Generated handlers and the frontend module are not TDD'd (`@aurora-catalyst-generated`).

### D10. Migration, frontend, permissions, docs

- `catalyst generate back module --name=business-partner-portal/extraction-field` and the `front`
  twin, then `pnpm db:generate --name add-extraction-field-dictionary` (catalyst-schema-migrations: the
  CLI writes `*.schema.ts`, never migrations). Review the two index names in `migration.sql`.
- Frontend: generated list + dialog under
  `frontend/src/app/domains/admin/apps/business-partner-portal/extraction-field/`, en/es labels for
  the fields and enum values, sidebar entry in `business-partner-portal.navigation.ts`.
- The regen rewrites the three BC-scope files (`business-partner-portal.seed.ts`, `.navigation.ts`,
  `-icons.providers.ts`) from a partial view (catalyst-cli, "The blind spot"): keep only the
  extraction-field hunks, revert the rest. Permissions land in the seed; assigning them to roles is
  manual.
- `blueprint/business-partner-portal/CONTEXT.md`: a row in the Modules table and a section on the
  dictionary (content, seed, reconciliation and its triggers, context editing, lookup), in Spanish
  like the rest of the file.

## Risks / Trade-offs

- [Two overlapping reconciliations: the losing run rolls back and a just-created custom field stays
  out until the next trigger] → Logged by the event loader; any later definition/group event or the
  next boot repairs it (D6).
- [A definition created inside a caller's still-open transaction emits before commit, so the run may
  not see it] → Not the case for any current writer (panel operations commit before the event);
  the next trigger repairs it.
- [Seed-once: a field the mapping starts reading later never reaches an installation that already has
  FIXED rows] → Owner decision (closed); the change that adds the field adds its row too.
- [Deleting a CUSTOM row loses its context if the definition comes back] → Owner decision (closed).

## Migration Plan

One additive table, applied by `DrizzleMigrationsRunner` at boot before the seeder runs. Rollback =
revert the change; the table holds configuration only.
