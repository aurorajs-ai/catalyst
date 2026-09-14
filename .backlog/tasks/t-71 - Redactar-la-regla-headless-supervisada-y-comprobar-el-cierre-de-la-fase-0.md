---
id: T-71
title: Redactar la regla headless/supervisada y comprobar el cierre de la fase 0
status: In Progress
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-14 12:36'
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
ordinal: 36000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la fase 0 debe dejar escrita la regla headless/supervisada. La premisa inicial era derivarla agregando registros de ejecución, y esa premisa no se sostiene: el modo ya es determinista.

Evidencia (medido el 2026-09-14): solo 5 de 79 tareas declaran su modo, y las cuatro que dan motivo lo justifican por PERMISOS, no por historial — «toca `.claude/`, que ningún carril del despachador puede escribir», «edita muchas tareas del tablero, algo que un worker no puede». La regla sale de leer lo que cada carril concede (`scripts/backlog/lanes.json` y los settings de cada carril), no de agregar cierres pasados.

Qué cambia: la regla se REDACTA desde los permisos y se CONTRASTA con los registros. Una tarea cuyo registro contradiga la regla mecánica — despachable por permisos pero cara en intervención humana — es el hallazgo que justifica la fase, no un dato más.

La segunda pregunta, que los registros SÍ responden y los permisos no: ¿compensa despachar? Los tres campos de juicio del bloque (rondas de corrección, intervenciones humanas, arreglos posteriores al merge) miden el coste humano de un despacho, que no está en ningún log. T-67 es el caso de manual: cerró al primer intento y aun así consumió una ronda de corrección humana.

Hecho cuando: el §5 del PRD contiene la regla derivada de los permisos, contrastada contra los registros de T-69, y el criterio de salida de la fase 0 está comprobado punto por punto.

Modo: supervisada, y no es opcional. El entregable se escribe en `.backlog/docs/`, prefijo de la lista dura `SLOT_EXECUTED_PATHS` (`scripts/backlog/guards.ts`): declararlo en `Files to touch:` bloquea la tarea en la cola (guarda 1c, `slot-executed-path`), y el cierre lo rechaza en ambos carriles. Por eso esta tarea no lleva esa línea: no es despachable. Es el modo P2 del inventario del §7, que T-69 y T-70 ya pagaron. La propuesta del milestone de la fase 1 se presenta a la persona, no se crea.

Test command: pnpm test:backlog
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El §5 del PRD contiene la regla de decisión derivada de lo que cada carril concede, citando el fichero de permisos y no una agregación
- [ ] #2 Cada cláusula de la regla está contrastada contra los registros de T-69: se nombran las tareas que la confirman y, si las hay, las que la contradicen
- [ ] #3 El PRD responde por separado si compensa despachar, con las cifras de coste humano de los tres campos de juicio
- [ ] #4 Los cuatro puntos del criterio de salida de la fase 0 están comprobados con cifras y rutas en el PRD
- [ ] #5 La lista de casos fuera de enumeración que deje T-69 se resuelve aquí: cada uno se descarta con su motivo o se propone como cambio del contrato de la sección 12
- [ ] #6 La propuesta de descomposición y de criterio de salida de la fase 1 está redactada en el PRD para revisión de la persona, sin crear milestone ni tareas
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
