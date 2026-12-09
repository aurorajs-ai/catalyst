---
id: T-270
title: >-
  Añadir al portal un paso de extensión asíncrono con reintentos antes de dar la
  factura por extraída
status: To Do
assignee: []
created_date: '2026-10-14 10:23'
updated_date: '2026-10-15 11:18'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-20
dependencies: []
references:
  - openspec/changes/add-portal-async-invoice-extension/proposal.md
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 140001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la extensión de IAG7 (T-167) pide al modelo de IA el localizador y el código de agencia. El modelo puede caerse durante minutos, y el motor de reglas necesita el código de agencia antes de correr. Hoy los oyentes del evento «factura extraída» corren en línea y la factura sigue sin esperar.
Evidencia: PRD IAG7 F5 (paso de extensión asíncrono) y la sesión de diseño del 2026-10-14 con el propietario; flujo actual en backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts.
Hecho cuando: una extensión registrada al arrancar decide con needs() si la factura pasa por «Extensión en curso», un job con backoff ejecuta run(context) y la factura acaba en EXTRACTED o en «Extensión fallida», con reprocesado manual.

Artefactos nuevos permitidos: el contrato en backend/src/@bridges/business-partner-portal/purchase-invoice-extraction/ (autorizado por el propietario el 2026-10-14), la cola nueva y los estados EXTENSION_IN_PROGRESS y EXTENSION_FAILED.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/purchase-invoice-extraction/ src/@app/business-partner-portal/purchase-invoice-header/shared/services/

Files to touch:
- backend/src/@bridges/business-partner-portal/purchase-invoice-extraction/
- backend/src/@bridges/business-partner-portal/index.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/
- backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- backend/src/@config/bullmq/
- backend/src/@app/queue-manager/queue-registry.providers.ts
- backend/src/database/migrations/
- blueprint/business-partner-portal/
- openspec/changes/add-portal-async-invoice-extension/
- .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El contrato de extensión (token, interfaz { name, needs, run }) y el del evento «factura extraída» viven en @bridges/business-partner-portal/purchase-invoice-extraction/ y su barrel solo exporta contratos (HR-BARRELS-002)
- [ ] #2 Sin extensiones que lo necesiten, el flujo no cambia: RECEIVED → EXTRACTED → identificación, con tests
- [ ] #3 Si una extensión lo necesita, la factura pasa a EXTENSION_IN_PROGRESS y el job se encola después del commit desde el servicio de entrada en estado, sin carrera, con tests
- [ ] #4 run(context) recibe el documento original, ocrData, extractedData y la cabecera y líneas actuales con sus ids
- [ ] #5 Una extensión nunca sobrescribe un valor escrito por una persona, con tests
- [ ] #6 Éxito → EXTRACTED e identificación; intentos agotados → traza y EXTENSION_FAILED con el aviso de revisión, con tests
- [ ] #7 Desde EXTENSION_FAILED, reprocesar vuelve a EXTENSION_IN_PROGRESS y repite solo la extensión; corregir y guardar vuelve a EXTRACTED
- [ ] #8 Los dos estados y sus transiciones llegan a la base de datos de desarrollo existente
- [ ] #9 /opsx:archive ejecutado y las reglas declaradas promovidas con /business-rules:promote
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-15 — En espera. Antes de construir se mide la extracción con facturas reales de IAG7 en tres variantes: solo Azure DI, solo modelo, y Azure DI + modelo. La medida la lleva otra sesión. Esta tarea solo tiene sentido si gana la variante Azure DI + modelo; cuando exista la tarea de la medida, añadirla con --depends-on. Diseño acordado y pendiente de specs: openspec/changes/add-portal-async-invoice-extension/proposal.md. Decisión ya tomada para las specs: extractedData guarda los campos extra del OCR con su confianza, y la extensión solo sustituye un valor que sigue igual al del OCR con baja confianza.

2026-10-15 — La medida es T-271 (otra sesión). La dependencia no se puede declarar todavía porque T-271 no existe en esta copia: añadirla con --depends-on T-271 cuando T-271 llegue a main.

2026-10-15 — Archivada por decisión del propietario: la sustituye la extracción en dos pasos de doc-12 (T-273..T-277). El localizador y el código de agencia pasan a ser datos del perfil de extracción del proveedor, y el paso 2 (T-276) reemplaza al paso de extensión. Las decisiones de esta tarea que siguen vigentes están en las notas de T-275, T-276 y T-278.
<!-- SECTION:NOTES:END -->
