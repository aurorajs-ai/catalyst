---
id: T-271
title: >-
  Leer las facturas de proveedor con un modelo de Claude, con modo por lotes
  opcional
status: In Progress
assignee: []
created_date: '2026-10-14 22:09'
updated_date: '2026-10-14 22:22'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
references:
  - >-
    .backlog/tasks/t-145 -
    Crear-el-puerto-de-OCR-de-facturas-con-el-adaptador-de-Azure-Document-Intelligence.md
priority: medium
type: feature
ordinal: 140001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el portal solo puede leer facturas con Azure Document Intelligence. Queremos un adaptador del puerto de OCR que use directamente un modelo de Claude (Haiku o Sonnet), con la Batches API opcional para pagar la mitad.
Evidencia: el puerto BusinessPartnerPortalInvoiceOcrService solo tiene analyze() síncrono, y su único adaptador es el de Azure (@config/business-partner-portal/business-partner-portal.providers.ts:11-12). Un lote tarda hasta 24 h y el worker de extracción tiene concurrencia 1: esperar dentro del job bloquea la cola.
Hecho cuando: el puerto pasa a submit/collect, el adaptador de Anthropic lee facturas en modo directo y por lotes, y el worker se aplaza sin ocupar la cola mientras el lote termina.

Diseño acordado en sesión: el modelo y el modo por lotes son claves del adaptador de Anthropic (otro proveedor = otro adaptador); collect es una consulta, sin callback; el worker sigue siendo el único que escribe estado y resultado; DelayedError no registra fallo en BullMQ 5.79.0 (worker.js:647-657).
Artefactos nuevos permitidos: backend/src/@app/business-partner-portal/anthropic/ (adaptador con la misma forma que azure/).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/invoice-ocr/
- backend/src/@app/business-partner-portal/anthropic/
- backend/src/@app/business-partner-portal/azure/infrastructure/business-partner-portal-azure-invoice-ocr.service.ts
- backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts
- backend/src/@config/business-partner-portal/business-partner-portal.providers.ts
- backend/src/@api/business-partner-portal/shared/types/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El puerto expone submit(input) y collect(ref), y los dos devuelven completado (con BusinessPartnerPortalInvoiceOcrResult) o pendiente (con una referencia); el adaptador de Azure completa en submit
- [ ] #2 El adaptador de Anthropic lee una factura en PDF o imagen con salida estructurada y devuelve BusinessPartnerPortalInvoiceOcrResult, con rawResponse igual a la respuesta de la API o al resultado del lote
- [ ] #3 El modelo y el modo por lotes son claves de key-value propias del adaptador de Anthropic, y un cambio de valor se aplica al siguiente job sin reiniciar
- [ ] #4 En modo por lotes, el worker guarda la referencia en job.data y se aplaza con moveToDelayed y DelayedError sin registrar un fallo; las pasadas siguientes llaman a collect sin volver a poner PROCESSING ni leer el fichero
- [ ] #5 Si un operador cambia el estado del documento durante la espera, el worker descarta el resultado del lote
- [ ] #6 Un lote que termina con error o caducado tiene un tratamiento definido en el diseño y cubierto por un test
- [ ] #7 Los umbrales de duda y de descarte se miden con facturas reales leídas por el modelo, y el resultado queda registrado en las notas de la tarea
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
