---
id: T-71
title: Redactar la regla headless/supervisada y comprobar el cierre de la fase 0
status: Done
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-14 12:53'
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
ordinal: 70500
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
- [x] #1 El §5 del PRD contiene la regla de decisión derivada de lo que cada carril concede, citando el fichero de permisos y no una agregación
- [x] #2 Cada cláusula de la regla está contrastada contra los registros de T-69: se nombran las tareas que la confirman y, si las hay, las que la contradicen
- [x] #3 El PRD responde por separado si compensa despachar, con las cifras de coste humano de los tres campos de juicio
- [x] #4 Los cuatro puntos del criterio de salida de la fase 0 están comprobados con cifras y rutas en el PRD
- [x] #5 La lista de casos fuera de enumeración que deje T-69 se resuelve aquí: cada uno se descarta con su motivo o se propone como cambio del contrato de la sección 12
- [x] #6 La propuesta de descomposición y de criterio de salida de la fase 1 está redactada en el PRD para revisión de la persona, sin crear milestone ni tareas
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

## Evidencia de los criterios de aceptación

Todo en el PRD doc-6, commit 7b6aec28a, PR #201.

- AC #1 — §5.1: regla de diez cláusulas, leída de arriba abajo. Cada una cita el fichero o el símbolo que la produce (lanes.json, lanes/*.settings.json, guards.ts, close.ts), nunca una agregación. El preámbulo del §5 declara la derivación y por qué la premisa inicial no se sostuvo.
- AC #2 — Cuarta columna del §5.1: registros que confirman cada cláusula. §5.3 recoge lo que contradicen: R8 sin registro (el hueco nunca se ejerció), T-68 supervisada por preferencia y no por permiso, y T-27/T-65 incapaces de contrastar por llevar el bloque de repliegue.

- AC #3 — §5.2: los tres campos de juicio de los 36 bloques, separados por modo, con los números crudos. 14 de 30 headless cerraron con 0 intervenciones; suma 26; 24 de 30 llevan «Rondas de corrección: desconocido»; 5 de 30 tienen PR posterior que las corrige. La respuesta va con su límite: vacío no es cero.
- AC #4 — §10: los cuatro puntos del criterio de salida, con cifras y rutas. Los cuatro se cumplen. El límite de (a) está declarado: no hay sello de transición, así que se mide con updated_date, que acota por arriba.
- AC #5 — §11: seis casos. Dos se descartan; tres se descartan y proponen una aclaración del contrato; uno propone ampliar el enum del revisor con security-review. Ninguna enumeración se amplía en este PRD.
- AC #6 — §12: siete piezas de la fase 1 con su orden y dos avisos, más un criterio de salida concreto (N=10 PRs consecutivas, qué cuenta como coincidir, qué reinicia la cuenta). No se crea milestone ni tarea.

## Evidencia de la Definition of Done

- DoD #1 — pnpm test:backlog en el worktree task/T-71: tests 1430, pass 1430, fail 0, salida 0.
- DoD #2 — No aplica, y está medido: un solo fichero bajo .backlog/docs/, fuera de PRETTIER_WORKSPACES (scripts/backlog/close.ts), y sin ningún .ts para el lint de barrels.
- DoD #3 — Los seis criterios marcados con la evidencia de arriba.
- DoD #4 — PR #201 a main desde task/T-71.

## Método

Dos barridos independientes sobre el checkout principal. El primero leyó lo que concede cada carril: lanes.json, los dos ficheros de settings, launch.ts, guards.ts y close.ts. El segundo censó los 94 ficheros de tarea y tabuló campo a campo los 36 bloques «Registro de ejecución». Las cifras del §5.2 y del §10 salen del censo, no de una estimación.

Hallazgo que no cabía en ningún criterio y queda en el §5.3: la guarda de superficie de seguridad ata solo al carril local. Sin incidente, así que no entra en el tablero.

## Registro de ejecución

- **Modo:** supervisada — el entregable vive bajo .backlog/docs/, prefijo de SLOT_EXECUTED_PATHS; ningún carril puede escribirlo
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: corrección de triaje
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #201

Sobre dos campos del bloque, por coherencia con el §11 que esta misma tarea escribe: «Resultado del intento 1: desconocido» porque nunca hubo intento — T-71 no pasó por Queued y no tiene carpeta de despacho; es el mismo valor que el repliegue del reconciliador escribe con attempts 0. «Tiempo de ciclo: desconocido» por la misma razón: el campo mide Queued → Done y una supervisada no pasa por Queued. Ninguno de los dos se estima.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 12:53
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
