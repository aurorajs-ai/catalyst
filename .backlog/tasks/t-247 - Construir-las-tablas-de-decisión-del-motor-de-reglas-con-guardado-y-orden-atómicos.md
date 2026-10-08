---
id: T-247
title: >-
  Construir las tablas de decisión del motor de reglas con guardado y orden
  atómicos
status: Done
assignee: []
created_date: '2026-10-07 11:01'
updated_date: '2026-10-08 07:13'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:rules-engine'
milestone: m-17
dependencies:
  - T-246
references:
  - openspec/changes/add-rules-engine-decision-tables
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: low
type: feature
ordinal: 118001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el motor solo se escribe regla a regla con el CRUD generado, sin guardado atómico ni orden manejable. Un fallo a mitad puede dejar una regla activa sin condiciones que se aplica a todas las facturas.
Evidencia: rules-engine-rule excluye las operaciones masivas y no tiene alta anidada; exploración de T-139 (cambio add-rules-engine-decision-tables).
Hecho cuando: una definición (tabla de decisión) se guarda con sus filas en una transacción y genera sus reglas, y el orden de definiciones y filas se cambia de forma atómica.

Test command: pnpm --filter aurora-back test src/@app/automation/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Guardar una definición con sus filas genera, actualiza y borra sus reglas en una sola transacción
- [x] #2 Cada regla generada guarda su definición y su fila, y solo se escribe desde su definición
- [x] #3 Reordenar definiciones y filas renumera la prioridad de las reglas de la entidad de forma atómica
- [x] #4 La estructura y las filas se protegen con dos permisos distintos
- [x] #5 Las pantallas generadas de regla, condición y acción se retiran y su API queda solo en lectura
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
Consentimiento del propietario (2026-10-07, sesión de T-139): a la pregunta «¿Das tu consentimiento explícito a estos seis artefactos (A1–A6 de openspec/changes/add-rules-engine-decision-tables/proposal.md) para pasar a /opsx:apply con T-246?» respondió «si».

Evidencia de los criterios (rama task/T-247):
- #1 save transaccional: automation-save-rules-engine-definition.handler.ts (un db.transaction + write-plan executor); e2e rules-engine-capability 'persists nothing when the write fails halfway'.
- #2 regla con definitionId y definitionRowId (createOnly), sin mutaciones de escritura de regla: YAML rules-engine-rule excludedOperations; e2e de API de solo lectura (GraphQL y REST).
- #3 reorder de definiciones y filas con renumeración atómica: handlers reorder + automation-rules-engine-renumber.service.ts; e2e de prioridades.
- #4 dos permisos (estructura vs filas), comprobados antes de validar: automation-rules-engine-definition-permission-parts.function.ts; e2e de la matriz de permisos.
- #5 pantallas de regla, condición y acción retiradas (commit 57654ed09) y API de solo lectura.
DoD: unitarios automation 378/378; e2e 116/116; Prettier limpio en el código escrito a mano (los 4 avisos son generados y también fallan en main); hr:lint-barrels sin violaciones.
Puertas: conformidad con la spec (todo implementado; spec ajustada al 401/403 del guard), /security-review sin hallazgos confirmados, judgment-day APPROVED (dos jueces, solo avisos teóricos).

PR: https://github.com/avvale/aurora-catalyst/pull/416

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #416
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-08 07:13
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
