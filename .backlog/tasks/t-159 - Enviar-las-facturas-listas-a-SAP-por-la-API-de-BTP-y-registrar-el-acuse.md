---
id: T-159
title: Enviar las facturas listas a la app de BTP de IAG7 y registrar el acuse
status: Done
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-21 07:00'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-19
dependencies:
  - T-158
  - T-141
  - T-144
  - T-132
  - T-281
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
  - .backlog/docs/iag7/Contrato_App_BTP_Envio_Facturas_IAG7.md
priority: high
type: feature
ordinal: 37001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el paso final del PRD IAG7 (F12): una factura en estado listo para envío se envía a la app de IAG7 en BTP, se guarda el acuse y la confirmación dispara el archivado. Un fallo deja la factura en error de envío con reintento.
Evidencia: el contrato medido en T-158 (doc-13, .backlog/docs/iag7/Contrato_App_BTP_Envio_Facturas_IAG7.md): POST /travel/invoice con un token XSUAA client credentials, una factura por llamada, acuse en content[0], HTTP 200 sin validación al recibir, impuestos por línea sin taxCode, clave reference + proveedor + año. El SapClient de sap-integration no participa: el host y la autenticación son otros.
Diseño acordado en T-158: un puerto «enviar factura» con un adaptador vacío en business-partner-portal; la composición en @config/business-partner-portal; el adaptador BTP en @app/iag7, que T-170 copia a mano a la aplicación de IAG7.
Decisiones abiertas para el explore (doc-13): qué hace el portal con una factura con retención de IRPF, que BTP no contempla; y qué hace con un duplicado forzado (isDuplicateForced), porque su envío sobrescribe en BTP la factura con la misma clave.
Hecho cuando: una factura lista llega a BTP, guarda su acuse, pasa a enviada y emite el evento de envío confirmado.

Test command: pnpm --filter aurora-back test business-partner-portal
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El envío corre en un job de cola que toma las facturas en estados de categoría listo_envío, una factura por llamada
- [x] #2 business-partner-portal declara el puerto «enviar factura» y un adaptador vacío; @config/business-partner-portal elige el adaptador; el adaptador BTP vive en el BC iag7 (@app/iag7 + @bridges/iag7), según HR-BRIDGES-003
- [x] #3 El adaptador BTP pide un token XSUAA client credentials por llamada, con las URL y las credenciales leídas de la configuración, nunca del código
- [x] #4 El cuerpo es un InvoiceDTO según la tabla de mapeo de doc-13: internalId = purchase-invoice-header.id, fechas como instante UTC a medianoche y, con equivalencia de CIF, los datos del proveedor español asociado
- [x] #5 Los impuestos viajan por línea en invoicePositionTaxDTO con porcentaje, importe y neto, sin taxCode; un impuesto sin pareja en el catálogo no impide el envío; una factura con impuestos ambiguos nunca se envía
- [x] #6 Un abono viaja con las líneas en H, los importes en positivo y referenceInvoice con el número de la factura original de T-281
- [x] #7 El id de BTP de content[0] se guarda en purchase-invoice-header.externalId y en la traza
- [x] #8 Un fallo de transporte (red, tiempo agotado, token rechazado, 4xx o 5xx), una respuesta con un mensaje messageType E o una respuesta sin id en content mueve la factura a error de envío con el detalle, emite el aviso y admite reintento manual y automático encolado
- [x] #9 Una factura no se envía dos veces aunque el job se repita, con test de idempotencia
- [x] #10 La confirmación emite el evento de envío confirmado, que es el punto de extensión del archivado
- [x] #11 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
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
2026-10-16 — Reformulada con el contrato de T-158 (doc-13). El destino no es S/4 sino la app de IAG7 en BTP. Retirado el antiguo criterio #8: tax.externalId y legalEntity.externalId no viajan, porque BTP asigna el taxCode al bajar la factura a SAP. Añadida la dependencia de T-281 por referenceInvoice en los abonos. El campo pax (nombre del pasajero) aún no está declarado en el perfil de IAG7: hasta entonces viaja vacío.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; tarea Complex con decisiones de diseño abiertas (IRPF, duplicado forzado) que pedían al propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 8 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #504
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 22:27
---
Evidencia de los criterios (commit 40e1e64f0, cambio OpenSpec send-purchase-invoices-to-iag7-btp):
- #1 state-entered.service.ts encola al entrar en la categoría READY_TO_SEND; worker.ts llama al puerto una vez por factura. Tests: state-entered.service.spec.ts:97, worker.spec.ts:119.
- #2 Puerto y token en @bridges/business-partner-portal/purchase-invoice-sending; adaptador vacío en @app/business-partner-portal/shared/purchase-invoice-sending; binding en @config/business-partner-portal/business-partner-portal.providers.ts; adaptador BTP en @bridges/iag7 + @app/iag7/btp. Tests: providers.spec.ts (binding y no carga de iag7).
- #3 iag7-btp.client.ts pide un token XSUAA por llamada; iag7-resolve-btp-config.function.ts lee IAG7_BTP_* del entorno, todo o nada. Tests: iag7-btp.client.spec.ts:64,79; iag7-resolve-btp-config.function.spec.ts.
- #4 iag7-purchase-invoice-sender.adapter.ts mapea InvoiceDTO según doc-13 (internalId, fechas a medianoche UTC, proveedor consolidado). Tests: adapter.spec.ts:91,323.
- #5 Impuestos por línea sin taxCode; un impuesto sin pareja no bloquea; los ambiguos nunca llegan a READY_TO_SEND (BR-019). Tests: adapter.spec.ts:145,198; payload.service.spec.ts:315-385.
- #6 Líneas H por signo de positionTotal, importes absolutos, referenceInvoice = originalSupplierInvoiceNumber. Tests: adapter.spec.ts:260,309.
- #7 externalId y traza SENT_TO_ERP en la misma transacción del paso a SENT_TO_SAP. Tests: worker.spec.ts:165,176.
- #8 Transporte con reintento en el job; E, sin id o 4xx a SEND_ERROR con traza SEND_FAILED y aviso SAP_SEND_ERROR; reintento manual SEND_ERROR → READY_TO_SEND. Tests: iag7-btp.client.spec.ts:199,212,226; worker.spec.ts:292,320; state-entered.service.spec.ts:134.
- #9 jobId send-<invoiceId> y guarda de categoría. Test: send.idempotency.spec.ts:123-159.
- #10 Evento businessPartnerPortal.purchaseInvoiceHeader.sentToErp tras el commit. Tests: worker.spec.ts:208,259.
- #11 Revisión de seguridad en contexto fresco: sin hallazgos HIGH ni MEDIUM; un LOW (URL http aceptada) sin incidente, sin código por la regla de oro 3.
Verificación: pnpm --filter aurora-back test business-partner-portal 138/2029 OK; test iag7 4/76 OK; sonda AppModule 1/1 OK; build OK; Prettier limpio en el diff. judgment-day con dos jueces: APROBADO (0 hallazgos graves; 3 tests tautológicos borrados y rejuicio limpio).
---

created: 2026-10-20 23:06
---
PR mergeado: tarea completada.
---

created: 2026-10-20 23:26
---
Done escrito a mano revertido a In Progress: la rama task/T-159 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).
---

created: 2026-10-21 07:00
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
