---
id: T-448
title: >-
  El modelo del asistente sabe qué pantalla está abierta cuando la pregunta la
  señala sin nombrarla
status: In Progress
assignee: []
created_date: '2026-11-24T12:32:00Z'
updated_date: '2026-11-24T15:11:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
milestone: m-30
dependencies:
  - T-447
references:
  - T-447
priority: low
type: bug
ordinal: 322001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: con 10 secciones (el límite de producción), el modelo recibe secciones de la pantalla abierta mezcladas con otras y nada le dice cuál está abierta. Ante «¿Qué se hace aquí?» o «¿Cómo creo uno?» declara NOT_FOUND o cita las secciones generales de formularios. ToolsAssistantModelInput solo trae screen cuando la pantalla publica contexto, y la batería envía screen: null.

Evidencia: dos ejecuciones reales del 2026-11-24 en T-447 (results/assistant-contract-2026-11-24T12-22-54.779Z.json y 12-27-21.440Z.json, git-ignored). Recuperación 100 %; here-what-country (NOT_FOUND) y here-create-role (PARTIAL, cita general.03-formularios.*) fallan en las dos con 10 candidatos y pasan con 5. Validación 15/17.

Hecho cuando: el modelo sabe qué pantalla está abierta en toda pregunta con ruta, y here-what-country y here-create-role pasan en dos ejecuciones reales con 10 candidatos.

Test command: pnpm --filter aurora-back test src/@app/tools/assistant-usage/

Files to touch:
- backend/src/@app/tools/assistant-usage/
- backend/src/@api/tools/assistant-usage/
- frontend/src/app/domains/admin/apps/tools/assistant/
- backend/test/assistant-contract/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El modelo recibe qué pantalla está abierta en toda pregunta enviada con ruta, aunque la pantalla no publique contexto, con un test que falla sin el cambio
- [ ] #2 Sin ruta, la entrada del modelo no cambia
- [ ] #3 Dos ejecuciones reales de la batería con 10 candidatos pasan here-what-country y here-create-role, y la validación no baja de 15/17
- [ ] #4 El README de la batería quita la nota de los fallos de generación de los here-*
- [ ] #5 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
