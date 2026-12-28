---
id: T-533
title: Catalyst funciona con Backlog.md 2.1.0
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-27T10:11:26Z'
updated_date: '2026-12-28T10:48:57Z'
field_updated_at:
  content: '2026-12-28T10:48:57.900Z'
  status: '2026-12-28T10:48:57.900Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:harness
dependencies: []
references:
  - https://github.com/MrLesk/Backlog.md/blob/v2.1.0/MIGRATING-TO-2.0.md
priority: medium
type: chore
ordinal: 405001
workflow_history:
  - at: '2026-12-28T10:32:16Z'
    checked: {ac: [4]}
  - at: '2026-12-28T10:48:57Z'
    from: In Progress
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: Catalyst fija Backlog.md 1.57.4 y no funciona con la versión 2. Quien actualice su `backlog` global convierte los datos sin aviso y deja al despachador sin poder leer las tareas.
Evidencia: 27-12-2026, copia del repositorio con Backlog.md 2.1.0 y T-532. Un solo `backlog task list` mueve 127 archivos y cambia `.backlog/config.yml` y `CLAUDE.md`. `task-view.ts` devuelve estado «Unknown», título nulo y 0 criterios, porque cambia el formato de `task view --plain`. `parseBoardTaskIds` ve 50 de 390 tareas, porque `task list --plain` se corta en 50.
Hecho cuando: Catalyst y las aplicaciones que genera funcionan con Backlog.md 2.1.0, con los datos convertidos, y cada programador sabe cuándo actualizar.

El grafo de dependencias propio (tarea `board:graph`, workflow y `pnpm backlog:graph`) se retira: `backlog task flow` muestra lo mismo sin guardar nada. Las dependencias las sigue declarando la IA al crear la tarea, o una persona.

Límites: nadie actualiza su `backlog` global antes de fusionar esta tarea. Guía oficial: https://github.com/MrLesk/Backlog.md/blob/v2.1.0/MIGRATING-TO-2.0.md

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- .claude/hooks/inject-prompt-context.ts
- .claude/skills/catalyst-backlog/
- .claude/commands/
- .github/workflows/backlog-graph.yml
- .github/workflows/scaffold-build-check.yml
- .github/workflows/cli-template-drift-check.yml
- scripts/packager/
- package.json
- openspec/changes/adopt-backlog-md-2/
- .backlog/
- CLAUDE.md
- packages/cli/src/generator/handlers/monorepo.handler.ts
- packages/cli/src/templates/
- packages/cli/test/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El despachador, el grafo y el hook que adjunta la tarea leen con la 2.1.0 el estado, el título, los responsables, los criterios y la definición de hecho; las pruebas usan salidas reales de esa versión
- [x] #2 El listado del tablero devuelve todas las tareas, también con más de 50
- [x] #3 Cada escritura del despachador (estado, responsable, notas, comentarios, criterios y cierre) se comprueba con el programa real 2.1.0
- [x] #4 Los datos de .backlog están convertidos en un commit propio, sin perder tareas, y las tareas archivadas que pasan a completed siguen siendo legibles
- [x] #5 El despachador exige Backlog.md 2.1 o posterior, dentro de la versión 2, al empezar cada pasada y al instalar el daemon, también en la plantilla del monorepo y en el espejo del packager; la CI no instala Backlog.md porque ningún workflow lo usa
- [x] #6 Con otra versión mayor de Backlog.md, el despachador se detiene con un aviso claro antes de tocar datos
- [x] #7 Una guía dice a cada programador y a cada aplicación ya generada cuándo y cómo actualizar el backlog global y sus datos
- [x] #8 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #9 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #10 El grafo propio desaparece del repositorio y de la plantilla; backlog task flow lo sustituye y catalyst new no necesita backlog instalado
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia (2026-12-28, rama task/T-533, cambio OpenSpec adopt-backlog-md-2):
- #1 y #2: 410 de 410 tareas de tres tableros reales se leen igual con la 2.1.0 (JSON) que con la 1.57.4; las capturas reales están en `scripts/backlog/__fixtures__/`.
- #3: estado, responsable, notas, comentarios, criterios, DoD, descripción y cierre con `--force` probados con el programa 2.1.0 en tableros de prueba.
- Además: una dependencia terminada que ya está en `completed/` deja de bloquear la tarea por «dependencia desconocida».
- #6: `board-cli.ts`; con la 1.57.4 real la pasada termina con aviso y sin tocar archivos.
- #7: «Updating Backlog.md» en `scripts/backlog/README.md`.
- #10: sin `graph.ts`, workflow, etiqueta ni tarea; `catalyst new` probado sin `backlog` en el PATH.

Pendiente:
- #4: convertir los datos en un commit propio justo antes de fusionar y regenerar la plantilla en la misma PR.
- #5: la CI ya no instala `backlog`, porque `catalyst new` no lo usa; la versión la exige `board-cli.ts`.
- #8, #9 y `/code-review high` sobre el diff final.

AC #8 (2026-12-28): `processes:validate`, `br:validate`, `hr:validate` y `manual:compile` en verde; `br:check --branch task/T-533` da 0 reglas afectadas. Sin cambios.

AC #9, pendiente del PR: preparada la rama local `docs/backlog-md-2` del proyecto de documentación (commit c45d7f9), con 4 páginas y 2 índices en español e inglés. Se publica después de fusionar esta tarea.

`/code-review high` sobre la rama: 3 hallazgos, los 3 reproducidos con la 2.1.0 y corregidos. (1) `catalyst upgrade` entregaba `backlog_data_version` y los datos 1.x quedaban sin convertir sin aviso. (2) El despachador no guardaba los documentos que la 2.1.0 nombra sin `doc-N`. (3) La skill usaba `doc create -t`, que ya no existe. Pruebas: backlog 1612, packager 617, hooks 223, CLI 5902, 0 fallos.

Criterio #5 reescrito (2026-12-28): pedía fijar la 2.1.0 en la CI, que ya no instala Backlog.md al retirarse el grafo. La versión la comprueba `board-cli.ts`, que también está en la plantilla.

PR #46 abierta en borrador (2026-12-28). Falta convertir los datos justo antes de fusionar.

AC #4 (2026-12-28): datos convertidos con la 2.1.0 en un commit propio y plantilla regenerada. 542 tareas antes y después, con el mismo título, estado y contenido; 127 terminadas pasan de archive/ a completed/ y se leen con `backlog task view`. Pruebas repetidas tras convertir: backlog 1612, packager 617, hooks 223, CLI 5902, 0 fallos.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #46
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-28T10:48:57Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
