---
id: T-247
title: >-
  Construir las tablas de decisión del motor de reglas con guardado y orden
  atómicos
status: In Progress
assignee: []
created_date: '2026-10-07 11:01'
updated_date: '2026-10-07 20:12'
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
- [ ] #1 Guardar una definición con sus filas genera, actualiza y borra sus reglas en una sola transacción
- [ ] #2 Cada regla generada guarda su definición y su fila, y solo se escribe desde su definición
- [ ] #3 Reordenar definiciones y filas renumera la prioridad de las reglas de la entidad de forma atómica
- [ ] #4 La estructura y las filas se protegen con dos permisos distintos
- [ ] #5 Las pantallas generadas de regla, condición y acción se retiran y su API queda solo en lectura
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
Consentimiento del propietario (2026-10-07, sesión de T-139): a la pregunta «¿Das tu consentimiento explícito a estos seis artefactos (A1–A6 de openspec/changes/add-rules-engine-decision-tables/proposal.md) para pasar a /opsx:apply con T-246?» respondió «si».

Tarea 2.3 (medido 2026-10-07 con pnpm db:query en la BD de desarrollo): 0 reglas, 0 condiciones, 0 acciones; 1 entidad registrada. Ninguna regla de otra entidad: la purga no borra datos de negocio.
<!-- SECTION:NOTES:END -->
