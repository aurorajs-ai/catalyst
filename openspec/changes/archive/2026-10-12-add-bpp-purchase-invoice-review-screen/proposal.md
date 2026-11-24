## Why

The human review of PRD IAG7 (F10, Backlog T-154) corrects a badly read purchase invoice — header,
lines, taxes and supplier — with the original document in view. Today the generated detail of
`purchase-invoice-header` has no editable line grid, no tax selector, no live totals and no viewer,
and the three child modules (positions, position taxes, tax breakdown) can be written one row at a
time through generic endpoints that bypass the edit lock and the rules re-evaluation.

## What Changes

- New review screen on `purchase-invoice-header/edit/:id`: always opens read-only, with the
  supplier document (PDF in the shared viewer, JPG/PNG as an image, signed URL renewed) next to
  the tabular invoice; a **Modificar** button switches the WHOLE invoice (header, lines, taxes,
  custom fields) to edit; save or cancel return to read-only. Unavailable once the invoice is in
  a locked category (sent to SAP, archived).
- Header edit: legal entity (selector, so an invoice without one can be assigned; owner extension of AC8, 2026-10-11), supplier (selector filtered to the suppliers assigned to the invoice's legal
  entity, current value always shown), supplier invoice number, invoice/registration/due dates,
  payment method (OUTGOING only), fiscal position (the PRD's "tipo de operación") and notes. The
  supplier and legal-entity fiscal data are shown from the copy stored on the invoice, never edited
  directly.
- Lines grid: add, delete, reorder; edit description, amount (`positionTotal`) and taxes
  (multi-select from the purchase tax catalog); quantity, unit price and product code stay
  read-only. Each line has an expandable custom-field panel inside the same form.
- Tax breakdown per tax with a **Cuotas automáticas / Cuotas manuales** switch persisted on the
  header (new `hasManualTaxAmounts`); subtotal derived from the lines; the total derived (subtotal plus breakdown) and stored, the
  total read by the OCR kept only in the extraction snapshot; a non-blocking warning when they do not add up.
- New query `businessPartnerPortalPreviewPurchaseInvoiceHeader` (+ REST twin): one backend
  derivation (line-tax amounts, breakdown bases/amounts, subtotal, warnings, TIN verdict) that the
  screen calls with a ~300 ms debounce; the frontend computes no amount.
- New mutation `businessPartnerPortalSavePurchaseInvoiceHeader` (+ REST twin): persists header,
  lines, line taxes, breakdown and custom-field values in ONE transaction with the same edit lock,
  OUTGOING payment-method check and master-data copy as the update-by-id, then re-evaluates the
  invoice in the rules engine only (BLOCKED_WITHOUT_SUPPLIER keeps its full re-identification).
- New `extractedData` jsonb on the header: structured snapshot of what the pipeline extracted
  (`{ header, positions[], taxBreakdowns[] }`), written only by the pipeline, read by the TIN
  verdict. The extraction also sets `hasManualTaxAmounts = true`.
- **BREAKING**: the generated `create`, `updateById` and `deleteById` GraphQL mutations and REST
  endpoints of `purchase-invoice-position`, `purchase-invoice-position-tax` and
  `purchase-invoice-tax-breakdown` are removed (declared in their YAML); their application services
  stay for the pipeline and the save.
- **BREAKING**: the `purchase-invoice-header/new` route and the list's "New" button are retired
  (`create` excluded from the `ui` layer); the header create API is unchanged.

## Capabilities

### New Capabilities

- `business-partner-portal-purchase-invoice-review`: review screen of a purchase invoice (read-only
  ↔ edit, document viewer, header/lines/taxes/custom fields), the preview derivation with its
  warnings and TIN verdict, the transactional save with lock and rules re-evaluation, the
  `extractedData` snapshot, and the removal of the child write endpoints.

### Modified Capabilities

- `business-partner-portal-purchase-invoice-identification`: the manual assignment and its copy
  of the master's fiscal data also run from the new save operation, and the save also copies when
  the reviewer explicitly selects a supplier in the selector, even the same one (`isSupplierSelected`),
  and likewise the legal entity (`isLegalEntitySelected`, `LEGAL_ENTITY_DATA_COPIED`).

## Business rules affected

- **BR-BPP-PURCHASE-INVOICE-HEADER-003** — `mantiene` (the TIN verdict of the preview compares with
  the same two-key function).
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — `mantiene`, with a NEW case added to its table (owner
  decision, not a derogation: a master change still never reaches the invoice on its own): en la
  revisión, si el revisor selecciona un proveedor en el selector —aunque sea el mismo—, el guardado
  repite la copia del maestro con su traza `SUPPLIER_DATA_COPIED` de origen `MANUAL_ASSIGNMENT`; lo
  mismo con la sociedad (copia de `legalEntityLegalName` y `legalEntityTin`, traza
  `LEGAL_ENTITY_DATA_COPIED`); si no toca el selector, no hay copia.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — `mantiene` (a save that assigns a supplier to a
  `BLOCKED_WITHOUT_SUPPLIER` invoice releases it as the update-by-id does).
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — `mantiene` (its traces stay as history; the live verdict
  does not delete them).
- **BR-BPP-PURCHASE-INVOICE-HEADER-010** — `mantiene` (the save does NOT re-run the tax validation:
  owner decision D5).
- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — `mantiene` (rule 2 of the same pure function produces the
  live warning of a manual breakdown amount).
- **BR-BPP-PURCHASE-INVOICE-HEADER-012** — `mantiene` (rule 3 produces the live total warning; the
  derivation keeps a pass-through line out of the subtotal and adds it to the total, as this rule and
  PRD F6 say: base + IVA − retenciones + suplidos = total).
- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — `mantiene` (the extraction pipeline order is unchanged).
- **BR-BPP-PURCHASE-INVOICE-HEADER-016** — `mantiene` (the save is a manual save: it runs only the
  rules evaluation after commit; a locked invoice is rejected before any write, case 9).
- **BR-BPP-SUPPLIER-DOCUMENT-003** — `mantiene` (the screen reads the 1:1 linked document).
- **BR-BPP-SUPPLIER-DOCUMENT-004** — `mantiene` (the screen obtains and renews the signed URL by
  re-reading the document; never persists it).
- **BR-BPP-SUPPLIER-DOCUMENT-005** — `mantiene` (`ocrData` stays the write-once raw extraction;
  `extractedData` is a different, structured column).
- **BR-BPP-SUPPLIER-DOCUMENT-013** — `mantiene` (the extraction copies the same values; it also
  writes the snapshot, covered by the new header rule below).

### Nuevas

- en `business-partner-portal/purchase-invoice-header` — `extractedData` es la instantánea
  estructurada de lo que extrajo el pipeline (cabecera, líneas con sus impuestos y desglose, con
  nombres de campo de Aurora); solo la escribe el pipeline (la extracción y cualquier paso
  intermedio futuro, junto con el campo que corrige), nunca la revisión humana, y no duplica
  `supplier-document.ocrData`.
- en `business-partner-portal/purchase-invoice-header` — la revisión deriva los importes de la
  factura en el servidor: cuota de cada impuesto de línea = importe de la línea × porcentaje; base
  de cada fila del desglose = suma de las líneas que llevan ese impuesto; cuota automática =
  base × porcentaje o manual (editable, con aviso fuera de `rowAmountTolerance`); subtotal = suma de
  las líneas salvo las que llevan un impuesto de categoría `PASS_THROUGH` (suplido), cuya fila del
  desglose tiene cuota = base y suma al total; el total se deriva (subtotal + cuotas del desglose, las retenciones restan, los suplidos suman) y se guarda
  en `totalAmount`; el total leído solo vive en `extractedData.header.totalAmount` y su descuadre con el
  total derivado fuera de `totalAmountTolerance` es un aviso que no impide guardar (sin snapshot no hay aviso); las filas del desglose que leyó el documento y que ninguna fila derivada explica
  (mismo impuesto del catálogo, mismo porcentaje, o, sin porcentaje, una cuota igual dentro de
  `rowAmountTolerance`) se devuelven aparte como «cuota leída sin asignar»: son orientación para el
  revisor, no suman en ningún total y llevan un aviso que no impide guardar.

## Harness rules applicable

- **HR-CODEGEN-001** — COMPLY: YAML changes are propagated by `catalyst generate --force`; the
  generated header detail and form components are edited in place and reconciled through `.origin`.
- **HR-MODULES-001** — COMPLY: no shadow module; the screen lives in the generated
  `purchase-invoice-header` module and the new operations are `additionalApis` registered through
  the generated `business-partner-portal.module.ts`.
- **HR-FLOWS-001** — COMPLY: preview and save are `additionalApis` of the aggregate (one handler
  per operation shared by resolver and controller), not a hand-written flow.
- **HR-PERSISTENCE-001** — COMPLY: the header delta of the save keeps `Obj.diffAtomic` (shared with
  update-by-id); child rows are written through their by-id services with full values.
- **HR-ACL-001** — COMPLY: types come from `@api/graphql.js` and the purchase-tax port DTO; no
  `as unknown as`.
- **HR-BARRELS-002** — COMPLY: the purchase-tax reader is consumed through its port barrel.
- **HR-BARRELS-004** — COMPLY (informational): new code imports through barrels except the leaf
  imports already documented to break the require cycle of the identification services.

## Impact

- YAML: `blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml` (two fields, two
  `additionalApis`, `create` excluded from `ui`), `purchase-invoice-position`,
  `purchase-invoice-position-tax`, `purchase-invoice-tax-breakdown` (write endpoints excluded).
- Backend: regenerated BPP modules, one Drizzle migration, extraction mapper, a pure derivation
  function, preview and save handlers, a service extracted from the update-by-id handler and shared
  with the save, e2e suite in `backend/test/acceptance/business-partner-portal/`.
- Frontend: regenerated BPP modules (child modules lose their mutations), rewritten header detail
  and form, presentational components in `purchase-invoice-header/ui/`, fetchers, routes, i18n
  (es/en).
- API: two new operations; nine generated child mutations and their REST endpoints removed; no
  consumer outside generated code (measured).
- Docs: YAML descriptions, `blueprint/business-partner-portal/CONTEXT.md`, two new business rules
  (promoted after archive).
- `packages/cli` is NOT touched: the declarative removal uses the qualified `excludedOperations`
  form plus `excludedFiles`, the precedent of `blueprint/automation/rules-engine-rule.aurora.yaml`.
- Known limitation (follow-up tracked as Backlog T-258, outside this change): the CLI's
  `OPERATIONS_PATTERN_PATHS` has no `updateById`/`deleteById` entries and its `create` entry misses
  the DTO, which is why `excludedFiles` is needed.
