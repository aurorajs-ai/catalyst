---
id: T-71
title: Redactar la regla headless/supervisada y comprobar el cierre de la fase 0
status: To Do
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-14 07:09'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-7
dependencies:
  - T-68
  - T-69
  - T-70
documentation:
  - .backlog/docs/doc-6 - PRD-—-Agente-supervisor-aurora-supervisor.md
priority: medium
type: docs
ordinal: 70000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la decisión headless/supervisada es hoy un juicio sin datos; la fase 0 existe para convertirla en una regla escrita, y la fase no puede cerrarse sin comprobar su criterio de salida.

Evidencia: PRD doc-6 §5 y criterio de salida de la fase 0.

Hecho cuando: el §5 del PRD contiene la regla, cada cláusula cita registros, y el criterio de salida de la fase 0 está comprobado punto por punto.

Modo: supervisada. Análisis de los registros y escritura en el PRD; la propuesta del milestone de la fase 1 se presenta a la persona, no se crea.

Test command: pnpm test:backlog

Files to touch:
- .backlog/docs/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El §5 del PRD contiene la regla de decisión y cada cláusula cita al menos un registro de ejecución por su id de tarea
- [ ] #2 Los cuatro puntos del criterio de salida de la fase 0 están comprobados con cifras y rutas en el PRD
- [ ] #3 La propuesta de descomposición y de criterio de salida de la fase 1 está redactada en el PRD para revisión de la persona, sin crear milestone ni tareas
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
## Casuística a contemplar en la agregación (detectada al cerrar T-67, 2026-09-14)

- `Tiempo de ciclo` mide `Queued → Done`. Una tarea supervisada nunca pasa por `Queued` (va de `To Do` a `In Progress` directamente), así que TODAS las supervisadas llevarán `desconocido` en ese campo. No es dato perdido: es un campo que no aplica a ese modo. Al comparar headless y supervisada, excluir el tiempo de ciclo o medirlo con otros dos sellos para las supervisadas; nunca contar `desconocido` como cero ni como peor.
- Primer registro real: T-67 (`Modo: supervisada`, `Rondas de corrección: 1 — revisor: humano`, por una CI en rojo por deriva del espejo del CLI, no por un defecto del contenido). Al contar rondas de corrección, distinguir si la causa fue el contenido de la tarea o un paso mecánico olvidado; ambas se anotan como ronda, pero solo la primera habla de idoneidad.
<!-- SECTION:NOTES:END -->
