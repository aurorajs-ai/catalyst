---
id: T-534
title: Las decisiones del equipo se tienen en cuenta al crear tareas
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-27T10:46:08Z'
updated_date: '2026-12-28T16:36:45Z'
field_updated_at:
  status: '2026-12-28T16:36:45.625Z'
  assignee: '2026-12-28T15:35:02.467Z'
  labels: '2026-12-28T11:41:15.377Z'
  content: '2026-12-28T16:36:45.625Z'
labels:
  - tier:medium
  - path:sdd
  - mode:supervised
  - bc:harness
dependencies:
  - T-533
  - T-535
references:
  - openspec/changes/apply-team-decisions-to-tasks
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
- [ ] #1 Al crear una tarea, la IA busca decisiones aceptadas relacionadas antes de preguntar, y las enlaza en la tarea
- [ ] #2 Una respuesta que vale para más tareas se propone como decisión; solo se acepta con el sí de una persona, y una ejecución despachada solo la deja propuesta
- [ ] #3 Cuando una regla de negocio nace de una decisión, la cita como origen
- [ ] #4 Una sesión real comprueba que la IA no vuelve a preguntar algo ya decidido
- [ ] #5 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #7 Una decisión creada en el checkout principal llega a otro clon con la sincronización del tablero
- [ ] #8 La documentación dice qué responsabilidad tiene una decisión, una regla de negocio y una regla de harness, y cómo elegir entre ellas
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
created: 2026-12-28T15:45:37Z

---

28-12-2026: el propietario aprueba el diseño y amplía el alcance. Entran la sincronización de .backlog/decisions/, los comandos /task y /business-rules:promote, y la separación entre decisión, regla de negocio y regla de harness en la documentación. El comando de test pasa a pnpm test:backlog porque test:packager no prueba la sincronización.

---

created: 2026-12-28T16:36:45Z

---

28-12-2026: el propietario aprueba incluir CLAUDE.md (una frase en el Task Gate y otra en el Intent Gate) para que «trabajemos T-nn» y las peticiones ambiguas lean las decisiones.

---
<!-- COMMENTS:END -->
