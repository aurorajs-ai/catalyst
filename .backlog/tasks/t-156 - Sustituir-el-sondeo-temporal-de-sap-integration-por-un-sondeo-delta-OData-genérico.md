---
id: T-156
title: >-
  Sustituir el sondeo temporal de sap-integration por un sondeo delta OData
  genérico
status: In Progress
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-07 07:25'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:sap-integration'
milestone: m-19
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 34001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: sap-integration está diseñado para eventos de Integration Suite, que IAG7 no usará. Hace falta el camino alternativo: leer OData cada X tiempo y traer solo lo creado o modificado desde la última extracción. El sondeo actual es temporal, recorre todo y no guarda marca.
Evidencia: backend/src/@app/sap-integration/application/consumers/business-partner-polling.sync.ts, 219 líneas, marcado TEMPORARY, setInterval, sin filtro; SapFetchSpec no admite filtro. PRD IAG7 F11. El contexto nunca se ha probado contra un SAP real: un fallo puede estar en el cliente OData y no en el sondeo.
Hecho cuando: un proyector declara su campo de fecha de cambio, el contexto guarda la marca de la última extracción por proyector y el intervalo es configurable.

Test command: pnpm --filter aurora-back test sap-integration
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El proyector declara el entity set y los campos de fecha y hora de creación y de cambio; el sondeo es genérico y no conoce ninguna entidad
- [ ] #2 La marca de última extracción se persiste por proyector y solo avanza cuando el lote entero se proyectó
- [ ] #3 El filtro cubre los registros nunca modificados, cuya fecha de cambio viene vacía, con la fecha de creación
- [ ] #4 La granularidad de fecha y hora se verifica contra el metadata del S/4 de IAG7 y el solape de ventana evita perder cambios del mismo día
- [ ] #5 El sondeo pasa por el mismo worker y el mismo contrato de proyector que el camino por eventos
- [ ] #6 El sondeo temporal business-partner-polling.sync.ts queda borrado
- [ ] #7 Probado contra el SAP real de IAG7, con la evidencia en la tarea
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
