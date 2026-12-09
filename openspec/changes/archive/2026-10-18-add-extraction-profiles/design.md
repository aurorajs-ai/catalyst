## Context

See proposal.md (Why). Facts from the code that shape the approach:

- The dictionary from T-274 is `BusinessPartnerPortalExtractionField` (`blueprint/business-partner-portal/extraction-field.aurora.yaml`): `scope`, `origin`, `code`, `context`, unique `(scope, origin, code)`, `front.displayField: code`. Its context is read by `BusinessPartnerPortalExtractionFieldContextService` (`backend/src/@app/business-partner-portal/extraction-field/shared/services/`).
- The only deletion of dictionary rows is the CUSTOM reconciliation (`business-partner-portal-extraction-field-custom-reconciler.service.ts:98-115`): one `DRIZZLE_CONNECTION.transaction`, `createBatch` of the missing rows, then the generated `delete` handler with `where: { id: { in: staleIds } }`. Aurora YAML has no `onDelete: cascade` for ordinary relationships, and every relationship of this BC uses `avoidConstraint: true`.
- The invoice header has `businessPartnerId` and `legalEntityId`, both nullable, many-to-one, `avoidConstraint: true` (`purchase-invoice-header.aurora.yaml:56-84`). Both are NULL until the resolver step assigns them (BR-BPP-PURCHASE-INVOICE-HEADER-004).
- Supplier ↔ legal entity is many-to-many through the pivot module `business-partner-legal-entity`, which has generated GraphQL documents in the frontend (`business-partner-legal-entity/data-access/business-partner-legal-entity.graphql.ts`).
- Child-grid precedent: `legal-entity.contacts` and `business-partner.contacts` (`type: relationship`, `widget.type: grid-elements-manager`, one-to-many, `avoidConstraint: true`) with children declaring `front.embedSupport: true` and `front.detailMode: dialog` (`legal-entity-contact.aurora.yaml`, `partner-contact.aurora.yaml`). The generator emits the grid (`packages/cli/src/generator/handlers/front.handler.ts:283`, `__module_name__-detail.component.ts.eta:35,463`). The embed form receives the parent id as `parentValue` (`partner-contact-form-embed.component.ts:301`).
- Composite unique on a foreign key is declared with `index: unique` + `indexFields` on the FK property (`blueprint/tools/custom-field-option.aurora.yaml:31-36`).
- A generated form renders a `boolean` only as a switch (`partials/fields/boolean-field.eta`). An `array` of `varchar` renders only with `widget.type: dialog-string-list` or `inline-string-list` (T-283, archived change `2026-10-17-add-string-list-widget`): the generator emits `au-string-list` with the `StringList.*` texts and an entry-length validator from `arrayOptions.maxLength`. In dialog mode, a list opened from a form that is itself in a dialog closes alone on an outside click (the `@spartan-ng/brain` patch in `patches/`).

## Goals / Non-Goals

**Goals:**

- Three generated aggregates whose shape (owner, uniqueness, immutable identity) is declared in YAML.
- One read-only service that computes the effective profile from an invoice id, whose merge is a pure function tested without a database.
- The deletion of a dictionary field removes its configuration rows where the deletion is born, in the reconciliation.

**Non-Goals:**

- Sending an invoice to review when a required field is absent after step 2 (T-276), and validating extracted values against `admittedValues` (PRD decision 7).
- Cleaning configuration rows when a supplier or a legal entity is deleted. Their contacts follow the same pattern today (`business-partner-portal-delete-business-partner-by-id.handler.ts:73-96` deletes no child rows); no incident asks for more.
- A read-time filter for orphan rows (owner decision 7): the reconciliation removes them before the dictionary row, so an orphan is a bug to see, not to hide.
- An API endpoint for the effective profile: T-276 consumes the service in process.

## Decisions

### D1. Three aggregates, named after the existing child-module convention

| Module (`moduleName` / `moduleNames`) | Aggregate | Owner FK |
| --- | --- | --- |
| `extraction-template-field` / `extraction-template-fields` | `BusinessPartnerPortalExtractionTemplateField` | none |
| `legal-entity-extraction-field` / `legal-entity-extraction-fields` | `BusinessPartnerPortalLegalEntityExtractionField` | `legalEntityId` |
| `partner-extraction-field` / `partner-extraction-fields` | `BusinessPartnerPortalPartnerExtractionField` | `businessPartnerId` |

The names follow `legal-entity-contact` / `partner-contact`. All three: `hasOAuth: true`, `hasTenant: false` (declared explicitly; the supplier has a `tenantId` but this configuration is administrator data, and per golden rule 1 nothing is inferred from the parent), `hasAuditing: true`, `front.detailMode: dialog`. The two owned ones add `front.embedSupport: true`.

| Property | Type | Flags | Why |
| --- | --- | --- | --- |
| `id`, `rowId` | `id`, `bigint` | `rowId` unique, `indexName` `bpp_extraction_template_field_row_id` / `bpp_le_extraction_field_row_id` / `bpp_partner_extraction_field_row_id` | Mandatory fields. |
| `legalEntityId` (legal-entity level) | `id` | `nullable: false`, `createOnly: true`, many-to-one to `business-partner-portal/legal-entity`, `field: legalEntity`, `avoidConstraint: true`, `index: unique`, `indexFields: [legalEntityId, extractionFieldId]`, `indexName: bpp_le_extraction_field_owner_field` | One row per field and owner; the composite index leads with the owner, so it also serves "rows of this owner" and no extra index is needed. |
| `businessPartnerId` (supplier level) | `id` | same, to `business-partner-portal/business-partner`, `field: businessPartner`, `indexName: bpp_partner_extraction_field_owner_field` | Same. |
| `extractionFieldId` | `id` | `nullable: false`, `createOnly: true`, many-to-one to `business-partner-portal/extraction-field`, `field: extractionField`, `avoidConstraint: true`, `widget.type: select`; on the global level also `index: unique`, `indexName: bpp_extraction_template_field_extraction_field_id` | The field a row configures. `select`: the dictionary holds tens of rows. |
| `isRequired` | `boolean` | `nullable: false`, `defaultValue: false` | Returned to T-276; renders as a switch. |
| `context` | `text` | `nullable: true` | The level's own context. NULL = none. |
| `admittedValues` | `array`, `arrayOptions.type: varchar`, `arrayOptions.maxLength: 128` | `nullable: true`, `widget.type: dialog-string-list` | The owner prefers the dialog widget (T-283 session): two of the three forms are embeds already inside a dialog. Category 1 of the JSONB/array rule in `catalyst-schema` (plain values without identity, like `iam/account.tags`); the description states it. NULL or empty = no restriction declared. |
| `createdAt`, `updatedAt`, `deletedAt` | `dateTime` | `nullable: true` | Mandatory fields. |

Every index name is ≤ 63 characters with the `bpp_` prefix. `createOnly` on `extractionFieldId` and on the owner FK makes the identity of a row immutable through the API (spec: "Identity of a row cannot change"); it requires `upsert` excluded.

`excludedOperations` on the three: `count`, `createBatch`, `getRaw`, `max`, `min`, `sum`, `updateAndIncrement`, `upsert` everywhere; `delete` (many) excluded in `api` and `ui` only, because the reconciliation needs the `@app` handler (D5) and the precedent `extraction-field.aurora.yaml` uses the same layer-qualified form. Kept: `create`, `find`, `findById`, `get`, `paginate`, `updateById`, `deleteById`.

Rejected: one aggregate with a `level` enum and two nullable owner FKs. It needs a hand-written check that exactly the right FK is set per level, three partial unique indexes the YAML cannot declare, and it cannot hang a clean grid on each parent (owner decision 1, option A).

### D2. Parents and navigation

`legal-entity.aurora.yaml` and `business-partner.aurora.yaml` gain an `extractionFields` property (`type: relationship`, `nullable: true`, `widget.type: grid-elements-manager`, one-to-many, `singularName: extractionField`, `key: legalEntityId` / `businessPartnerId`, `field: legalEntity` / `businessPartner`, `avoidConstraint: true`), the same shape as their `contacts`. Both parents are regenerated with `--force` and reconciled hunk by hunk: only hunks that exist because of `extractionFields` are adopted (`catalyst-cli`, relevance first).

Only `extraction-template-field` gets a sidebar entry and icon. The two owned modules are reached only from their parent's detail; a regenerated navigation entry or icon for them is reverted, as are unrelated hunks of the three BC-scope files (`business-partner-portal.seed.ts`, `.navigation.ts`, `-icons.providers.ts`). The new permissions of the three modules are kept, and their names are checked for uniqueness.

### D3. Dictionary picker label

`extraction-field.aurora.yaml` changes `front.displayField` from `code` to the template `'{code} ({scope}, {origin})'`. The three forms pick a dictionary field through `select`, whose label comes from the target's `displayField`; with `code` alone, a key active on header and line, or a CUSTOM key equal to a FIXED code (BR-BPP-EXTRACTION-FIELD-001 cases 5, 8, 9), shows two identical options. The template contains no `{`, `}` or `@` outside placeholders, so it passes the `select` path check. The three new modules are generated after this edit; `extraction-field` itself is regenerated only if `grep` shows that one of its own generated files consumes `displayField`.

### D4. Effective profile: one service plus a pure merge

Location: the BC's `backend/src/@app/business-partner-portal/shared/services/`, because it composes five modules (invoice header, dictionary, the three levels) and belongs to none of them. Two files:

- `business-partner-portal-extraction-profile.merge.ts`: a pure function `mergeExtractionProfile({ globalRows, legalEntityRows, partnerRows })` that indexes by `extractionFieldId` and, per field, takes the supplier row, else the legal-entity row, else the global row — the whole row, never a field-by-field mix within a row. Output entries are sorted by scope then code, so the consumer and the tests get a stable order.
- `business-partner-portal-extraction-profile.service.ts`: `main(invoiceId: string, handlerMeta?: HandlerMeta): Promise<BusinessPartnerPortalEffectiveExtractionField[]>`. It reads the header through the generated find-by-id handler (not found → the handler's `NotFoundException` propagates), then reads the global rows, the rows of `legalEntityId` (skipped when NULL) and the rows of `businessPartnerId` (skipped when NULL) through the generated `get` handlers, each with `relations: { extractionField: true }` to obtain scope, origin, code and dictionary context in the same read. It passes `handlerMeta` to every read so a caller inside a transaction (T-276) keeps one connection.

Entry shape (exported type from the same folder):

```ts
interface BusinessPartnerPortalEffectiveExtractionField {
  extractionFieldId: string;
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
  dictionaryContext: string | null;
  profileContext: string | null;
  isRequired: boolean;
  admittedValues: string[];
}
```

`admittedValues` is normalized to `[]` when NULL, so the consumer has one empty case. "At least one field" is `result.length > 0`; no separate flag (YAGNI).

Rejected: reusing `BusinessPartnerPortalExtractionFieldContextService` for the dictionary context — it looks up by `(scope, origin, codes)`, while the profile rows already carry `extractionFieldId`; the eager-load is one read instead of two. Rejected: copying template rows into each supplier on save (the PRD forbids copies; AC #3).

The service and the merge cite the new effective-profile rule (`@rule`) once `/business-rules:promote` assigns its id (task 11).

### D5. Deletion where it is born: the reconciliation

`BusinessPartnerPortalExtractionFieldCustomReconcilerService` gains the three generated `delete` (many) handlers in its constructor. Inside the existing transaction, when `staleIds` is not empty and BEFORE the dictionary delete, it calls each of them with `{ where: { extractionFieldId: { in: staleIds } } }` and the same `handlerMeta`. The early return when nothing is missing or stale stays, so an in-sync run still opens no transaction and deletes nothing. No `@OnEvent` listener on the dictionary's own `deleted` event: the deletion has exactly one origin, and a listener runs outside the transaction and swallows its errors (`@nestjs/event-emitter` `suppressErrors`), which would turn a failed cleanup into a silent orphan.

The deletion by `extractionFieldId` on the two owned tables is not indexed (their composite index leads with the owner). They are small configuration tables and the delete runs only when a custom field leaves; no index until a measurement asks for one.

The reconciler JSDoc keeps its four `@rule` citations and gains the new deletion rule after promote.

### D6. Frontend: grids, admitted values, prefill

- Grids: generated from D2. The embed forms receive `parentValue` (the owner id).
- Admitted values: generated. `widget.type: dialog-string-list` (D1) makes the three forms (`extraction-template-field-form` and the two `-form-embed`) emit `au-string-list` bound to `admittedValues` as `string[]`; trimming, empty and duplicate entries and the 128-character limit are the component's and the generator's, already tested in T-283. No hand-written field.
- Prefill (owner decision 5), only in `new` mode of the two embed forms, triggered when `extractionFieldId` changes:
  - legal-entity row: the generated `get` query of `extraction-template-field` with `where: { extractionFieldId: { eq } }`;
  - supplier row: the generated `get` query of `business-partner-legal-entity` with `where: { businessPartnerId: { eq: parentValue } }`, then the generated `get` query of `legal-entity-extraction-field` with `where: { legalEntityId: { in: <ids> }, extractionFieldId: { eq } }, limit: 1`; with no result, the global query above.
  
  The found row patches `isRequired`, `context` and `admittedValues` of the form; nothing else is stored. Uses the existing generated GraphQL documents of those modules; no new endpoint (YAGNI). With several legal entities the first returned row wins: it is only a guide.

### D7. Test strategy

TDD (red → green → refactor) for every hand-written piece; CLI-generated files (`@aurora-catalyst-generated`) are exempt.

| Piece | Spec | Runner |
| --- | --- | --- |
| Merge | `business-partner-portal-extraction-profile.merge.spec.ts`: winner per level, whole-row win (empty context or empty values do not fall back), field-by-field across fields, absent levels, empty input, stable order | `pnpm --filter aurora-back test src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile` |
| Service | `business-partner-portal-extraction-profile.service.spec.ts` with in-memory doubles of the generated handlers that filter their arrays by the received `where`: NULL supplier / legal entity skip their reads, another legal entity's rows do not apply, not-found propagates, `handlerMeta` reaches every read; AC #3: mutate the in-memory global row and read invoices of two suppliers without own rows (both see the change) and of a supplier with its own row (unchanged); no write handler is ever called | same |
| Reconciler | extend `business-partner-portal-extraction-field-custom-reconciler.service.spec.ts`: the three configuration deletes run with `extractionFieldId in staleIds`, in the SAME transaction, BEFORE the dictionary delete (call order); none runs when nothing is stale | `pnpm --filter aurora-back test src/@app/business-partner-portal/extraction-field/` |
| Prefill | component specs of the two embed forms with the GraphQL documents stubbed; the prefilled `admittedValues` reaches the generated `au-string-list` field | from `frontend/`: `npx ng test --include='src/app/domains/admin/apps/business-partner-portal/<module>/**/*.spec.ts' --watch=false` |

Each test must fail if the logic it covers breaks (for example, swapping the winner order or concatenating contexts).

## Risks / Trade-offs

- [`createOnly` on the owner FK of an embedded child] → if the generated embed form sends `legalEntityId` / `businessPartnerId` on update, the API rejects the edit with 400. Mitigation: task 8 edits a row from each grid in the running panel; a failure is a generator defect fixed in the `.eta` template (`packages/cli/` is a soft path), not by dropping `createOnly`.
- [Regenerating `legal-entity` and `business-partner` with `--force`] → many `.origin` files over customized modules, and template drift can ride along. Mitigation: one file at a time, relevance first, never `origin accept` on a directory (`catalyst-cli`).
- [Order of `extractionField` eager-load on `get`] → if the generated `get` handler rejects `relations` for a relation not registered in `business-partner-portal.relations.ts`, the service cannot read scope/code. Mitigation: the relations file is generated from the many-to-one; the service spec covers the shape and task 7 boots the app and reads one profile.
- [Supplier or legal entity deleted] → its configuration rows stay as orphans (Non-Goals). They are never read for an invoice whose FK points elsewhere.

## Migration Plan

One Drizzle migration with the three tables and their named indexes (`pnpm db:generate --name add-extraction-profiles`), applied at boot. No data to migrate: the tables start empty. Rollback: revert the PR and drop the three tables with a `--custom` migration if they reached a shared database.
