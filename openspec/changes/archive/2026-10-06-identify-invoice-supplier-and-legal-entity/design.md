## Context

See proposal.md (Why) and the delta specs for the behavior. State of the code this design builds on
(paths relative to `backend/src/@app/business-partner-portal/`, abbreviated `BPP/`):

- `shared/purchase-invoice-extraction/…-extraction-completion.service.ts` moves a new invoice
  `RECEIVED → EXTRACTED` (then `IN_REVIEW` when doubtful or a listener failed) through
  `BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler.main(…, { isAutomatic: true })`.
  Nothing runs after `EXTRACTED` today (BR-BPP-PURCHASE-INVOICE-HEADER-002).
- The transition handler (`purchase-invoice-header/application/transition/`) owns the transaction:
  port `transition` + `updateByIdService` in one `db.transaction`, then
  `StateEnteredService.main(updated, state)` after commit, `@EmitEvent('…transitioned')`. Nothing
  listens to that event.
- `shared/purchase-invoice-extraction/index.ts` deliberately does not export its services: the
  completion service reaches the transition handler, which reaches the BC `shared` barrel through the
  state-entered service, and a barrel export closes a require cycle (DI sees `undefined`).
- The extraction mapper sets `supplierLegalName`, `supplierTin`, `legalEntityTin` from the OCR and
  `legalEntityId` from the document; `businessPartnerId` and `fiscalPositionId` stay NULL. The
  document keeps the 1:1 link `purchaseInvoiceHeaderId` and the channel data (`receptionChannel`,
  `businessPartnerId` for PORTAL, `legalEntityId`).
- The update-by-id handler (generated, customizations regions) loads state + category, asserts
  editability, checks the payment method, persists `Obj.diffAtomic(payload, stored)`; no transaction.
- `StateEnteredService` sends `INVOICE_IN_REVIEW` on entry into a REVIEW-category state, skipping
  `BLOCKED_WITHOUT_SUPPLIER`/`DUPLICATE` ("emitted by the flow that enters them") and invoices
  without legal entity. `NoticeNotificationService.notify` requires a `legalEntityId`.
- Seeded edges: `EXTRACTED → IN_REVIEW | BLOCKED_WITHOUT_SUPPLIER` (automatic),
  `IN_REVIEW | BLOCKED_WITHOUT_SUPPLIER | DUPLICATE → EXTRACTED` (manual) and
  `BLOCKED_WITHOUT_SUPPLIER → EXTRACTED` (automatic).
- Masters: `business-partner.tin` (nullable), `purchasesFiscalPositionId`, generated `tenant` relation
  to `iam/tenant` in its field schema (already eager-loaded by its update/delete handlers);
  `legal-entity.name` (not null), `legalName` (nullable), `tin` (not null).
- `purchase-invoice-trace.event_type` and `legal-entity-contact.notification_types` are varchar
  columns: enum additions need no migration.
- Business partner create/update handlers emit `businessPartnerPortal.businessPartner.created|updated`
  (`@EmitEvent`, fire-and-forget, payload = formatted partner).

## Goals / Non-Goals

**Goals:**
- One identification pipeline, called explicitly from four places, with a clean seam for T-135.
- No new DI or ESM import cycle; no new cross-BC dependency.
- Every decision derived from current data (no evaluation marker, no trace read as control flow).

**Non-Goals:**
- Registering invoice fields/actions in the rules engine, equivalence rules (T-135).
- Copying the supplier address from the master (T-157, BILLING address).
- Partial or fuzzy matching of tax ids (`pg_trgm`) — see D11.
- Stripping printed labels (`NIF:`, `RNC`…) from the OCR value — see D11.

## Decisions

### D1 — Components and placement

```
BPP/shared/purchase-invoice-identification/          (new folder, sibling of purchase-invoice-extraction/)
  business-partner-portal-tin-keys.function.ts       normalize + keys + tinsMatch (pure)
  business-partner-portal-purchase-invoice-identification.types.ts
                                                     outcome type, origin enum
  …-purchase-invoice-master-data-copy.service.ts     the volcado: builds field changes + trace line
  …-purchase-invoice-identification-resolve.service.ts
  …-purchase-invoice-identification-verdict.service.ts
  …-purchase-invoice-identification.service.ts       pipeline: resolve → (seam) → verdict
  …-business-partner-released.listener.ts            master listener (@OnEvent created|updated)
  index.ts                                           exports ONLY the pure function and the types
BPP/purchase-invoice-header/shared/services/
  …-purchase-invoice-header-state-mover.service.ts   transaction body extracted from the handler
```

Same shape as `purchase-invoice-extraction/`, its documented sibling; not a new category (Architectural
Artifact Gate: no new artifact). Services are imported by leaf path for the reason documented in
`shared/purchase-invoice-extraction/index.ts` (HR-BARRELS-004: informational, recorded in the
proposal). Providers are added to `@api/business-partner-portal/business-partner-portal.module.ts`
inside its customizations region next to the extraction services (HR-MODULES-001, HR-CODEGEN-001).

### D2 — State mover breaks the cycle

The pipeline must move invoices, and the transition handler must call the pipeline after a manual entry
into `EXTRACTED`. If the pipeline used the handler, handler ↔ pipeline would be a DI cycle and an ESM
import cycle (decorator metadata reads the class binding at evaluation time → TDZ error or
`undefined`). The body of the handler (find, `db.transaction` with port `transition` +
`updateByIdService`, re-read, `StateEnteredService` after commit) moves to
`…StateMoverService.main({ invoiceId, toStateId, isAutomatic, account, handlerMeta })`, which returns
`{ invoice, state }`. Graph after the change (no cycle):

```
TransitionHandler ─► StateMover            CompletionService ─► StateMover, IdentificationService
TransitionHandler ─► IdentificationService UpdateByIdHandler ─► MasterDataCopy, StateMover, IdentificationService
IdentificationService ─► Resolve, Verdict  Listener ─► StateMover, IdentificationService
Resolve ─► MasterDataCopy                  Verdict ─► StateMover, NoticeNotificationService
```

The handler keeps `@EmitEvent('…transitioned')`, so API and handler callers still emit it; moves made
by the pipeline, the listener and the completion service go through the mover and emit nothing. No
listener exists (measured), so no behavior is lost. A `moveTo(invoiceId, stateCode)` helper on the
mover resolves the code through `AUTOMATION_STATE_MACHINE_READER` and fails naming the state when it is
not configured (same message shape as today's completion service). Alternatives rejected: `forwardRef`
/ `ModuleRef` lazy lookup (hides the cycle, still an ESM import cycle); listening to the
`transitioned` event (the owner asked for explicit calls).

### D3 — CIF keys (pure function)

`businessPartnerPortalTinKeys(tin) → string[]`: `null`/blank → `[]`; else
`v = tin.toUpperCase().replace(/[\s.-]/g, '')`; keys `[v]`, plus `v.slice(2)` when `/^[A-Z]{2}/`
matches and the rest is non-empty. `businessPartnerPortalTinsMatch(a, b)` = key intersection not
empty. Superseded for normalization and for the supplier search by D11 (widened normalization,
stored keys, indexed overlap). The supplier candidates are restricted to `type` contains `SUPPLIER`
(owner decision 2026-10-06; not applied to the PORTAL channel supplier nor to a manual assignment):
`contains` maps to Drizzle `arrayContains` (Postgres `@>`) in
`packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts:191`, on the same
`varchar(...).array()` column shape `NoticeNotificationService` already filters in production. Legal
entities (`get`, small configuration table) and the listener's blocked invoices are matched in
memory.

### D4 — Resolve: decision from current data

Input: the invoice (re-read inside the step), its source document (by `purchaseInvoiceHeaderId`), the
origin. Supplier (first match wins): (1) header `businessPartnerId` NULL and document
`businessPartnerId` set → assign channel supplier, `assignedBy: CHANNEL`, divergence =
`readTin present && master.tin present && !match(readTin, master.tin)`; (2) assigned and (`master.tin` NULL or
`match(header.supplierTin, master.tin)`) → `KEPT` (a master without tin contradicts nothing); (3) search by header `supplierTin`: one → `ASSIGNED_BY_TIN`; several →
`businessPartnerId = NULL`, `SEVERAL`; none/no CIF → `businessPartnerId = NULL`, `NOT_FOUND`.
Legal entity: (1) assigned and match → `KEPT`; (2) search by `legalEntityTin`: one →
`ASSIGNED_BY_TIN`; (3) several/none/no CIF → keep assigned, copy it when present,
`WITHOUT_LEGAL_ENTITY` with `readTin`. "Read" values are taken BEFORE the copy overwrites them.

All header writes (ids, copied fields, `fiscalPositionId`) and the copy trace lines go in one
`db.transaction` through `UpdatePurchaseInvoiceHeaderByIdService` (the SERVICE: no edit lock, no
`@ApplySchema`) and `CreatePurchaseInvoiceTraceService`. The copy is skipped when the computed values
equal the stored ones only in the `KEPT` case; any assignment (including re-assigning the same channel
legal entity in case 3) copies, so a fallback always ends with the master tin and the next evaluation
matches (owner decision 2026-10-06).

Outcome type (the seam):

```ts
interface …IdentificationOutcome {
  invoiceId: string; legalEntityId: string | null;
  supplier: { status: 'KEPT' | 'ASSIGNED_BY_CHANNEL' | 'ASSIGNED_BY_TIN' | 'SEVERAL' | 'NOT_FOUND';
              tinMismatch: { readTin: string; supplierTin: string | null } | null };
  legalEntity: { status: 'KEPT' | 'ASSIGNED_BY_TIN' | 'WITHOUT_LEGAL_ENTITY'; readTin: string | null };
}
```

T-135 inserts its evaluation between `resolve()` and `verdict(outcome)` in the pipeline service and
may set `tinMismatch` to null when an equivalence rule explains it. Nothing of T-135 is implemented.

### D5 — Volcado service

`…MasterDataCopyService` builds, for a target (`SUPPLIER` | `LEGAL_ENTITY`), the field changes and the
trace line `{ eventType, accountId, detail: { origin, businessPartnerId|legalEntityId, fields:
[{ name, previous, next }] } }`. Supplier: finds the partner by id with `relations: { tenant: true }`
(existing generated relation; no port, HR-BRIDGES-002) → `supplierLegalName = tenant.name`,
`supplierTin = tin` only when the master tin is not NULL (a NULL master tin never erases the invoice
CIF; same rule for `legalEntityTin`), `fiscalPositionId = purchasesFiscalPositionId` only when the
invoice's resulting value is null. Legal entity: `legalName ?? name`, `tin`. It returns values; callers persist them in
their own transaction. Freeze (AC7) is structural: nothing listens to master changes except the
release listener, which only touches `BLOCKED_WITHOUT_SUPPLIER` invoices.

### D6 — Verdict

Priority per spec: `NOT_FOUND` → move to `BLOCKED_WITHOUT_SUPPLIER`, then notify
`BLOCKED_WITHOUT_SUPPLIER` (StateEntered skips that state on purpose); `SEVERAL` or
`WITHOUT_LEGAL_ENTITY` → move to `IN_REVIEW` (StateEntered sends `INVOICE_IN_REVIEW`); else no move.
Trace lines (`CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`, `SUPPLIER_TIN_MISMATCH`) are written first, in one
transaction: they record what the evaluation saw and stay true even if the move then fails. Then the
move (mover, automatic, own transaction), then notices after commit: `SUPPLIER_TIN_MISMATCH` and the
blocked notice, only when the invoice has a legal entity. Notice delivery errors are already swallowed
by `NoticeNotificationService`.

### D7 — Entry points

- **Completion service**: replaces its handler calls with the mover; after the move to `EXTRACTED` and
  when neither doubtful nor failed → `identification.main(invoiceId, IDENTIFICATION)`.
  BR-BPP-PURCHASE-INVOICE-HEADER-002 cases are otherwise unchanged.
- **Transition handler**: calls the mover; after it, when `!options?.isAutomatic` and the target code is
  `EXTRACTED` → identification with `RE_IDENTIFICATION`, then returns the re-read invoice.
- **Update-by-id handler** (customizations regions): computes the diff as today
  (HR-PERSISTENCE-001), then for each changed non-null id asks the copy service and overrides the
  delta with its values; persists delta + trace lines in one `db.transaction` (handlerMeta with
  `transaction`). After commit, if the stored state code was `BLOCKED_WITHOUT_SUPPLIER` and a supplier
  was assigned → mover automatic to `EXTRACTED` → identification `RE_IDENTIFICATION`; returns the
  re-read invoice. Account for the trace: `handlerMeta.currentAccount`. Measured: the update-by-id
  resolver and controller do NOT forward it today, so both get `@CurrentAccount()` forwarded into
  `handlerMeta.currentAccount` in a customizations region, exactly as the transition resolver already
  does (`…transition-purchase-invoice-header.resolver.ts:31-36`).
- **Master listener**: `@OnEvent('businessPartnerPortal.businessPartner.created')` and `…updated`,
  async, default error suppression (the emitter does not await; errors are logged). Returns at once when
the partner has no tin or its `type` does not include `SUPPLIER`. Reads the blocked
  state id, loads invoices `where: { stateId: { eq } }`, filters by `tinsMatch(invoice.supplierTin,
  partner.tin)`, and per invoice: mover automatic to `EXTRACTED` → identification
  `RE_IDENTIFICATION`, each in its own try/catch with a log line.

### D8 — OCR supplier address

Port header gains `supplierAddress: { addressLine1, addressLine2, city, postalCode, province, country }
| null` (all `string | null`). Azure types gain `valueAddress` on the field; mapper:
`addressLine1 = streetAddress ?? join(houseNumber, road)`, `addressLine2 = unit`, `city`,
`postalCode`, `province = state`, `country = countryRegion` (as read). The extraction mapper writes the
six header fields, cut to the column lengths (255/255/128/64/128), and
`supplierCountryCode = /^[A-Za-z]{2}$/.test(country) ? country.toUpperCase() : null`. **Unmeasured**:
what Azure actually returns in `countryRegion` (alpha-2, alpha-3 or text) — the stored `ocr_data` is
not reachable from the planning session; the rule is deterministic and never invents a code, at the
cost of a NULL if Azure returns alpha-3. A follow-up may add a mapping once measured.

### D9 — YAML, regen and reconciliation

1. `purchase-invoice-trace.aurora.yaml`: add the four event types to `eventType.enumOptions` and
   describe their `detail` shapes in `eventType`/`detail` descriptions.
2. `legal-entity-contact.aurora.yaml`: add `SUPPLIER_TIN_MISMATCH` to `notificationTypes` and its
   description; add it to the constant in the validation function (the CLI does not carry array-enum
   options into the field schema).
3. `purchase-invoice-header.aurora.yaml`: descriptions of `supplierLegalName`, `supplierTin`,
   `legalEntityLegalName`, `legalEntityTin` (read by the OCR, overwritten from the master on
   assignment, frozen afterwards), of the address fields (read by the OCR, untouched by the copy) and of
   `businessPartnerId`/`legalEntityId`.
4. `pnpm cli:build`, then `catalyst generate back module --name=business-partner-portal/<m> --force` and
   `catalyst generate front module …` for the three modules; reconcile every `.origin` file one by one
   (`catalyst-cli`, relevance first), revert the BC-scope files (`seed.ts`, `navigation.ts`,
   `icons.providers.ts`) unless the change needs them; regen updates `@api/graphql.ts` and
   `frontend/src/app/aurora.types.ts`.
5. i18n `backend/src/i18n/{en,es}/businessPartnerPortal.json`: subject/body for
   `SUPPLIER_TIN_MISMATCH`. No migration for these (varchar columns; descriptions only on the header); the only migrations are
   those of D11.

### D10 — Tests (runner `pnpm --filter aurora-back test business-partner-portal`)

TDD, unit level, collaborators mocked as `{ main: vi.fn() }` objects or port literals, following the
completion and state-entered specs. Pure normalizer: table of forms incl. `B-70000013 = b70000013`
and the French VAT. Resolve/verdict/copy/listener/mover specs assert concrete persisted values and
call order (a `sequence` array), not mock return values. AC7 test: copy, then change the master mock,
run any non-identification path, assert the invoice update service was not called with new values.
Generated code is not unit-tested; the e2e capability tests are launched by the user (shared DB).

### D11 — Indexed supplier search by stored tax-id keys (owner decision, measured)

Measured by the owner on Postgres 17 with 1M partners: sequential `ILIKE` ~96 ms; `pg_trgm` with an
interleaved pattern 441 ms (useless); a normalized keys column with GIN and `&&` 0.05 ms. Chosen:

1. **Normalization widened**: uppercase, then remove every character outside `[A-Z0-9]`
   (`replace(/[^A-Z0-9]/g, '')`). ASCII on purpose: the same definition is written in SQL for the
   backfill as `regexp_replace(upper(tin), '[^A-Z0-9]', '', 'g')`, with no locale-dependent class
   (`[:alnum:]`, `\p{L}`) that could make the two sides disagree. Key rule unchanged.
2. **`business-partner.tinKeys`** (`blueprint/business-partner-portal/business-partner.aurora.yaml`):
   `type: array`, `arrayOptions.type: varchar`, `nullable: true`, `readOnly: true`, `index: index`,
   `indexUsing: GIN`, `indexName: bpp_business_partner_tin_keys`. Precedents: `entityTypes` in
   `blueprint/tools/custom-field-group.aurora.yaml` (varchar array, `indexUsing: GIN`, emitted as
   `index(...).using('GIN', …)`), and `readOnly: true` as on `invoiceNumber`/`stateId` (removed from
   every generated input and rejected by `@ApplySchema`; the create and update SERVICES still write it).
   Regen back + front of `business-partner` with `--force`, per-file `.origin` reconciliation (its
   create/update/delete handlers carry IAM provisioning customizations that must survive).
3. **Computation** in the create and update-by-id handlers of `business-partner`, inside their
   customizations regions: `tinKeys = keys(tin)` or NULL when empty, added to what the service
   persists. The update handler recomputes from the resulting `tin` (payload value when present, stored
   value otherwise). The bulk update handler, if not excluded in the YAML, gets the same computation;
   verify during apply.
4. **Migrations**: drizzle-kit migration for the column + GIN index (`pnpm --filter aurora-back
   db:generate`, see `catalyst-schema-migrations`); Drizzle custom
   migration (`--custom`, folder `20261006162708_backfill-business-partner-tin-keys`, right after the
   column) computing the keys in SQL (full value; plus the value without its first two characters when
   they match `^[A-Z]{2}` and the rest is non-empty; untouched, so NULL, when empty). It is applied by
   migrate-on-boot, unlike a `tools` migration, which the boot loader registers inactive. Parity with
   `businessPartnerPortalTinKeys` was measured once against the database with `db:query` on 7 cases.
5. **Resolve query**: `where: { and: [{ tinKeys: { overlap: keys(headerTin) } }, { type: { contains:
   ['SUPPLIER'] } }] }` through the `get` service; no `tin` filter and no in-memory scan, since
   key overlap is exactly the match rule. `overlap` maps to Drizzle `arrayOverlaps` (`&&`) in
   `drizzle.criteria.ts:192`, which the GIN index serves. An empty key list (no header CIF) skips the
   query and reports `NOT_FOUND`.
6. **Listener**: unchanged in shape; matches the small set of `BLOCKED_WITHOUT_SUPPLIER` invoices in
   memory against the partner's keys (computed from its `tin` with the same function).

Out of scope, recorded: `pg_trgm` (measured useless for this pattern; partial matching is a risk for
an unattended step; a human-facing master search index is a separate future decision). Stripping
printed labels such as `NIF:` or `RNC` from the OCR value: unmeasured (no processed OCR document in
the database), and a wrong label list could delete letters of a real CIF.

## Risks / Trade-offs

- [`tinKeys` drifts from `tin` if a future write path bypasses the master handlers] → the handlers are
  the only write path today (manual admin, SAP sync T-157 goes through them); a direct SQL write must
  recompute the keys with the same expression as the backfill.
- [Backfill SQL and the TypeScript function diverge] → the ASCII-only definition is expressible
  identically in both; parity was measured once against the database with `db:query` on 7 cases
  (prefix, no prefix, symbols, two letters only, empty after normalization, NULL).
- [Automatic release from update-by-id skips the transition role check] → owner decision; covered by
  `/security-review`.
- [Moves through the mover no longer emit `…transitioned`] → no listener today; documented in the
  mover's docblock.
- [Two concurrent evaluations of one invoice] → last write wins, as for any state change of the
  machine (its documented semantics); not addressed.
- [`countryRegion` unmeasured] → see D8.

## Migration Plan

Two migrations (D11): the drizzle-kit migration that adds `business_partner_portal_business_partner.tin_keys`
(`varchar[]`, nullable) and its GIN index, then the Drizzle custom migration that backfills it. Both run
at boot (migrate-on-boot), schema first. Deploy is the normal backend + frontend build. Rollback: the
backfill has no down; reverting the commit and the drizzle migrations drops column and index. The added trace enum values left in rows stay readable as plain strings.
