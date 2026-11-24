---
id: T-447
title: >-
  La búsqueda del manual envía las secciones de la pantalla actual aunque la
  pregunta no la nombre
status: In Progress
assignee: []
created_date: '2026-11-24T12:02:00Z'
updated_date: '2026-11-24T12:11:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
milestone: m-30
dependencies:
  - T-446
references:
  - T-446
priority: low
type: bug
ordinal: 321001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cuando el usuario pregunta desde una pantalla sin nombrarla («¿Cómo borro uno?», «¿Qué se hace aquí?»), la búsqueda del manual no envía las secciones de esa pantalla. La ruta solo reordena los aciertos léxicos (openScreenFirst en manual-search.handler.ts): una sección de la pantalla que no comparte palabras con la pregunta nunca llega al modelo. El modelo cita entonces otra pantalla o declara NOT_FOUND.

Evidencia: ejecución real del 2026-11-24 en T-446 (results/assistant-contract-2026-11-24T11-58-51.465Z.json, git-ignored). here-delete-tenant: iam.tenant.editar-o-eliminar-un-tenant no se envía y el modelo cita iam.account.eliminar-una-cuenta. here-what-country: common.country.intro no se envía y el modelo declara NOT_FOUND. Las dos fallan en la capa retrieval.

Hecho cuando: con ruta, la búsqueda envía al modelo las secciones de la pantalla actual aunque la pregunta no comparta palabras con ellas, y here-delete-tenant y here-what-country pasan en una ejecución real.

Test command: pnpm --filter aurora-back test src/@aurora/modules/manual/application/manual-search.handler.spec.ts

Files to touch:
- backend/src/@aurora/modules/manual/application/manual-search.handler.ts
- backend/test/assistant-contract/README.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con ruta, la búsqueda envía al menos una sección de la pantalla actual aunque ningún término de la pregunta coincida con ella, con un test que falla sin el cambio
- [ ] #2 Sin ruta, el orden de la búsqueda no cambia
- [ ] #3 Una ejecución real de la batería pasa here-delete-tenant y here-what-country sin bajar la precisión de validación de 94 %
- [ ] #4 El README de la batería quita la nota de los dos fallos de recuperación de los here-*
- [ ] #5 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
