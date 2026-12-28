---
id: T-52
title: El tablero cierra sola una tarea interactiva y registra la URL de su PR
status: Done
assignee: []
created_date: '2026-09-10 15:51'
updated_date: '2026-09-10 17:25'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-15
  - T-51
priority: high
type: enhancement
ordinal: 28500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Dos cambios que sirven al mismo fin: que el tablero sea la fuente de la verdad sobre el estado real de una tarea, sin que nadie tenga que acordarse de nada.

## Parte 1 — la rama de una tarea interactiva se llama `task/T-nn`

Una tarea trabajada en sesión interactiva no se cierra sola: el barrido deduce `task/<id>` (`maintenance.ts:387`, `branchFor`) y pregunta a `gh` por esa rama, pero la Worktree Gate manda nombrarla por scope de conventional commit (`CLAUDE.md:119`), así que la consulta no encuentra nada y la tarea se queda en `In Progress` para siempre.

Medido 2026-09-10, mismo día y mismo tablero:

| Tarea | Rama de su PR | Cerró sola |
| --- | --- | --- |
| T-51 | `task/T-51` | Sí, 2 minutos tras fusionar |
| T-15 | `fix/parent-branch-resolution` | No, un día en `In Progress` |
| T-44, T-48, T-50 | `fix/…`, `chore/…` | No, movidas a mano |

La única diferencia es el nombre de la rama.

**El cambio:** si la tarea existe en el tablero, su rama es `task/T-nn`, la trabaje un worker o una persona. Sin tarea —un Minor, que no crea ninguna— no hay nada que cerrar, y el nombre convencional sigue siendo el correcto. El significado sigue estando en el título de la PR; la rama apunta a la tarea por su identificador.

**Por qué esto en vez de enseñar al barrido a leer `Branch:`.** Retira maquinaria en lugar de añadirla. Es el camino 3 que la propia T-15 enumeró y aparcó por necesitar consentimiento explícito; el consentimiento se dio el 2026-09-10 con las dos verificaciones de abajo sobre la mesa. Cero código nuevo: el mecanismo que cerró T-51 ya funciona.

**Conflicto 1, colisión con un reintento: no existe.** `readCheckedOutBranches` (`dispatch.ts:1718`) corre `git worktree list --porcelain` desde la raíz, que lista TODOS los worktrees del repo — el principal y los de la Worktree Gate incluidos. Una rama viva en cualquiera produce `branch-in-use` y la tarea se queda en `Queued`, sin pisar el trabajo.

**Conflicto 2, borrado de rama al cerrar: inofensivo.** Solo ocurre tras fusionar la PR, y `cleanupBranchOnDone` (`maintenance.ts:653`) se niega si la rama lleva commits no alcanzables desde su base, con `true` por defecto si no puede comprobarlo. El borrado local es `git branch -D` en un `try/catch` vacío, y git rechaza borrar una rama checkouteada en otro worktree.

**`Branch:` se RETIRA, no se conserva.** Medido 2026-09-10: CERO tareas la declaran, ni en el tablero activo ni en el archivo. No hay compatibilidad que preservar, y con `task/T-nn` universal el mecanismo pierde su caso de uso: la deducción acierta siempre. Se va entero — `parseDeclaredBranch` (`task-view.ts:423`), el campo `Task.declaredBranch` (`types.ts:118`), su consulta en `taskBaseBranch` (`guards.ts:525`, que queda en `task/<parentId>` a secas), el mensaje del guard 4b que pide declararla (`guards.ts:1163`) y la convención documentada en el skill. `branchFor` (`maintenance.ts:387`) NO se toca: ya deduce `task/<id>` y con esta convención acierta siempre.

## Parte 2 — el cierre registra la URL de su PR en la tarea

Hoy el cierre lanza una notificación del sistema al abrir la PR (`dispatch.ts:1294`, `T-nn: PR abierta`) y no registra nada. El aviso se evapora: si no estabas delante, no queda rastro de dónde está la PR, y el tablero no distingue "el worker sigue trabajando" de "terminó y te espera".

**El cambio:** al abrir la PR, el cierre escribe un comentario en la tarea con su URL. Persistente, consultable con `backlog task view`, y visible tanto si el cierre es automático como si no.

**El congelado de alcance lo permite.** Desde `Queued` en adelante quedan congelados título, descripción, criterios, DoD, etiquetas, padre y dependencias; siguen abiertos los comentarios, las notas, el plan y el estado. Un comentario es exactamente lo que la regla deja escribir a un intento en curso.

**El canal ya existe.** `realBacklog` (`dispatch.ts:632`) escribe con `BACKLOG_DISPATCH_ACTIVE='1'` y reintento sobre el lock por tarea que Backlog.md mantiene. Usa ese camino, no una invocación cruda de la CLI.

Reutiliza también la misma URL que hoy va al cuerpo del aviso, en vez de volver a consultarla: es la salida de `gh pr create`, y ya se captura.

## No es despachable

Edita `CLAUDE.md` (lista dura por basename, guard 1c) y `.claude/skills/` (guard 1d, T-44). Sesión interactiva por diseño.

Test command: pnpm test:backlog

Files to touch:
- CLAUDE.md
- .claude/skills/catalyst-backlog/SKILL.md
- scripts/backlog/guards.ts
- scripts/backlog/task-view.ts
- scripts/backlog/types.ts
- scripts/backlog/README.md
- scripts/backlog/dispatch.ts
- scripts/backlog/dispatch.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La Worktree Gate del CLAUDE.md manda task/T-nn cuando la tarea existe en el tablero, y nombre convencional cuando no hay tarea
- [x] #2 La convencion Branch: queda retirada por completo: parser, campo de Task, su consulta en taskBaseBranch, el mensaje del guard 4b y su documentacion en el skill
- [x] #3 branchFor sigue deduciendo task/id, sin cambios
- [x] #4 Al abrir la PR, el cierre escribe un comentario en la tarea con su URL, por el canal de escritura del despachador
- [x] #5 El comentario se escribe tambien cuando el cierre reutiliza una PR existente, no solo cuando la crea
- [x] #6 Un test cubre que el comentario lleva la URL y que se escribe en los dos casos, creada y reutilizada
- [x] #7 Los tests que cubren la resolucion de rama base de una subtarea siguen pasando tras retirar Branch:
- [x] #8 El README del despachador registra las dos cosas, con la medicion de las ramas que lo demuestra
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-10 15:59
---
Bloqueado: la tarea declara "CLAUDE.md", que alcanza ficheros que se ejecutan dentro del slot durante el intento o el cierre (design.md — split-dispatcher-forbidden-paths, decisión 1: la lista no está en función de su severidad sino de si algo los ejecuta). Ese cambio necesita una sesión interactiva — quita la entrada de "Files to touch:" y haz esa parte del trabajo a mano.
---

author: orchestrator
created: 2026-09-10 17:01
---
Evidencia de los ocho criterios, verificada en la rama task/T-52. AC1: CLAUDE.md:119, parrafo propio que ata la regla a si existe tarea, no a la respuesta de la Worktree Gate. AC2: cero ocurrencias de declaredBranch en scripts/backlog; parser, campo, consulta, mensaje del guard 4b y documentacion del skill retirados. AC3: maintenance.ts:387 sigue siendo task/ mas el id, diff vacio. AC4 y AC5: recordPrUrl en dispatch.ts:1334 (creada) y :1307 (reutilizada), via realBacklog con el centinela BACKLOG_DISPATCH_ACTIVE. AC6: dos tests en dispatch.test.ts, uno por camino, que afirman la URL, el env del centinela y el cwd del checkout principal. AC7: 17 referencias a taskBaseBranch/resolveTaskBase siguen cubiertas en guards.test.ts, y el guard 4b sigue bloqueando y nombrando la rama intentada. AC8: README.md:934, seccion nueva con la tabla de medicion T-51/T-15/T-44/T-48/T-50. Suite en 1303/1303. Tres mutaciones comprobadas por el orquestador: relanzar el fallo del comentario deja 2 tests en rojo, quitar parentId de prepareSlot deja 1, y escribir con el cwd del slot deja 2. Corregido ademas un comentario superviviente en guards.ts:1164 que narraba el estado anterior en vez del presente.
---

created: 2026-09-10 17:25
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
