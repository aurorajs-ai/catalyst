## Why

A purchase invoice that reaches a ready-to-send state stops there today: nothing reads `READY_TO_SEND`, nothing writes the acknowledgement in `externalId`, and the seeded `SAP_SEND_ERROR` notice is never emitted. PRD F12 closes the flow, and the T-158 spike (doc-13, `.backlog/docs/iag7/Contrato_App_BTP_Envio_Facturas_IAG7.md`) has measured the target: IAG7's own BTP app, `POST /travel/invoice` with an XSUAA client-credentials token, one invoice per call, the BTP id as acknowledgement, keyed by `reference` + supplier + year.

## What Changes

- A queue job sends every invoice that enters a state of category `READY_TO_SEND`, one invoice per call, and acts only while the invoice is still in that category.
- business-partner-portal declares a "send purchase invoice" port, with an empty adapter (a simulated send that returns a synthetic acknowledgement, so the product flow runs end to end without IAG7). The composition point `@config/business-partner-portal` binds the adapter by code; the product binds the empty one.
- A new installation-specific bounded context `iag7` holds the BTP adapter: one XSUAA token per call, the `InvoiceDTO` mapping of doc-13, and the `StandardResponse` reading. It is not mirrored by the packager; T-170 copies it by hand into the IAG7 application.
- The portal hands the adapter a neutral, fully loaded invoice snapshot (header, lines with their taxes and custom values, tax breakdown, legal entity and supplier references, a withholding flag per tax row). The adapter only maps and transports.
- Mapping decisions taken with the owner: a withholding row travels as one more tax entry with negative percentage and amount; a line is `H` when its net amount is negative and `S` otherwise, with every amount in absolute value; `referenceInvoice` is `originalSupplierInvoiceNumber`; `assignment` is the line custom value with key `locator` (empty until T-169 defines it); `pax` travels empty.
- A confirmed send writes the BTP id in `purchase-invoice-header.externalId` and in a new trace row, moves the invoice to `SENT_TO_SAP` and, after commit, emits the domain event `businessPartnerPortal.purchaseInvoiceHeader.sentToErp`: the archiving extension point T-168 consumes.
- A transport failure (network, timeout, rejected token, 5xx) is retried inside the job with exponential backoff from environment configuration. A `messageType: E` message, a 200 without an id, or a 4xx other than an expired token is unrecoverable. Either path ends in `SEND_ERROR` with a trace row that carries the detail and the `SAP_SEND_ERROR` notice. The seeded manual edge `SEND_ERROR → READY_TO_SEND` is the retry: re-entering enqueues again. No periodic sweep.
- `purchase-invoice-trace.eventType` gains `SENT_TO_ERP` and `SEND_FAILED` (YAML plus backend regeneration).
- The four BTP settings (endpoint URL, token URL, client id, client secret) are environment variables read only while the BTP adapter is bound; with the empty adapter the backend boots without them. Secrets are never logged or traced.
- A forced duplicate (`isDuplicateForced`) is sent like any other invoice: BTP updates the invoice with the same key and returns the same id, so two portal invoices may share an `externalId`. This is documented, not guarded.

## Capabilities

### New Capabilities

- `business-partner-portal-purchase-invoice-sending`: sending a ready purchase invoice to the ERP through a portal port. It covers the queue job and its idempotency, the empty adapter and the composition point, the IAG7 BTP adapter (token, mapping, response reading), the acknowledgement, the failure states with notice and manual retry, and the confirmed-send event.

### Modified Capabilities

None. The state machine, the notice catalog and the trace already exist; their specs do not change requirements. The two trace event types are covered by the new capability.

## Business rules affected

- BR-BPP-PURCHASE-INVOICE-HEADER-006 — mantiene: the send reads the supplier and legal entity data the header already holds, which this rule writes at assignment (including the Spanish supplier an `ASSOCIATE_TO_SUPPLIER` action consolidates under).
- BR-BPP-PURCHASE-INVOICE-HEADER-009 — mantiene: duplicates keep being retained in `DUPLICATE`; only "forzar duplicada" releases them, and a forced duplicate is then sent like any other invoice.
- BR-BPP-PURCHASE-INVOICE-HEADER-019 — mantiene: an ambiguous tax keeps sending the invoice to review, so it never reaches a ready state; an unmatched tax does not block the send when the legal entity allows it.
- BR-BPP-PURCHASE-INVOICE-HEADER-020 — mantiene: the send reuses its withholding categories (`WITHHOLDING`, `RENTAL_WITHHOLDING`) to mark the tax rows that travel as negative entries.
- BR-BPP-PURCHASE-INVOICE-HEADER-031 — mantiene: the state-entered service stays the single place that reacts to entering a state; this change adds the send enqueue and the send-error notice to it.

### Nuevas

- en `business-partner-portal/purchase-invoice-header` — Una factura que entra en un estado de categoría `READY_TO_SEND` se encola para su envío, una factura por llamada, y el envío solo se hace mientras la factura sigue en esa categoría, de modo que repetir el job no la envía dos veces
- en `business-partner-portal/purchase-invoice-header` — Un envío confirmado guarda el id del acuse en `externalId` y en la traza, pasa la factura a `SENT_TO_SAP` en una sola transacción y, tras confirmarla, emite el evento de envío confirmado
- en `business-partner-portal/purchase-invoice-header` — Un fallo de transporte se reintenta en el job con espera exponencial; un rechazo (mensaje `E`, respuesta sin id o 4xx) o los intentos agotados llevan la factura a `SEND_ERROR` con el detalle en la traza y el aviso `SAP_SEND_ERROR`, y solo el reintento manual la devuelve a `READY_TO_SEND`

## Harness rules applicable

- HR-BRIDGES-003 — COMPLY: the send port and its token live in `@bridges/business-partner-portal/`; the BTP adapter that implements it lives in `@bridges/iag7/` and uses `iag7` internals from `@app/iag7/`; no `@app/<bc>` file imports another `@app/<other-bc>`. The dependency points from the installation-only `iag7` to the product BC, never the reverse.
- HR-BARRELS-002 — COMPLY: the `@bridges/business-partner-portal/purchase-invoice-sending` barrel exposes only the port contract; the `@bridges/iag7/purchase-invoice-sending` adapter is exported from its own `adapters/` sub-barrel.
- HR-BARRELS-005 — COMPLY: consumers import the port, the queue constants and the `iag7` client through their barrels; leaf paths are used only where an existing cycle comment requires them (the mover/state-entered/producer cycle).
- HR-CODEGEN-001 — COMPLY: the trace enum change goes through the YAML and `catalyst generate`, with every `.origin` reconciled hunk by hunk; the hand-maintained `business-partner-portal.module.ts` registrations are edited in place.
- HR-MODULES-001 — COMPLY: no new NestJS module is created; the new providers are registered in the existing `BusinessPartnerPortalModule` and in the composition point's binding array.
- HR-FLOWS-001 — COMPLY: no new endpoint; the manual retry reuses the existing transition operation.
- HR-PERSISTENCE-001 — COMPLY: no persistence delta is computed; the send writes `externalId` with an id-scoped update inside the move transaction.
- HR-ACL-001 — COMPLY: the adapter maps the portal snapshot to `iag7` types field by field, with no `as unknown as` cast.

## Impact

- **Backend, business-partner-portal**: new send flow under `@app/business-partner-portal/shared/purchase-invoice-sending/` (payload builder, producer, worker, empty adapter, event); state-entered service; module registrations; `@config/business-partner-portal` binding; `@config/bullmq` queue and `@app/queue-manager` registry; port in `@bridges/business-partner-portal/purchase-invoice-sending/`.
- **Backend, new `iag7`**: `@app/iag7/btp/` (BTP client, configuration, `InvoiceDTO`/`StandardResponse` types, the `locator` key constant) and `@bridges/iag7/purchase-invoice-sending/adapters/` (the adapter). Not mirrored by the packager.
- **Schema**: `blueprint/business-partner-portal/purchase-invoice-trace.aurora.yaml` (two enum options) and the regenerated trace module; no migration (enums are varchar validated in the application).
- **Configuration**: `BPP_PURCHASE_INVOICE_SEND_MAX_ATTEMPTS`, `BPP_PURCHASE_INVOICE_SEND_BACKOFF_MS`; and, only for an installation that binds the BTP adapter, `IAG7_BTP_INVOICE_URL`, `IAG7_BTP_TOKEN_URL`, `IAG7_BTP_CLIENT_ID`, `IAG7_BTP_CLIENT_SECRET` (SOPS-encrypted `.env`).
- **Docs**: `blueprint/business-partner-portal/CONTEXT.md` (sending and the meaning of `externalId`).
- **Dependents**: T-168 consumes the confirmed-send event; T-169 creates the `locator` line field the adapter reads; T-170 copies `iag7` and binds the BTP adapter in the IAG7 application.
