# Decimal modules touched by `make-decimal-type-symmetric`

Every declared `decimal` precision in the repository is at most 15 significant digits (the CLI's
decimal precision gate (inside `validatePropertyTypes`) in `packages/cli/src/generator/domain/schema-loader.ts` now enforces
this at `catalyst generate` time). The read conversion itself (`DecimalTypeHandler.format` in
`packages/core-back/src/modules/type-handlers/handlers/decimal.type-handler.ts`) applies to every
module below with no regeneration needed — it is a `core-back` fix, not a per-module one.

## Regenerated (`common` bounded context, 4 modules)

| Module | Fields | Precision before | Precision after |
| --- | --- | --- | --- |
| `common/country` | `latitude` / `longitude` | `[16,14]` / `[17,14]` | `[9,7]` / `[10,7]` |
| `common/administrative-area-level-1` | `latitude` / `longitude` | `[16,14]` / `[17,14]` | `[9,7]` / `[10,7]` |
| `common/administrative-area-level-2` | `latitude` / `longitude` | `[16,14]` / `[17,14]` | `[9,7]` / `[10,7]` |
| `common/administrative-area-level-3` | `latitude` / `longitude` | `[16,14]` / `[17,14]` | `[9,7]` / `[10,7]` |

Backend and frontend regenerated with `--force`; one migration (`20260929055941_narrow-coordinate-precision`)
narrows the 8 live columns.

## Checked, not regenerated (7 modules — gain the read fix through `core-back` only)

| Module | Max declared precision | Read handler carries `@Format`/`@ApplySchema` |
| --- | --- | --- |
| `business-partner-portal/supplier-document` | `[12,2]` (`supplierInvoiceAmount`), `[5,2]` (`ocrConfidenceScore`) | Yes — `business-partner-portal-get-supplier-documents.handler.ts:15` (`@Format(BusinessPartnerPortalSupplierDocumentFieldSchema)`) |
| `business-partner-portal/purchase-invoice-header` | `[12,2]` (`subtotal`, `taxAmount`, `discountAmount`, `totalAmount`, `paidAmount`) | Yes — `business-partner-portal-get-purchase-invoice-headers.handler.ts:15` |
| `business-partner-portal/purchase-invoice-position` | `[12,2]` (most amount fields), `[10,4]` (`quantity`), `[5,2]` (`discountPercent`, `taxPercent`) | Yes — `business-partner-portal-get-purchase-invoice-positions.handler.ts:17` |
| `business-partner-portal/sales-invoice-header` | `[12,2]` (`subtotal`, `taxAmount`, `discountAmount`, `totalAmount`, `paidAmount`) | Yes — `business-partner-portal-get-sales-invoice-headers.handler.ts:15` |
| `business-partner-portal/sales-invoice-position` | `[12,2]` (most amount fields), `[10,4]` (`quantity`), `[5,2]` (`discountPercent`, `taxPercent`) | Yes — `business-partner-portal-get-sales-invoice-positions.handler.ts:15` |
| `fixture/custom-field-parent` | none declared — `valueNumber` (`type: 'decimal'`, no `decimals`) is emitted by the `hasCustomFields` generator, not by the module's own YAML; unconstrained precision is outside the CLI gate by design (D3) and is bounded on write instead (`Number(x).toFixed(scale)`) | Yes — `fixture-get-custom-field-parents.handler.ts:23` (`@Format(FixtureCustomFieldParentFieldSchema)`) |
| `fixture/custom-field-child` | none declared — same `valueNumber` shape as the parent | Yes — `fixture-get-custom-field-children.handler.ts:23` (`@Format(FixtureCustomFieldChildFieldSchema)`) |

All 7 modules' precisions were verified in both the YAML (`blueprint/business-partner-portal/*.aurora.yaml`,
`blueprint/fixture/*.aurora.yaml`) and the generated `*.field-schema.ts` — no `decimals` entry above `[12,2]`
appears anywhere.

**Gap found, out of scope for this change (no incident, YAGNI):** `business-partner-portal/supplier-document`
has 4 tenant-scoped `additionalApis` scaffold handlers with no `@Format`/`@ApplySchema` —
`paginate/business-partner-portal-paginate-supplier-document-tenant.handler.ts`,
`find-by-id/business-partner-portal-find-by-id-supplier-document-tenant.handler.ts`,
`create/business-partner-portal-create-supplier-document-tenant.handler.ts`,
`delete-by-id/business-partner-portal-delete-by-id-supplier-document-tenant.handler.ts`. All four are
still `// TODO: implement business logic` stubs (always return `[]`/`true`) — legacy scaffold pending
migration, not a decimal-symmetry regression, and no decimal value flows through them today. `fixture`'s
`count`/`max`/`min`/`sum` handlers also lack the decorators, expectedly: they return aggregate scalars, not
entities, so there is no `FieldSchema` record to format.

## Re-declared, not generated (1 module)

| Module | Fields | Precision |
| --- | --- | --- |
| `business-partner-portal/partner-address` | `latitude` / `longitude` | `[9,7]` / `[10,7]` (re-declared in YAML alongside the 4 `common` modules; no `backend/src/@app/business-partner-portal/partner-address` directory exists yet, so nothing to regenerate) |
