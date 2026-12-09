## Why

No purchase invoice reaches SAP safely, and a stuck invoice has no way out. The business rules table
(APPROVE, HOLD, MOVE_TO_STATE) runs before the identification verdict, the duplicate check and the
tax validation, so an APPROVE or HOLD rule skips all three
(`backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:159-187`).
The states mix where the invoice is with why it is there: `IN_REVIEW` receives at least eight
different reasons and the invoice stores none of them. The resume of step 2 reads the invoice trace
to decide the flow (`readRecordedRequest`, same file l.197). Identification takes a read value that
may be wrong as true: it assigns the channel supplier even when the CIF read does not match, and it
overwrites the read CIFs with the master ones
(`…identification-resolve.service.ts:144-163, 253-266`). Saving an invoice evaluates both rules
tables and can move, delete or forward it (`…purchase-invoice-header-edition.service.ts:245-259`).

The owner decided the model on 2026-10-23 (Backlog task T-314): the state says where the invoice
is; a new list of issues says why. Only one step, `PROCESSING`, moves the invoice on the result of
the checks, and the business table runs last, only for an invoice with no issue.

## What Changes

- **BREAKING** The invoice state machine has 10 states (`RECEIVED`, `EXTENDING`, `EXTRACTED`,
  `PROCESSING`, `IN_REVIEW`, `BLOCKED`, `APPROVED`, `SENT`, `ARCHIVED`, `ERROR`) and its initial
  configuration declares their transitions. The 13 previous states are retired.
- New `issues` column on `purchase-invoice-header`: an array of 15 enum codes, each one owned by one
  state (`IN_REVIEW`, `BLOCKED`, `SENT` or `ERROR`). Each check sets and clears its own issue. An
  issue is always a reason, never a phase.
- Identification never assigns the channel supplier when the CIF read does not match it, and never
  overwrites a read supplier or customer CIF that differs from the master. Run twice on the same data,
  it gives the same result and writes nothing.
- Extraction completion runs in `RECEIVED`: a doubtful document or a failed save or listener goes to
  `IN_REVIEW`; otherwise it identifies only to pick the step 2 profile and moves to `EXTENDING` or
  `EXTRACTED`.
- Step 2 runs in `EXTENDING` and ends in `EXTRACTED`, storing on the invoice (new column
  `stepTwoDiscrepancies`) the fields whose read differs from the OCR. The business table's
  `DISCREPANCY_*` fields read that column, and the client decides with rules. **BREAKING** `readRecordedRequest`, `resume`, `EXTENSION_IN_PROGRESS`, `EXTENSION_FAILED` are
  removed; a failed step 2 (`EXTENDING_FAILED`) can be repeated with the manual transition
  `IN_REVIEW` → `EXTENDING`, allowed only while the invoice holds that issue.
- Entering `EXTRACTED` enqueues a processing job. The job claims the invoice with
  `SELECT … FOR UPDATE` and runs every check (identification, required fields, verdict, duplicates,
  taxes). Any issue sends the invoice to `IN_REVIEW` without the business table. With no issue, the
  business table runs.
- The business table offers a new portal action `REVIEW`. **BREAKING** It no longer offers
  `MOVE_TO_STATE` (the registration stops declaring the state machine) nor the condition field
  `STATE`. A migration purges both from the catalog. `APPROVE` moves only from `PROCESSING`.
- An hourly cron with a PostgreSQL advisory lock moves invoices stuck in `RECEIVED`, `EXTENDING` or
  `PROCESSING` to `ERROR` with `TIMEOUT`, and re-enqueues the ones waiting in `EXTRACTED`. Key-value
  `businessPartnerPortal.processing.timeoutMinutes` (60 by default).
- `APPROVED` enqueues the send; a failure ends in `ERROR` with `SEND_ERP_ERROR`. A failed archive
  keeps the invoice in `SENT` with `ARCHIVE_FAILED`.
- **BREAKING** Saving an invoice only saves its data: no state change, no rules evaluation, no
  reprocess. Only `IN_REVIEW` and `ERROR` invoices are editable (409 otherwise).
- The detail screen shows the issues and offers, besides Save: Reprocess (`IN_REVIEW`, `ERROR`), one
  new backend operation with its own permission that picks the transition from the issues
  (`EXTENDING_FAILED` → `EXTENDING`, otherwise → `EXTRACTED`); Accept duplicate (`DUPLICATED`, the
  existing force-duplicate); Release hold (`BLOCKED`). The backend checks the roles. The generic
  transition no longer refuses an invoice holding `DUPLICATED`.

## Capabilities

### New Capabilities

- `business-partner-portal-purchase-invoice-lifecycle`: the 10-state machine, the `issues` column and
  its ownership rules, the processing job with its atomic claim, the order of the checks, the hold,
  the notices on entering a state, the timeout sweep and the reprocess transition.

### Modified Capabilities

- `business-partner-portal-purchase-invoice-identification`: resolve no longer assigns a mismatching
  channel supplier nor overwrites a mismatching CIF; the verdict sets issues instead of moving; the
  entry points become `RECEIVED` and `PROCESSING`; the business table loses `MOVE_TO_STATE` and
  `STATE`, gains `REVIEW`, and runs only in `PROCESSING`; required fields and duplicates set issues;
  the master release re-identifies and re-decides step 2 for the `WITHOUT_SUPPLIER` and
  `SUPPLIER_TIN_MISMATCH` invoices; a PORTAL mismatch searches the CIF read among the suppliers.
- `business-partner-portal-purchase-invoice-extraction-step-two`: decided in `RECEIVED`, runs in
  `EXTENDING`, ends in `EXTRACTED` storing its discrepant fields on the invoice, fails to `IN_REVIEW` with `EXTENDING_FAILED`; the
  manual repeat `IN_REVIEW` → `EXTENDING` only with `EXTENDING_FAILED`; no pause, resume or trace read.
- `business-partner-portal-purchase-invoice-review`: save only saves; the edit lock covers every
  state except `IN_REVIEW` and `ERROR`; the detail shows the issues; reprocess from `IN_REVIEW` and
  `ERROR` with `EXTRACTED` found by code.
- `business-partner-portal-purchase-invoice-sending`: send from `APPROVED`, confirmed send to `SENT`,
  failures to `ERROR` with `SEND_ERP_ERROR`, retry through a reprocess, archive failure as
  `ARCHIVE_FAILED` in `SENT`.

## Business rules affected

Catalog: `blueprint/business-partner-portal/business-rules/purchase-invoice-header.md` and
`supplier-document.md`. Every derogation below was chosen by the owner on 2026-10-23 (T-314): the
new model replaces the old behavior; no exception coexists with it.

- BR-BPP-PURCHASE-INVOICE-HEADER-001 — mantiene (internal number, untouched).
- BR-BPP-PURCHASE-INVOICE-HEADER-003 — mantiene (CIF keys, used as they are).
- BR-BPP-PURCHASE-INVOICE-HEADER-004 — deroga (cases 1 and 10: channel supplier assigned whatever the
  CIF read; channel legal entity copied over the read customer CIF).
- BR-BPP-PURCHASE-INVOICE-HEADER-006 — deroga (the release it cites only touches
  `BLOCKED_WITHOUT_SUPPLIER`; resolve copies only on a match).
- BR-BPP-PURCHASE-INVOICE-HEADER-007 — deroga (four entry points into `EXTRACTED`, release from
  `BLOCKED_WITHOUT_SUPPLIER`).
- BR-BPP-PURCHASE-INVOICE-HEADER-008 — deroga (the mismatch no longer keeps the channel supplier; it is
  the `SUPPLIER_TIN_MISMATCH` issue).
- BR-BPP-PURCHASE-INVOICE-HEADER-009 — deroga (`DUPLICATE` state becomes the `DUPLICATED` issue in
  `IN_REVIEW`; force-duplicate leaves `IN_REVIEW`).
- BR-BPP-PURCHASE-INVOICE-HEADER-011 — mantiene (tax amount arithmetic; its reason now lands in
  `TAX_ERROR`).
- BR-BPP-PURCHASE-INVOICE-HEADER-014 — deroga (the verdict moves the invoice while in `EXTRACTED`).
- BR-BPP-PURCHASE-INVOICE-HEADER-015 — deroga (completion passes through `EXTRACTED` and identifies).
- BR-BPP-PURCHASE-INVOICE-HEADER-017, -018, -020, -021, -022, -023, -030 — mantiene.
- BR-BPP-PURCHASE-INVOICE-HEADER-019 — deroga (runs only in `EXTRACTED` and moves to `IN_REVIEW`).
- BR-BPP-PURCHASE-INVOICE-HEADER-026 — deroga (decided in an `IDENTIFICATION` pass; reprocess from
  `EXTENSION_FAILED`).
- BR-BPP-PURCHASE-INVOICE-HEADER-027 — deroga (commits with the move to `EXTRACTED` of the resume;
  rejection goes to `IN_REVIEW` without an issue).
- BR-BPP-PURCHASE-INVOICE-HEADER-028 — deroga (`EXTENSION_FAILED` and its two exits, failed resume).
- BR-BPP-PURCHASE-INVOICE-HEADER-029 — deroga (the check moves `EXTRACTED` to `IN_REVIEW` and stops).
- BR-BPP-PURCHASE-INVOICE-HEADER-031 — deroga (pause in `EXTENSION_IN_PROGRESS` and resume from the
  trace).
- BR-BPP-PURCHASE-INVOICE-HEADER-033 — deroga (discrepancy handed in memory to one business
  evaluation).
- BR-BPP-PURCHASE-INVOICE-HEADER-034 — deroga (order with the business table before the verdict;
  `MOVE_TO_STATE` and `STATE`; every save evaluates both tables).
- BR-BPP-PURCHASE-INVOICE-HEADER-035 — deroga (manual retry from `SEND_ERROR`).
- BR-BPP-PURCHASE-INVOICE-HEADER-036 — deroga (move to `SENT_TO_SAP`).
- BR-BPP-PURCHASE-INVOICE-HEADER-037 — deroga (`SEND_ERROR` and retry to `READY_TO_SEND`).
- BR-BPP-SUPPLIER-DOCUMENT-018 — mantiene (a `DOUBTFUL` invoice still ends in `IN_REVIEW`; its
  pointer to -015 moves to the rule that replaces it).

### Nuevas

- en `business-partner-portal/purchase-invoice-header` — Sustituye a -004: el resolver no asigna el proveedor del canal si el CIF leído no coincide y nunca sobrescribe un CIF leído de proveedor o de cliente que discrepa del maestro; repetido sobre los mismos datos da el mismo resultado y no escribe nada
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -006: al asignar proveedor o sociedad se vuelcan los datos fiscales del maestro y un cambio posterior del maestro no toca la factura
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -007: la identificación corre en `RECEIVED` (solo para el perfil del paso 2) y en cada `PROCESSING`; el alta de un proveedor libera las facturas en `IN_REVIEW` con `WITHOUT_SUPPLIER` o `SUPPLIER_TIN_MISMATCH`: identifica, decide otra vez el paso 2 y pasa a `EXTENDING` o `EXTRACTED`
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -008: un CIF leído distinto del proveedor del canal PORTAL no asigna ese proveedor y busca el CIF leído entre los proveedores: uno solo lo asigna, ninguno pone `SUPPLIER_TIN_MISMATCH` y avisa, varios ponen también `SEVERAL_SUPPLIERS`
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -009: el control de duplicados pone o quita `DUPLICATED`; con ese issue la persona elige entre reprocesar (el control se repite con los datos actuales) o aceptar la duplicada (`isDuplicateForced`, vuelve a `EXTRACTED`); la transición genérica ya no la rechaza
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -014: el veredicto pone o quita los issues de la identificación y nunca mueve la factura
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -015: el final de la extracción, en `RECEIVED`, pasa a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` o `EXTRACTION_FAILED`, o a `EXTENDING` o `EXTRACTED`
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -019: la validación fiscal corre en `PROCESSING` y pone o quita `TAX_ERROR`
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -026, -027, -028 y -031: el paso 2 se decide en `RECEIVED`, corre en `EXTENDING`, termina en `EXTRACTED` guardando en la factura la lista de campos discrepantes y, si falla, pasa a `IN_REVIEW` con `EXTENDING_FAILED`, desde donde la transición manual `IN_REVIEW` -> `EXTENDING`, permitida solo con ese issue, repite el paso 2; ningún paso lee la traza
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -029: la comprobación de campos obligatorios corre en `PROCESSING` y pone o quita `REQUIRED_FIELDS_MISSING`
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -033: los campos `DISCREPANCY_*` de la tabla de negocio leen la lista de campos discrepantes guardada en la factura; sin regla la discrepancia se ignora, y la transición manual a `EXTRACTED` vacía la lista
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -034: la tabla de negocio solo se evalúa en `PROCESSING` sin issues, ofrece `REVIEW`, `HOLD`, `APPROVE`, `DELETE` y `FORWARD_PDF`, y no ofrece `MOVE_TO_STATE` ni `STATE`
- en `business-partner-portal/purchase-invoice-header` — Sustituye a -035, -036 y -037: `APPROVED` encola el envío; el envío confirmado pasa a `SENT`; un fallo pasa a `ERROR` con `SEND_ERP_ERROR`; Reprocesar saca la factura de `ERROR`, quita `TIMEOUT` y `SEND_ERP_ERROR`, decide otra vez el paso 2 y la pasa a `EXTENDING` o `EXTRACTED`
- en `business-partner-portal/purchase-invoice-header` — La factura separa estado e issues: 10 estados, 15 issues, cada issue pertenece a un estado y es siempre un motivo, nunca una fase
- en `business-partner-portal/purchase-invoice-header` — Cada control es dueño de sus issues; `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED` y `EXTENDING_FAILED` solo los quita una persona: con Reprocesar o con la transición manual a `EXTRACTED`, que también vacían la lista de campos discrepantes, o, solo con `EXTENDING_FAILED`, con la repetición del paso 2
- en `business-partner-portal/purchase-invoice-header` — Entrar en `EXTRACTED` encola el proceso; la toma de `PROCESSING` es atómica con `SELECT … FOR UPDATE`
- en `business-partner-portal/purchase-invoice-header` — `HOLD` pone `HELD` y pasa a `BLOCKED`; la liberación quita `HELD` y pasa a `APPROVED`; `APPROVE` solo mueve desde `PROCESSING`
- en `business-partner-portal/purchase-invoice-header` — Un cron horario con advisory lock pasa a `ERROR` con `TIMEOUT` las facturas atascadas en `RECEIVED`, `EXTENDING` o `PROCESSING` y vuelve a encolar las de `EXTRACTED`
- en `business-partner-portal/purchase-invoice-header` — Reprocesar es una sola operación con permiso propio que, con la cuenta y el rol del usuario, repite el paso 2 si la factura tiene `EXTENDING_FAILED` y, en otro caso, identifica, decide otra vez el paso 2 y pasa a `EXTENDING` o `EXTRACTED` (desde `IN_REVIEW` o `ERROR`)
- en `business-partner-portal/purchase-invoice-header` — Guardar solo guarda; solo se editan facturas en `IN_REVIEW` o `ERROR`
- en `business-partner-portal/purchase-invoice-header` — Una subida al FTP fallida deja la factura en `SENT` con `ARCHIVE_FAILED`, que se quita cuando un reintento termina bien

## Harness rules applicable

- HR-CODEGEN-001 — COMPLY: the regenerated `purchase-invoice-header` files are edited in place and
  their `.origin` files reconciled hunk by hunk; no parallel file.
- HR-MODULES-001 — COMPLY: the processing worker, its producer and the timeout scheduler are
  registered in the generated `business-partner-portal.module.ts`; no new module.
- HR-FLOWS-001 — COMPLY: no new hand-written protocol flow; the processing job is a shared service
  of the BC, like the step 2 and send jobs.
- HR-PERSISTENCE-001 — COMPLY: the `issues` array and the `stepTwoDiscrepancies` list are written
  as whole values through the update service; any delta uses `Obj.diffAtomic`.
- HR-ACL-001 — COMPLY: the issue codes are a typed constant; no `as unknown as` cast.
- HR-BARRELS-002 — COMPLY: the portal keeps consuming the automation ports through the
  `@bridges/automation/*` module barrels; no adapter import.
- HR-BARRELS-005 — COMPLY: new imports go through barrels. The existing leaf imports that break DI
  cycles (documented in `shared/purchase-invoice-extraction/index.ts`) are kept as they are
  (informational rule).

## Impact

- Backend: `backend/src/@app/business-partner-portal/` (state machine and rules-engine
  registrations, identification, verdict, duplicates, tax validation, required fields, extraction
  completion, step 2, a new processing job and timeout scheduler, send and archive workers, edition
  service, transition, force-duplicate and release-hold handlers, a new reprocess operation, business-partner released
  listener, state-entered service) and `backend/src/@api/business-partner-portal/` (module wiring).
- Schema: `blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml` (`issues`,
  `stepTwoDiscrepancies`, `additionalApis` `reprocess`), regenerated with the catalyst CLI; one Drizzle schema migration for the two
  columns and one custom migration that purges only `MOVE_TO_STATE` and `STATE` from the invoice
  business table.
- Frontend: `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/`
  (issues on the detail, edit lock, reprocess button).
- Configuration: new key-value `businessPartnerPortal.processing.timeoutMinutes`. The rule "APPROVE
  with no conditions, last" is client configuration, documented in `blueprint/iag7/CONTEXT.md`.
- Docs: `blueprint/business-partner-portal/CONTEXT.md`, `blueprint/iag7/CONTEXT.md`, the IAG7 PRD
  (`.backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md`), the business-rules catalog after archive.
- Not touched: the `automation` BC. No invoice data migration: production has no data, and the
  development machine is adjusted by hand after merge.
