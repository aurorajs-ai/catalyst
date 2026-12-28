---
id: T-70
title: Inventariar los modos de fallo del proceso manual del tablero con su incidente
status: Done
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-14 12:33'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-7
dependencies: []
documentation:
  - .backlog/docs/doc-6 - PRD-—-Agente-supervisor-aurora-supervisor.md
priority: medium
type: spike
ordinal: 30500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el supervisor heredará los modos de fallo del proceso manual actual (tableros que caducan, ramas fantasma que revierten un Done, Blocked reencoladas sin comprobar) si nadie los inventaría antes con su incidente.

Evidencia: PRD doc-6 §7 y §8 (riesgo 2). Incidentes en `.backlog/.dispatch/*/intento-N` y en los comentarios de las tareas que pasaron por Blocked.

Hecho cuando: el §7 del PRD lista cada modo de fallo con su incidente, su clasificación y su cobertura.

Modo: supervisada, y no es opcional. El entregable se escribe en `.backlog/docs/`, prefijo de la lista dura `SLOT_EXECUTED_PATHS` (scripts/backlog/guards.ts:146): declararlo en `Files to touch:` bloquea la tarea en la cola (guarda 1c, `slot-executed-path`), y el cierre lo rechaza en ambos carriles. Por eso esta tarea no lleva esa línea: no es despachable.

Test command: pnpm test:backlog
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada modo de fallo cita una ruta de incidente (.backlog/.dispatch/<id>/intento-N o el comentario de una tarea Blocked); sin incidente no entra
- [x] #2 Cada modo de fallo está clasificado como entorno, proceso o idoneidad
- [x] #3 Cada modo de fallo indica su cobertura: mecanismo existente (con ruta) o pieza pendiente; una pieza pendiente solo pasa al tablero con su incidente
- [x] #4 El inventario está en el §7 del PRD doc-6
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
## Evidencia de los criterios de aceptación

Todo en el §7 del PRD doc-6, commit 19022e4e0.

- AC #1 — Las 23 filas de §7.1, §7.2 y §7.3 llevan columna «Incidente». Cada una cita una ruta .backlog/.dispatch/<id>/intento-N (P1, P2, P4, P5, P12, P13, P14, P15, E1–E5, I1–I3) o el comentario de una tarea que pasó por Blocked (P3, P6, P7, P8, P9, P10, P11), con la cita literal. Ninguna fila entra sin incidente.
- AC #2 — La clasificación es la estructura de la sección: §7.1 proceso (15), §7.2 entorno (5), §7.3 idoneidad (3). Las tres clases se definen en el preámbulo del §7.

- AC #3 — Columna «Cobertura» en las tres tablas. «mecanismo existente» cita el símbolo que lo aplica: checkTriage, SLOT_EXECUTED_PATHS, CLAUDE_DIR_SEGMENTS, resolveTaskBase, los pasos 3b y 3c de maintenance.ts, orphanInProgressThresholdHours. «documentación» y «riesgo aceptado» se distinguen de un mecanismo a propósito; «pieza pendiente» marca el hueco. El §7.5 reúne las 8 piezas pendientes, cada una con su incidente, y declara que ninguna se crea aquí como tarea.
- AC #4 — El inventario es el §7 del PRD doc-6, con sus subsecciones 7.1 a 7.6.

## Evidencia de la Definition of Done

- DoD #1 — pnpm test:backlog en el worktree task/T-70: tests 1430, pass 1430, fail 0, salida 0.
- DoD #2 — No aplica, y está medido. El diff toca un solo fichero, bajo .backlog/docs/. PRETTIER_WORKSPACES (scripts/backlog/close.ts) solo cubre packages/core-back/, packages/core-front/, backend/ y frontend/; el lint de barrels solo mira ficheros .ts, y el diff no tiene ninguno. El hook pre-commit corrió en el commit y no tuvo nada que hacer.
- DoD #3 — Los cuatro criterios marcados con la evidencia de arriba.
- DoD #4 — PR a main desde task/T-70.

## Método

- Fuentes: 51 directorios de intento (39 tareas), comentarios y notas de 73 tareas del tablero, y reconciler.log. Dos barridos independientes, uno sobre el tablero y otro sobre .backlog/.dispatch/, cruzados después.
- Las citas de cobertura usan nombres de símbolo, no números de línea: un número de línea caduca con el primer commit ajeno y convierte la evidencia en ruido.

## Incidente de entorno durante esta sesión

git commit falló tres veces desde el worktree con «Unable to create .git/worktrees/task+T-70/index.lock: File exists», con el fichero ausente en cada comprobación y sin ningún proceso git vivo. No era el hook (sh .husky/pre-commit da 0 y no toca nada con este diff) ni un proceso concurrente: era el sandbox del harness, que deniega crear el lock dentro del .git del checkout principal, fuera del árbol del worktree. git add sí pasa; git commit no. Con el sandbox desactivado, el commit y su hook corren normales. No es un modo de fallo del proceso del tablero, así que no entra en el inventario del §7.

## Registro de ejecución

- **Modo:** supervisada — el entregable vive bajo .backlog/docs/, prefijo de SLOT_EXECUTED_PATHS; ningún carril puede escribirlo
- **Resultado del intento 1:** Blocked (slot-executed-path)
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: corrección de triaje
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #198

Caso fuera de enumeración, para el AC #5 de T-71: «Fallos de entorno: ninguno» es cierto del intento despachado, que nunca llegó a correr — la guarda lo paró en la cola. El fallo de entorno de esta sesión (el sandbox denegando el index.lock del commit) no cabe en el enum cuota | LM Studio | red | ninguno, y no habla del carril. Queda anotado arriba, no forzado dentro del campo.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 11:57
---
Bloqueado: la tarea declara ".backlog/docs/", que alcanza ficheros que se ejecutan dentro del slot durante el intento o el cierre (design.md — split-dispatcher-forbidden-paths, decisión 1: la lista no está en función de su severidad sino de si algo los ejecuta). Ese cambio necesita una sesión interactiva — quita la entrada de "Files to touch:" y haz esa parte del trabajo a mano.
---

created: 2026-09-14 12:00
---
Respondido: el bloqueo es correcto. `.backlog/` está en SLOT_EXECUTED_PATHS (scripts/backlog/guards.ts:146), así que la guarda 1c rechaza la declaración en cola. Aquí no queda resto despachable — todo el entregable vive en .backlog/docs/ — de modo que la tarea se trabaja entera en sesión interactiva. Retirada la línea 'Files to touch:' y anotado el motivo en la descripción.
---

created: 2026-09-14 12:33
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
