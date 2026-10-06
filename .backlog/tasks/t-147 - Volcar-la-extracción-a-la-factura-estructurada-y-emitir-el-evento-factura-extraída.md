---
id: T-147
title: >-
  Volcar la extracción a la factura estructurada y emitir el evento factura
  extraída
status: Done
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-10-05 18:54'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-125
  - T-126
  - T-146
  - T-144
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 25001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la extracción original es inmutable; la revisión humana trabaja sobre una copia estructurada: cabecera, líneas y desglose. Las extensiones de cliente necesitan un punto donde completar campos no estándar antes de que sigan la identificación y las reglas (PRD IAG7 F4 y F5).
Evidencia: PRD IAG7 F4 y F5; las reglas de ejemplo de la F8 usan campos no estándar, luego la extensión debe terminar antes del motor de reglas.
Hecho cuando: de cada documento clasificado como factura nace una cabecera con sus líneas, se emite el evento y el flujo espera a sus manejadores.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@app/business-partner-portal/purchase-invoice-position/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La cabecera, las líneas y el enlace 1:1 con el documento se crean en una sola transacción
- [x] #2 fiscalPositionId queda NULL al crear la factura; T-142 aplica el purchasesFiscalPositionId del proveedor al identificarlo y el campo sigue editable
- [x] #3 El evento factura extraída lleva el id de la factura y los campos adicionales que el OCR encontró y los que no
- [x] #4 El flujo no avanza a identificación ni a reglas hasta que todos los manejadores del evento terminan, con test de orden
- [x] #5 Un manejador que falla no pierde la factura: queda en revisión con el error en la traza
- [x] #6 El núcleo no nombra ningún campo de cliente
- [x] #7 El flujo espera a todos los oyentes del EventEmitter2 con Promise.allSettled y las extensiones escuchan con el decorador BusinessPartnerPortalOnPurchaseInvoiceExtracted (suppressErrors: false): EmitEvent usa emit y no espera, y emitAsync rechaza en el primer fallo sin esperar al resto (decisión 6 de la revisión)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decisión del 2026-10-05 (T-146): T-146 no crea facturas. Deja el documento con classification INVOICE o DOUBTFUL. T-147 crea la factura de ambos; la de un documento DOUBTFUL entra en IN_REVIEW.

Sesión 2026-10-05 (mapa del código, sin cambios): T-147 se aparca hasta que T-144 esté Done, porque el criterio #5 escribe el error en la traza que crea T-144. Decisiones abiertas, verificadas contra el código:
1. businessPartnerId de la cabecera es nullable: false (purchase-invoice-header.aurora.yaml:54-56), pero el proveedor no se conoce hasta T-142. Recomendación: hacerlo nullable (F7 tiene BLOCKED_WITHOUT_SUPPLIER); exige regen + migración.
2. El criterio #2 nombra el tipo de operación, retirado en fe87af622 (T-124) a favor de fiscal/position. business-partner.aurora.yaml:92 dice que los países no deciden la posición fiscal. Hay que reescribir el criterio.
3. La transición directa RECEIVED -> IN_REVIEW no existe en la configuración inicial: hay que pasar por EXTRACTED.
4. El worker de T-146 solo persiste rawResponse; el resultado mapeado vive en memoria en extract(). Un reintento con ocrData ya escrito sale en la línea 115 y no crea la factura (idempotencia por supplierDocument.purchaseInvoiceHeaderId).
5. invoiceNumber es NOT NULL y único sin generador; invoiceDate y currencyCode NOT NULL y el OCR puede devolver null.
6. El comando de test (business-partner-portal/shared) no casa con supplier-document/shared/: los tests nuevos van en el shared del BC.

Decisiones del 2026-10-05 (sesión interactiva):
1. businessPartnerId de la cabecera pasa a nullable (regen + migración). T-147 rellena los datos leídos del proveedor (supplier*) y de la sociedad (legalEntityLegalName, legalEntityTin); T-142 resuelve businessPartnerId y legalEntityId a partir de supplierTin y legalEntityTin.
2. Criterio #2 reescrito: fiscalPositionId queda NULL en T-147; la preselección desde purchasesFiscalPositionId del proveedor pasa a T-142. No se desnormaliza la posición fiscal: el desglose de impuestos ya guarda label, percentage, base y amount.

3. Ruta de estados: la factura nace en RECEIVED (misma transacción); pasa a EXTRACTED cuando terminan todos los manejadores del evento (punto de entrega a T-142); si el documento era DOUBTFUL o un manejador falla, pasa después a IN_REVIEW (con el error en la traza). Sin transición nueva: la siembra es configuración del cliente.

4. La factura nace dentro de extract() de T-146, con el resultado mapeado en memoria: una sola transacción escribe el resultado del documento (ocrData, classification, status), la cabecera con sus líneas y el enlace purchaseInvoiceHeaderId. Si falla, el reintento repite el OCR. El evento y sus manejadores van después del commit. Corrección a la decisión 1: el OCR solo da supplierName, supplierTaxId y customerTaxId; el resto de supplier* queda NULL.

5a. invoiceDate y currencyCode pasan a nullable (regen + migración): son datos leídos; si faltan, la factura entra en IN_REVIEW y el revisor los completa. Las relaciones (businessPartnerId, legalEntityId, fiscalPositionId, paymentMethodId) nacen pendientes; T-142 las resuelve por CIF.

5b. invoiceNumber lo genera un trigger BEFORE INSERT (backend/src/database/procedures/) sobre una secuencia creada en migración, formato YYYY/NNNNNN con reinicio anual, mismo patrón que production-order-header.code (production_planning_set_production_order_header_code + 0003_create_production_order_header_code_sequence.sql). La migración alinea la secuencia con los números ya guardados (setval).

5c. invoiceNumber es readOnly en el YAML (decisión del implementador aceptada por el dueño): sale de los inputs de create/update y del formulario; un cliente que lo envía recibe un 400 en vez de un valor descartado en silencio.

Revisión (2 jueces + code-review medium), decisión 6: el BC exporta el decorador @OnPurchaseInvoiceExtracted() = @OnEvent(EVENT, { suppressErrors: false }) para que una extensión no pueda tragarse su error; el servicio de cierre invoca los manejadores con Promise.allSettled, espera a todos y traza cada error. Test con TestingModule real y el decorador.

Decisión 7 (hallazgo 3): una factura que queda en RECEIVED si algo falla tras el commit no se corrige ahora; es visible en el listado y no hay incidente. Límite documentado en BR-BPP-PURCHASE-INVOICE-HEADER-002.
Decisión 8 (hallazgo 4): invoice_number sigue NOT NULL. Tras el merge se activan y ejecutan en la BD de desarrollo la migración 0005 y los dos procedimientos (no antes: el trigger reescribiría los números que envían los tests de main). T-169 recibe el criterio de activarlos en instalaciones nuevas. Las suites e2e purchase-invoice-trace y purchase-invoice-header-state-machine no pueden pasar en el PR hasta entonces.

Evidencia de los criterios (2026-10-05, rama task/T-147):
#1 backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts:68 (un db.transaction: enter, cabecera, líneas, impuestos, desglose y enlace del documento); spec con transacción simulada que rechaza escrituras fuera de tx.
#2 el mapper no asigna fiscalPositionId; spec map...function.spec.ts:96. Campo editable en los inputs de update.
#3 backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/...completion.service.ts:72 (missingExtraFieldNames); event.ts (purchaseInvoiceHeaderId, extraFields, missingExtraFieldNames); spec :80 y :100.
#4 completion.service.ts:78 (Promise.allSettled) antes de :90 (EXTRACTED); tests de orden spec :113 y :202.
#5 completion.service.ts:87 (traza EXTRACTION_HANDLER_ERROR por oyente fallido) y :93 (IN_REVIEW); spec :170, :188, :217 y :244 (TestingModule real con el decorador).
#6 los nombres de campos extra solo vienen de key-value (worker extraFieldNames); el núcleo no nombra campos de cliente.
#7 completion.service.ts:78 Promise.allSettled; event.ts:22 decorador con suppressErrors: false.
DoD: tests acotados 26 ficheros / 365 tests en verde; prettier aplicado; hr:lint-barrels sin bloqueos (HR-BARRELS-004 consultivo, a propósito por ciclo de barrel). Revisión: 2 jueces + /code-review medium; hallazgos 1, 2 y 6 corregidos, 5 refutado, 3 y 4 decididos por el dueño; re-juicio APPROVED (un hallazgo teórico: oyentes once/onAny).

PR #404 abierto a main: https://github.com/avvale/aurora-catalyst/pull/404

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #404

Tras el merge de #404 (e68e8e509): migración 0005 y los dos procedimientos activados y ejecutados en la BD de desarrollo; secuencia y trigger verificados con db:query. Suites e2e purchase-invoice-trace y purchase-invoice-header-state-machine: 2 ficheros, 19 tests en verde. calculate_order_total (ajeno a la tarea) sigue activo y sin ejecutar.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-05 18:47
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
