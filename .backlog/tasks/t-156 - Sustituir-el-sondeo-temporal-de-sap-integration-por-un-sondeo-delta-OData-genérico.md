---
id: T-156
title: >-
  Sustituir el sondeo temporal de sap-integration por un sondeo delta OData
  genérico
status: In Progress
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-07 21:44'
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
Hecho cuando: cada objeto de negocio es una fuente configurable en sap-integration, su extracción delta guarda los registros en una tabla con estado y avisa al consumidor, y la marca avanza por fuente.

Test command: pnpm --filter aurora-back test sap-integration
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada objeto de negocio se declara como una fuente en una tabla de sap-integration (entity set, $expand, campos de fecha y hora de creación y de cambio, tamaño de página e intervalo), editable desde el panel; la extracción es genérica y no conoce ninguna entidad
- [ ] #2 La marca de última extracción se guarda en la fila de la fuente y solo avanza cuando el lote entero quedó guardado
- [ ] #3 El filtro cubre los registros nunca modificados, cuya fecha de cambio viene vacía, con la fecha de creación
- [ ] #4 La granularidad de fecha y hora se verifica contra el metadata del S/4 de IAG7 y el solape de ventana evita perder cambios
- [ ] #5 Cada registro extraído se guarda como una fila con su payload y su estado, y al final de cada ciclo se emite un aviso por objeto de negocio para que el consumidor procese las filas pendientes
- [ ] #6 La extracción corre como trabajo de BullMQ con un intervalo por fuente, visible en el Queue Manager, y un candado por fuente impide dos extracciones simultáneas del mismo objeto
- [ ] #7 El camino por eventos no cambia: consumer, ingest, worker y SapEventProjector
- [ ] #8 El sondeo temporal business-partner-polling.sync.ts queda borrado
- [ ] #9 Probado contra el SAP real de IAG7, con la evidencia en la tarea
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-07 21:44
---
Criterios reescritos en la exploración del 2026-10-07, antes de escribir código: el sondeo deja de usar el contrato de proyector y pasa a fuentes configurables en tabla, registros con estado y aviso por EventEmitter2. La tarea volvió a To Do para el ajuste y vuelve a In Progress.
---
<!-- COMMENTS:END -->
