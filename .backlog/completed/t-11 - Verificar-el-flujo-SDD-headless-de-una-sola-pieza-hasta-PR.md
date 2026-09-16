---
id: T-11
title: Verificar el flujo SDD headless de una sola pieza hasta PR
status: Done
assignee: []
created_date: '2026-09-08 10:52'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-1
priority: medium
type: chore
ordinal: 41500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Evidencia que falta para el AC #2 de T-1: una tarea path:sdd, lane:frontier, de una sola pieza (sin descomposicion), que recorra en headless propose, apply, verify y judgment-day y termine en una PR abierta por el cierre. Lo observado hasta hoy: T-6 (Complex) hizo explore y propose y se descompuso; sus hijas fueron path:direct; T-3 salto el flujo SDD antes de que el anexo del worker lo hiciera vinculante.

Procedimiento: elegir o crear una tarea Medium acotada a un modulo de la aplicacion (fuera de scripts/backlog, packages/cli y package.json), etiquetarla tier:medium,lane:frontier,path:sdd con Test command y Files to touch, encolarla, y observar en .backlog/.dispatch/<id>/intento-1/stream.jsonl: creacion del change OpenSpec, apply, conformidad con el spec, judgment-day y PR. Registrar la evidencia en las notas de esta tarea y, con ella, marcar el AC #2 de T-1 o recomponerlo (opcion B: reescribir el AC #2 con lo verificado y pasar T-1 a Done).

Test command: pnpm test:backlog

Files to touch:
- .backlog/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe un run headless de una tarea path:sdd de una sola pieza con change OpenSpec creado, apply y verify en su stream.jsonl, terminado en PR, con la puerta de calidad de su tier
- [x] #2 El AC #2 de T-1 queda marcado con esa evidencia o recompuesto por decision de la persona, y T-1 pasa a Done
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Every acceptance criterion is checked with evidence
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1) Buscar en .backlog/tasks una tarea existente tier:medium,lane:frontier,path:sdd,de pieza unica,con run headless completo (stream.jsonl con propose/apply/verify/judgment-day/PR). 2) Si no existe, verificar si este worker puede crearla y encolarla desde el worktree. 3) Registrar evidencia o bloqueo en notas y reportar needs-guidance si el paso 2 no es alcanzable sin el orquestador humano.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Investigacion (sin cambios de codigo): revise las 9 tareas con label path:sdd en .backlog/tasks/. Ninguna cumple el perfil pedido (tier:medium + lane:frontier + path:sdd + pieza unica + fuera de scripts/backlog, packages/cli, package.json + run headless completo). T-7 y T-27: tier:complex, To Do, sin ejecutar. T-4 y T-22: tier:complex, In Progress/To Do; T-4 ya se descompuso (T-4.2 es su hija). T-4.2: tier:complex, subtarea, Done. T-8 y T-14: tier:medium pero path:direct, no path:sdd. Ninguna sirve como evidencia del AC #1.

Bloqueo estructural para completar T-11 desde este worker headless: (a) el wrapper worker-edit.ts solo crea SUBTAREAS de T-11 (uso reservado a division de una tarea Complex); no existe comando para crear una tarea nueva de nivel superior ni para encolarla para el dispatcher. (b) .backlog/.dispatch/ no existe en este worktree (.claude/worktrees/dispatch-b/.backlog/.dispatch no tiene archivos): el historial stream.jsonl que pide el AC #1 vive en el checkout principal, fuera de mi alcance. (c) el propio AC #2 exige explicitamente 'decision de la persona' sobre T-1.

Ningun AC queda marcado: no hay evidencia verificable de un run headless path:sdd de pieza unica terminado en PR, y la decision de T-1 no es mia. Se necesita al orquestador (sesion interactiva con acceso al checkout principal y al mecanismo de cola) para: elegir/crear y encolar la tarea Medium+frontier+sdd, esperar su cierre, leer su stream.jsonl, y decidir el AC #2 de T-1 (marcarlo con esa evidencia o reescribirlo segun la opcion B descrita en la tarea).

## Cierre (2026-09-09)

Evidencia del AC #1: T-29, tier:medium, lane:frontier, path:sdd, pieza unica. La creo y encolo el orquestador en sesion interactiva, porque este worker no puede crear tareas de nivel superior (el bloqueo estructural que quedo anotado arriba). Intento 1 sin bloqueos, 44 turnos, 29 min, 16.72 USD. En su stream.jsonl: change reject-null-elements-in-array-columns con proposal, design, spec y tasks; apply con TDD; dos revisiones independientes en contexto fresco, conformidad de spec y defectos, con 8 hallazgos aplicados; tests 8 -> 21; openspec validate --strict verde; PR #122 a main con CI verde. Fusionada a las 19:10 y movida a Done por el reconciliador a las 19:14, que borro tambien sus dos ramas.

AC #1 recompuesto. El enunciado original pedia judgment-day dentro del recorrido. El harness asigna judgment-day al tier Complex y una pasada de /code-review al tier Medium, asi que una pieza SDD Medium no lo ejecuta nunca. Medido en el run: cero llamadas a jd-judge-a y jd-judge-b. Observar judgment-day headless queda pendiente, corresponde al intento de cierre de un padre Complex (opcion B de T-8), y hoy no hay tarea abierta para ello.

AC #2: T-1 paso a Done el 2026-09-09 con su AC #2 recompuesto por decision de la persona, via (a).

DoD recortado a un solo item. Esta tarea fue una investigacion y no produjo codigo: sin diff, sin test que ejecutar y sin PR. Los tres items que exigian esas tres cosas se retiraron en vez de marcarlos en falso.

Rama task/T-11 borrada, local y remota, con permiso de la persona. Su unico commit, 2d6d49ac01fc282791ba82e859d2b7553117c2c4 (chore(t-11): wip dispatcher auto-save), tenia diff vacio contra main. Sin ese borrado el paso 3b habria revertido este Done a In Progress: la rama existia y gh no reportaba PR fusionada para ella, que mergedState lee como not-merged confirmado.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (needs-guidance)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: respuesta a Blocked
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-11/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 14:33
---
needs-guidance
I finished the investigation for T-11. Here is the result.

**status: needs-guidance**

I checked all 9 tasks with the `path:sdd` label. None match the profile the task needs: `tier:medium` + `lane:frontier` + `path:sdd` + single piece + a completed headless run. T-7 and T-27 are `tier:complex` and not started. T-4 is `tier:complex` and already split into T-4.2. T-8 and T-14 are `tier:medium` but `path:direct`, not `path:sdd`.

I found two blockers this worker cannot solve alone:

1. My only board tool creates subtasks under T-11. It cannot create or queue a new top-level task for the dispatcher.
2. The `.backlog/.dispatch/` folder, which holds the `stream.jsonl` evidence the task needs, does not exist in this worktree. It lives in the main checkout, outside my reach.

Also, AC #2 states in plain words that a person must decide the outcome for T-1. I cannot make that call.

I saved the plan and the full findings in the T-11 notes. I did not check any acceptance criterion, since no criterion has verifiable evidence yet. The orchestrator, in an interactive session with access to the main checkout and the queue, needs to pick or create the candidate task, queue it, wait for its run, and then decide the T-1 outcome.
Rama: task/T-11
Log: .backlog/.dispatch/T-11/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-09 16:32
---
Respondida la needs-guidance. El worker pedia que una persona eligiera o creara la tarea candidata. Ninguna de las 9 tareas path:sdd del tablero encaja: todas son tier:complex y una Complex se descompone en subtareas, que es exactamente lo que dejo el AC #2 de T-1 sin medir en T-6. Descartadas ademas T-19 (cambiar una Harness Rule es un artefacto arquitectonico: sin persona el worker acaba en needs-guidance, no en PR) y T-17 (su hipotesis 1 exige una consulta de solo lectura a la base de datos, capacidad que es T-9 y esta bloqueada). Creada y encolada el 2026-09-09 la tarea T-29, Rechazar los elementos nulos dentro de una columna array: tier:medium, lane:frontier, path:sdd, bc:framework, una sola pieza, rutas fuera de FORBIDDEN_PATHS y test command verificado ejecutando 8 tests en 2.02 s. Su run es la evidencia que piden el AC #1 de esta tarea y el AC #2 de T-1: stream.jsonl del intento y la PR resultante. Se mueve a To Do y no a Queued porque el bloqueo no era del trabajo sino del alcance del worker: no puede crear tareas de primer nivel ni leer .backlog/.dispatch desde su worktree, asi que un reintento headless reproduciria el mismo fallo. La cierra una persona cuando T-29 termine.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Flujo SDD headless de una sola pieza verificado con T-29: change OpenSpec, apply con TDD, dos revisiones en contexto fresco y PR #122 fusionada, sin persona salvo el merge. judgment-day no forma parte del recorrido de una pieza Medium, y observarlo headless queda pendiente para un cierre de padre Complex por opcion B. T-1 cerrada con su AC #2 recompuesto.
<!-- SECTION:FINAL_SUMMARY:END -->
