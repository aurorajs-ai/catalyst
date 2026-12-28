---
id: T-534
title: Las decisiones del equipo se tienen en cuenta al crear tareas
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-27T10:46:08Z'
updated_date: '2026-12-28T21:29:35Z'
field_updated_at:
  status: '2026-12-28T20:56:06.852Z'
  assignee: '2026-12-28T15:35:02.467Z'
  labels: '2026-12-28T11:41:15.377Z'
  content: '2026-12-28T21:29:35.468Z'
labels:
  - tier:medium
  - path:sdd
  - mode:supervised
  - bc:harness
dependencies:
  - T-533
  - T-535
references:
  - openspec/changes/archive/2026-12-28-apply-team-decisions-to-tasks
  - https://github.com/aurorajs-ai/catalyst/pull/49
  - https://github.com/aurorajs-ai/docs/pull/73
priority: medium
type: enhancement
ordinal: 406001
workflow_history:
  - at: '2026-12-28T15:35:02Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T15:45:37Z'
    from: In Progress
    status: To Do
  - at: '2026-12-28T15:45:37Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T15:47:38Z'
    from: In Progress
    status: To Do
  - at: '2026-12-28T15:47:38Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T16:36:45Z'
    from: In Progress
    status: To Do
  - at: '2026-12-28T16:36:45Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T16:47:51Z'
    checked: {ac: [1, 2, 3, 4, 5, 7, 8]}
  - at: '2026-12-28T18:15:04Z'
    checked: {dod: [1, 2, 4]}
  - at: '2026-12-28T20:56:06Z'
    from: In Progress
    status: Done
  - at: '2026-12-28T21:29:35Z'
    checked: {ac: [6], dod: [3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al crear una tarea, la IA no consulta lo que el equipo ya acordó. Vuelve a preguntar lo mismo, y el motivo de una regla de negocio se queda en una conversación.
Evidencia: petición del propietario, 27-12-2026. `catalyst-backlog` no menciona las decisiones de Backlog.md. La sincronización del tablero excluye `.backlog/decisions/` (`isBoardManagedBacklogPath`, `scripts/backlog/dispatch.ts`), así que una decisión no llegaría al resto del equipo.
Hecho cuando: al preparar una tarea, la IA busca las decisiones relacionadas y las enlaza, y una respuesta que vale para más tareas puede convertirse en decisión con el sí de una persona.

Reparto: la decisión recoge lo que se acuerda antes de construir, por qué, y vale para más de una tarea; la elección de una sola tarea se queda en sus preguntas (T-535); la regla de negocio, lo que el código ya cumple; la regla de harness, cómo se escribe el código; OpenSpec, el diseño de un cambio. El catálogo de reglas no cambia de formato.

Test command: pnpm test:backlog

Files to touch:
- CLAUDE.md
- .claude/skills/catalyst-backlog/
- .claude/skills/catalyst-business-rules-guard/
- .claude/skills/catalyst-harness-rules-guard/
- .claude/commands/task.md
- .claude/commands/business-rules/promote.md
- docs/business-rules/README.md
- docs/harness-rules/README.md
- scripts/backlog/
- openspec/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Al crear una tarea, la IA busca decisiones aceptadas relacionadas antes de preguntar, y las enlaza en la tarea
- [x] #2 Una respuesta que vale para más tareas se propone como decisión; solo se acepta con el sí de una persona, y una ejecución despachada solo la deja propuesta
- [x] #3 Cuando una regla de negocio nace de una decisión, la cita como origen
- [x] #4 Una sesión real comprueba que la IA no vuelve a preguntar algo ya decidido
- [x] #5 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #7 Una decisión creada en el checkout principal llega a otro clon con la sincronización del tablero
- [x] #8 La documentación dice qué responsabilidad tiene una decisión, una regla de negocio y una regla de harness, y cómo elegir entre ellas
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
### Evidencia de los criterios (28-12-2026)

- #1 y #4: seis sesiones reales de Claude en clones desechables. Sin el cambio, la petición del CSV preguntó la moneda aunque una decisión aceptada la fijaba. Con el cambio, las cinco sesiones (crear tarea ×2, «Trabajemos T-nn», petición ambigua, `/openspec-explore`) leyeron las decisiones antes de preguntar y ninguna preguntó la moneda; la tarea creada quedó enlazada.
- #2: skill `catalyst-backlog`, sección 15.2, y `worker-addendum.md`. `promote-answer` crea la decisión como propuesta; aceptarla es otro comando, que pide el sí de una persona. El worker no tiene acceso al CLI: solo la sugiere en su pregunta.
- #3: `format.md`, `workflow.md` y `/business-rules:promote` piden la decisión en `Origen`; `pnpm br:validate` acepta una regla que la cita.
- #5: sin cambios. `harness` no tiene `processes.yaml` ni reglas de negocio propias; `processes:validate` y `br:check` en verde.
- #7: dos clones y un remoto local: una decisión nueva y su aceptación llegaron al segundo clon con la sincronización del tablero.
- #8: `docs/business-rules/README.md`, «Decisión, regla de negocio o regla de harness», enlazada desde `docs/harness-rules/README.md` y las tres skills.
- #6: pendiente hasta después de fusionar la PR.

Precisión sobre #1 y #4: otras dos sesiones sin el cambio, con la petición del correo mensual, sí encontraron la decisión, porque su texto salió al buscar en el repositorio. Sin el cambio el acierto depende de que coincidan las palabras.

Prettier no se aplica a este cambio: ningún fichero está en las carpetas que formatea el proyecto (`PRETTIER_WORKSPACES`, `scripts/backlog/close.ts`). `hr:lint-barrels` no avisa de nada en los ficheros tocados. Reglas de negocio tras el archivo: sin cambios.

## Registro de ejecución

- **Modo:** supervisada — toca `CLAUDE.md`, `.claude/` y `scripts/backlog/`, que el despachador no puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #49

- #6 (tras la fusión de la PR #49): actualizada, PR de docs aurorajs-ai/docs#73. Queda abierta hasta la próxima versión del CLI, como #71 y #72, porque la 9.0.0 no incluye este cambio.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-28T15:45:37Z

---

28-12-2026: el propietario aprueba el diseño y amplía el alcance. Entran la sincronización de .backlog/decisions/, los comandos /task y /business-rules:promote, y la separación entre decisión, regla de negocio y regla de harness en la documentación. El comando de test pasa a pnpm test:backlog porque test:packager no prueba la sincronización.

---

created: 2026-12-28T16:36:45Z

---

28-12-2026: el propietario aprueba incluir CLAUDE.md (una frase en el Task Gate y otra en el Intent Gate) para que «trabajemos T-nn» y las peticiones ambiguas lean las decisiones.

---

created: 2026-12-28T20:56:06Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
