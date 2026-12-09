---
id: T-156
title: >-
  Sustituir el sondeo temporal de sap-integration por un sondeo delta OData
  genérico
status: Done
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-08 13:59'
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
- [x] #1 Cada objeto de negocio se declara como una fuente en una tabla de sap-integration (entity set, $expand, campos de fecha y hora de creación y de cambio, tamaño de página e intervalo), editable desde el panel; la extracción es genérica y no conoce ninguna entidad
- [x] #2 La marca de última extracción se guarda en la fila de la fuente y solo avanza cuando el lote entero quedó guardado
- [x] #3 El filtro cubre los registros nunca modificados, cuya fecha de cambio viene vacía, con la fecha de creación
- [ ] #4 La granularidad de fecha y hora se verifica contra el metadata del S/4 de IAG7 y el solape de ventana evita perder cambios
- [x] #5 Cada registro extraído se guarda como una fila con su payload y su estado, y al final de cada ciclo se emite un aviso por objeto de negocio para que el consumidor procese las filas pendientes
- [x] #6 La extracción corre como trabajo de BullMQ con un intervalo por fuente, visible en el Queue Manager, y un candado por fuente impide dos extracciones simultáneas del mismo objeto
- [x] #7 El camino por eventos no cambia: consumer, ingest, worker y SapEventProjector
- [x] #8 El sondeo temporal business-partner-polling.sync.ts queda borrado
- [ ] #9 Probado contra el SAP real de IAG7, con la evidencia en la tarea
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (cambio OpenSpec add-sap-odata-delta-pull, rama task/T-156):
- AC1: blueprint/sap-integration/sap-pull-source.aurora.yaml + módulo generado (back y front); extractor genérico sap-pull-extractor.service.ts, test (aa) sin nombres de entidad.
- AC2: una marca por pasada (watermarkDate/Time y creationWatermarkDate/Time) escrita tras el lote completo; tests (i), (i2), (n), (n2), (n3) del extractor.
- AC3: pasada B por fecha de creación cuando la fecha de cambio es nula; buildDeltaFilter en sap-pull-delta.ts y sus tests.
- AC5: una fila PENDING por registro (createBatch por página) y timbre por objeto al final de cada ciclo; sap-pull-worker.spec.ts (b), (c).
- AC6: cola sap-pull registrada en el Queue Manager, job scheduler por fuente y candado consultivo por fuente; prueba en arranque real (12.3): el trabajo aparece al activar la fuente y desaparece al desactivarla.
- AC7: el diff no toca consumer, ingest, SapSyncWorker ni SapEventProjector; solo el cambio aditivo de fetchCollection en sap-client.ts.
- AC8: business-partner-polling.sync.ts y su spec borrados; grep sin referencias.
- Pendientes: AC4 y AC9 necesitan acceso al S/4 de IAG7 (tareas 12.4 y 12.5 del cambio).
Verificación: 253 tests de sap-integration en verde, suite completa del backend en verde, conformidad de specs, /security-review y judgment-day (3 rondas, APROBADO).

## Registro de ejecución

- **Modo:** supervisada — tier:complex con decisiones de diseño del responsable y mode:supervised
- **Resultado del intento 1:** Blocked (AC4 y AC9 pendientes de acceso al S/4 de IAG7; PR #419 abierto)
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #419

Los criterios 4 y 9 pasan a T-252: el reconciliador cerró T-156 al mergear el PR #420 y ambos dependen del acceso al S/4 de IAG7.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-07 21:44
---
Criterios reescritos en la exploración del 2026-10-07, antes de escribir código: el sondeo deja de usar el contrato de proyector y pasa a fuentes configurables en tabla, registros con estado y aviso por EventEmitter2. La tarea volvió a To Do para el ajuste y vuelve a In Progress.
---

created: 2026-10-08 10:08
---
PR mergeado: tarea completada.
---

created: 2026-10-08 13:45
---
Done escrito a mano revertido a In Progress: la rama task/T-156 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).
---

created: 2026-10-08 13:54
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
