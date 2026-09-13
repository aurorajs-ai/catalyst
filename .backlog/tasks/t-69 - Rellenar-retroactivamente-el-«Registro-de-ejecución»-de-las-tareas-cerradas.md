---
id: T-69
title: Rellenar retroactivamente el «Registro de ejecución» de las tareas cerradas
status: To Do
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-13 20:06'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-7
dependencies:
  - T-67
documentation:
  - .backlog/docs/doc-6 - PRD-—-Agente-supervisor-aurora-supervisor.md
priority: medium
type: chore
ordinal: 68000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la fase 0 necesita registros para redactar la regla headless/supervisada, y esperar solo a las tareas nuevas retrasa la fase semanas cuando la evidencia de las ya cerradas existe.

Evidencia: PRD doc-6 fase 0; milestones m-1 y m-2 y las tareas bc:harness cerradas tienen `.backlog/.dispatch/<id>/intento-N` y PR fusionada.

Hecho cuando: cada tarea Done de m-1, m-2 y las bc:harness cerradas lleva el bloque, o un campo marcado como sin evidencia con su motivo.

Modo: supervisada. Edita muchas tareas del tablero con backlog task edit, algo que un worker despachado no puede hacer.

Test command: pnpm test:backlog

Files to touch:
- .backlog/tasks/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada tarea Done de m-1 y m-2 lleva el bloque completo en sus notas
- [ ] #2 Cada tarea Done con bc:harness lleva el bloque completo en sus notas
- [ ] #3 Cada campo cita su fuente (ruta de intento o PR) o se marca como sin evidencia con el motivo
- [ ] #4 Ningún campo se estima: si no hay dato, se escribe desconocido
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
