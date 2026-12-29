---
id: T-538
title: Dos programadores pueden crear tareas a la vez sin repetir el número
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-28T11:52:46Z'
updated_date: '2026-12-29T00:12:06Z'
field_updated_at:
  content: '2026-12-28T12:20:01.538Z'
  status: '2026-12-29T00:12:06.668Z'
  assignee: '2026-12-29T00:12:06.668Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:harness
milestone: m-33
dependencies:
  - T-536
references:
  - T-415
  - https://github.com/MrLesk/Backlog.md/issues/711
priority: medium
type: feature
ordinal: 409001
workflow_history:
  - at: '2026-12-28T11:52:46Z'
    status: To Do
  - at: '2026-12-29T00:12:06Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: dos programadores que crean una tarea a la vez reciben el mismo número. Git no lo detecta, porque los ficheros tienen nombres distintos, y el duplicado llega a `main`.
Evidencia: reproducido el 28-12-2026 con Backlog.md 2.1.0 y dos clones. `backlog task list --json` termina con código 1 y `loadBoard` devuelve un tablero vacío. El 18-09-2026 unos duplicados de otro origen ya dejaron parado el despachador (commit 99d4eba985). `backlog doctor --fix` puede renumerar la tarea ya publicada y no corrige sus dependencias. El autor de Backlog.md descartó los identificadores sin choques (https://github.com/MrLesk/Backlog.md/issues/711).
Hecho cuando: `pnpm backlog:create` crea la tarea y la publica en `main` al momento, y el número que muestra ya es definitivo.

Diseño acordado con el propietario (28-12-2026): pull de `main`, crear, commit solo de ese fichero y push. Si el push se rechaza porque otro publicó antes, deshace su commit, borra el fichero y repite desde el pull. No renumera ni usa marcas de tiempo: decide el orden de llegada al remoto. Las creaciones van de una en una con el cerrojo del despachador. El despachador sigue sincronizando los cambios posteriores.
Fuera de alcance: tareas creadas a mano (navegador o `backlog task create`) y números de milestones, documentos y decisiones.
Artefactos nuevos permitidos: el script `backlog:create` y su módulo en `scripts/backlog/`.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- package.json
- .claude/skills/catalyst-backlog/
- openspec/changes/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pnpm backlog:create acepta los mismos campos que backlog task create, publica la tarea en main y muestra su número definitivo
- [ ] #2 Si el push se rechaza porque otro publicó antes, la tarea se crea de nuevo sobre el main actualizado; medido con dos clones que crean a la vez, sin números repetidos ni tareas perdidas
- [ ] #3 Sin red, sin permisos o con los reintentos agotados, el comando termina con error, dice que la tarea no se ha creado y no deja fichero ni commit
- [ ] #4 Varias creaciones simultáneas en la misma máquina, o a la vez que una pasada del despachador, esperan su turno y terminan todas
- [ ] #5 Lanzado desde un worktree, el comando crea la tarea en el checkout principal
- [ ] #6 Las subtareas que crea un worker con worker-edit.ts se publican con el mismo mecanismo
- [ ] #7 La skill catalyst-backlog indica a la IA que cree siempre las tareas con pnpm backlog:create, y catalyst new entrega el comando en los proyectos nuevos
- [ ] #8 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #9 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #10 La skill catalyst-backlog indica a la IA que no edite una tarea asignada a otro programador, tampoco con un comentario: dice a la persona qué debe comunicar al responsable. La sección 4.1, que hoy pide comentar en la tarea en cola o en curso, sigue esa regla
- [ ] #11 La skill catalyst-backlog indica a la IA cómo asignar al crear: si la persona dice para quién es la tarea, la crea ya asignada (-a @<id> de .backlog/team.yaml); si no lo dice, la deja sin asignar para la daily y no pregunta
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-28T11:53:05Z

---

Depende de T-536 porque su rama ya cambia scripts/backlog/worker-edit.ts y la skill catalyst-backlog, los mismos ficheros. Caso real visto al crear esta tarea: T-537 se creó dentro del worktree de T-536 y solo existe en esa rama, así que otro clon podría repetir ese número hasta que se fusione.

---
<!-- COMMENTS:END -->
