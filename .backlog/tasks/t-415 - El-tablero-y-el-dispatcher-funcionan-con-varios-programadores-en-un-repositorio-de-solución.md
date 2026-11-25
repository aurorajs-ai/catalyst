---
id: T-415
title: >-
  El tablero y el dispatcher funcionan con varios programadores en un
  repositorio de solución
status: In Progress
assignee: []
created_date: '2026-11-17T10:00:00Z'
updated_date: '2026-11-25T10:52:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:harness
milestone: m-33
dependencies: []
priority: medium
type: feature
ordinal: 287001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el harness del tablero supone un solo programador y una sola máquina. Los repositorios de solución (T-414) los trabajarán de 2 a 3 programadores, y el diseño debe valer igual para N. catalyst sigue con un solo programador.

Evidencia medida (2026-11-17):
- El dispatcher no lee `assignee`; las 283 tareas de catalyst lo tienen vacío. Su bloqueo es un fichero local (`.backlog/.dispatch/slots.lock`): dos daemons pueden tomar la misma tarea `Queued`.
- El reconciliador (`runMaintenance`) escribe sobre tareas de cualquier programador: paso 3 (PR fusionada → Done) recorre todas las tareas, paso 5 recalcula todas las tareas padre, paso 5b reescribe T-112 (grafo; 757 commits).
- El reconciliador hace commit en el `main` local y no hace `push` (hoy `main` local va un commit `sync board state` por delante de `origin`).
- Guard 3 (`guards.ts:1258`) desbloquea por el `status` de cada dependencia, no por el grafo: una dependencia sin terminar es una espera que se reevalúa en cada pasada.
- `pnpm backlog:graph` solo muestra; escribe T-112 solo con `--write`. Con cero tareas `board:graph`, no crea ninguna (`decideGraphWrite`). El scaffold no trae esa tarea.
- El CLI `backlog.md` (1.55.3) es una instalación global, no una dependencia del proyecto.

Diseño acordado con el responsable:
1. Una tarea, un programador: el dispatcher (reconciliador incluido) solo actúa sobre las tareas con `assignee` = programador de esa máquina. Nunca toma una tarea sin asignar.
2. El dispatcher hace `fetch` antes de cada pasada y `push` (con `pull --rebase` y reintento) de sus commits del tablero. Cada fichero de tarea tiene un solo escritor.
3. Dependencias entre programadores: el programador avisa al asignado de la dependencia (comunicación humana, sin código); cuando su `Done` llega por `fetch`, el guard 3 lanza la tarea que esperaba.
4. El grafo pasa a CI: una GitHub Action en cada `push` a `main` que cambia `.backlog/tasks/**` ejecuta `pnpm backlog:graph --write` y hace commit + `push` de la tarea `board:graph`. Requisitos: `backlog.md` con versión fija, checkout completo del tablero, Node 26 con pnpm vía npm, grupo de `concurrency`, `pull --rebase` + reintento. El reconciliador local deja de ejecutar el paso 5b.
5. `catalyst new` crea la tarea `board:graph` del proyecto nuevo.

Sin medir: si `remote_operations: true` necesita `fetch-depth: 0` o credenciales en CI; si un `push` hecho con `GITHUB_TOKEN` evita relanzar la Action; cómo se combina el `push` directo a `main` con branch protection.

Relacionada: T-414 (criterio 4, agente de launchd con etiqueta y WorkingDirectory propios por proyecto).

Test command: pnpm test:backlog
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El dispatcher y el reconciliador solo leen para actuar y solo escriben las tareas con assignee igual al programador de la máquina; una tarea sin asignar nunca se despacha
- [ ] #2 El dispatcher hace fetch antes de cada pasada y push de sus commits del tablero, con pull --rebase y reintento, medido con dos clones contra el mismo remoto
- [ ] #3 Una tarea que depende de la de otro programador se lanza sola cuando el Done de la dependencia llega por fetch, medido con dos clones
- [ ] #4 Una GitHub Action genera el grafo (pnpm backlog:graph --write) en cada push a main que cambia .backlog/tasks/**, sin bucle ni ejecuciones simultáneas; el reconciliador local ya no escribe el grafo
- [ ] #5 catalyst new crea la tarea board:graph y la Action del grafo en el proyecto nuevo
- [ ] #6 Decidido cómo conviven los push directos a main (dispatchers y Action) con la branch protection del repositorio de solución
- [ ] #7 Procesos y reglas de negocio de harness revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #9 Un daemon del dispatcher por repositorio en la misma máquina: agente de launchd con etiqueta y WorkingDirectory propios por proyecto, y convivencia de N daemons medida (traído del criterio 4 de T-414)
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
Clasificación de BC del responsable (2026-11-17), detalle en T-414: monorepo, harness, BC de framework, BC de solución de framework (distribuible, hoy business-partner-portal, se desarrolla en catalyst) y BC de solución de cliente (repositorio propio). Los repositorios de solución de esta tarea son los de solución de cliente.
<!-- SECTION:NOTES:END -->
