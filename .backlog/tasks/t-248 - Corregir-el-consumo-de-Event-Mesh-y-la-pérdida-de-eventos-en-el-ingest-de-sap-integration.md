---
id: T-248
title: >-
  Corregir el consumo de Event Mesh y la pérdida de eventos en el ingest de
  sap-integration
status: To Do
assignee: []
created_date: '2026-10-07T20:27:00Z'
updated_date: '2026-12-28T11:41:14Z'
field_updated_at:
  labels: '2026-12-28T11:41:14.224Z'
labels:
  - tier:medium
  - path:direct
  - mode:supervised
  - bc:sap-integration
milestone: m-26
dependencies: []
references:
  - T-156
priority: medium
type: bug
ordinal: 119001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el camino por eventos de sap-integration nunca se ha probado contra SAP y tiene dos defectos visibles en el código. (1) El consumo de la cola de Event Mesh hace GET sin la cabecera x-qos; la documentación de SAP pide POST con x-qos (0 o 1). (2) Si el EventLog se graba en RECEIVED y el encolado en BullMQ falla, la reentrega de Event Mesh se descarta como duplicado: el evento queda en RECEIVED para siempre y nadie lo proyecta.
Evidencia: backend/src/@app/sap-integration/application/consumers/sap-event-mesh.consumer.ts:95 (GET); sap-ingest-handler.ts:136-174 (dedup antes de encolar); ningún proceso reencola eventos RECEIVED. Fuente SAP: https://developers.sap.com/tutorials/cp-enterprisemessaging-test-queue-sendreceive.html. Detectado en la exploración de T-156.
Hecho cuando: el consumo sigue el contrato REST de Event Mesh con QoS 1 y ningún evento grabado se pierde por un fallo de encolado.

Test command: pnpm --filter aurora-back test src/@app/sap-integration/application/consumers/

Files to touch:
- backend/src/@app/sap-integration/application/consumers/sap-event-mesh.consumer.ts
- backend/src/@app/sap-integration/application/consumers/sap-ingest-handler.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El consumo de la cola usa POST con la cabecera x-qos: 1, según la API REST de mensajería de Event Mesh
- [ ] #2 Un evento grabado en RECEIVED cuyo encolado falló se vuelve a encolar en la reentrega, en vez de descartarse como duplicado
- [ ] #3 El consumo se verifica contra un Event Mesh real, con la evidencia en la tarea
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
