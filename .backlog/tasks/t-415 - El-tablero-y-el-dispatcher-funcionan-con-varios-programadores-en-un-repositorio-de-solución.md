---
id: T-415
title: >-
  El tablero y el dispatcher funcionan con varios programadores en un
  repositorio de solución
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-17T10:00:00Z'
updated_date: '2026-11-26T11:50:50Z'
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
- [x] #1 El dispatcher y el reconciliador solo leen para actuar y solo escriben las tareas con assignee igual al programador de la máquina; una tarea sin asignar nunca se despacha
- [x] #2 El dispatcher hace fetch antes de cada pasada y push de sus commits del tablero, con pull --rebase y reintento, medido con dos clones contra el mismo remoto
- [x] #3 Una tarea que depende de la de otro programador se lanza sola cuando el Done de la dependencia llega por fetch, medido con dos clones
- [x] #4 Una GitHub Action genera el grafo (pnpm backlog:graph --write) en cada push a main que cambia .backlog/tasks/**, sin bucle ni ejecuciones simultáneas; el reconciliador local ya no escribe el grafo
- [x] #5 catalyst new crea la tarea board:graph y la Action del grafo en el proyecto nuevo
- [x] #6 Decidido cómo conviven los push directos a main (dispatchers y Action) con la branch protection del repositorio de solución
- [x] #7 Procesos y reglas de negocio de harness revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #9 Un daemon del dispatcher por repositorio en la misma máquina: agente de launchd con etiqueta y WorkingDirectory propios por proyecto, y convivencia de N daemons medida (traído del criterio 4 de T-414)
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
Clasificación de BC del responsable (2026-11-17), detalle en T-414: monorepo, harness, BC de framework, BC de solución de framework (distribuible, hoy business-partner-portal, se desarrolla en catalyst) y BC de solución de cliente (repositorio propio). Los repositorios de solución de esta tarea son los de solución de cliente.

Evidencia de los criterios (2026-11-26, rama task/T-415, cambio openspec multi-developer-board-dispatch):
- #1 Selección y pasos 3/3b/3c/5 filtrados por assignee (entry.ts runOnce + isOwnedBy, maintenance.ts); admisión en cola bloquea sin responsable, con dos o fuera del roster (checkQueueAdmission); entry.test.ts y maintenance.test.ts.
- #2 board-sync.ts (commit, fetch, rebase, push, 3 intentos) medido con dos clones: evidence/measurements-9.md sección 9.1, incluida la carrera forzada (fix 6fd9812fa).
- #3 Medido en evidence/measurements-9.md sección 9.2: el Done de A llega por fetch y la tarea de B sale de Queued sin edición manual. Una espera por dependencia ya no bloquea la cola (5cf11083f).
- #4 .github/workflows/backlog-graph.yml (GITHUB_TOKEN sin bucle, concurrency sin cancelar, backlog.md@1.57.4, solo el fichero del holder); paso 5b eliminado. La ejecución real en GitHub se mide tras el merge (tarea 9.4).
- #5 catalyst new crea la tarea board:graph y copia el workflow: evidence/scaffold-7.4.md; new-monorepo-graph-holder.test.ts.
- #6 Sin branch protection en main de los repositorios de solución: PR para código impuesta por el harness, push directo para el tablero; README sección de la decisión.
- #7 sin cambios (processes:validate OK, br:check 0 reglas impactadas).
- #8 actualizada https://github.com/aurorajs-ai/docs/pull/20 (incluye la guía de incorporación).
- #9 pnpm backlog:daemon (daemon.ts, etiqueta dev.aurora.backlog-dispatch.<slug>), N daemons medidos en evidence/measurements-9.md sección 9.3.
Verificación: judgment-day APPROVED (A1, B1, B3 corregidos; B2 mantenido por decisión del responsable), /code-review high sin hallazgos aplicables, /security-review sin hallazgos. Tests: test:backlog 1682/0, test:packager 514/0, cli:test 5227 passing.

PR: https://github.com/aurorajs-ai/catalyst/pull/785 (docs: https://github.com/aurorajs-ai/docs/pull/20).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #785

Cierre 2026-11-26: tareas 2.3, 8.4 y 9.4 medidas tras el merge (runs 45809480297 y 45810244955; holder fe0be67f1 sin nueva ejecución). Cambio archivado como openspec/changes/archive/2026-11-26-multi-developer-board-dispatch (specs aplicadas) en https://github.com/aurorajs-ai/catalyst/pull/788. business-rules:promote: sin cambios (la propuesta no declara reglas). Docs: https://github.com/aurorajs-ai/docs/pull/20.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-26T11:20:52Z

---

PR mergeado: tarea completada.

---

created: 2026-11-26T11:45:55Z

---

Done escrito a mano revertido a In Progress: la rama task/T-415 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-11-26T11:50:50Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
