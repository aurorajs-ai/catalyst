---
id: T-534
title: Las decisiones del equipo se tienen en cuenta al crear tareas
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-27T10:46:08Z'
updated_date: '2026-12-28T15:35:02Z'
field_updated_at:
  labels: '2026-12-28T11:41:15.377Z'
  status: '2026-12-28T15:35:02.467Z'
  assignee: '2026-12-28T15:35:02.467Z'
labels:
  - tier:medium
  - path:sdd
  - mode:supervised
  - bc:harness
dependencies:
  - T-533
  - T-535
priority: medium
type: enhancement
ordinal: 406001
workflow_history:
  - at: '2026-12-28T15:35:02Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al crear una tarea, la IA no consulta lo que el equipo ya acordó. Vuelve a preguntar lo mismo, y el motivo de una regla de negocio se queda en una conversación.
Evidencia: petición del propietario, 27-12-2026. `catalyst-backlog` no menciona las decisiones de Backlog.md y `.backlog/decisions/` no existe.
Hecho cuando: al preparar una tarea, la IA busca las decisiones relacionadas y las enlaza, y una respuesta que vale para más tareas puede convertirse en decisión con el sí de una persona.

Reparto: la decisión recoge lo que se acuerda antes de construir, por qué, y vale para más de una tarea; la elección de una sola tarea se queda en sus preguntas (T-535); la regla de negocio, lo que el código ya cumple; OpenSpec, el diseño de un cambio. El catálogo de reglas no cambia de formato.

Test command: pnpm test:packager

Files to touch:
- .claude/skills/catalyst-backlog/
- .claude/skills/catalyst-business-rules-guard/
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
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
