---
id: T-482
title: El BC fixture tiene un ejemplo real de cada widget de relación
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-10T11:03:01Z'
updated_date: '2026-12-10T11:06:31Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:fixture
milestone: m-11
dependencies: []
priority: medium
type: chore
ordinal: 355001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el generador tiene nueve widgets de relación y varias ramas no tienen ningún ejemplo generado. Sin ejemplos reales no se puede ver ni medir cómo se comporta cada uno antes de cambiarlo.

Evidencia: blueprint/fixture/ solo usa grid-elements-manager (custom-field-parent.module.yaml:76). grid-select-element tiene 0 usos en blueprint/, iag7 y tradichem (medido en la exploración de T-480).

Hecho cuando: el BC fixture declara y genera los nueve widgets de relación, en view y en dialog cuando el generador lo permite, con datos para verlos en el navegador.

Widgets: select, multiple-select, search-select, multiple-search-select, async-search-select, async-multiple-search-select, grid-select-element, grid-select-multiple-elements (solo view: en dialog es error de generación), grid-elements-manager (ya existe).

Test command: pnpm --filter aurora-back test:e2e test/acceptance/fixture/

Files to touch:
- blueprint/fixture/
- backend/src/@app/fixture/
- backend/src/@api/fixture/
- backend/src/database/migrations/drizzle/
- backend/test/acceptance/fixture/
- frontend/src/app/domains/admin/apps/fixture/
- frontend/public/i18n/fixture/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada uno de los nueve widgets de relación está declarado en un módulo del BC fixture, en view y en dialog cuando el generador lo permite
- [ ] #2 catalyst generate produce el código de esos módulos sin edición a mano, y el backend y el frontend compilan
- [ ] #3 La migración de las tablas nuevas (y pivotes de muchos-a-muchos) está generada con db:generate
- [ ] #4 Hay datos suficientes para ver cada widget en el navegador, incluidos los asíncronos y el diálogo de grid paginado
- [ ] #5 Cada widget se abre y guarda en el navegador; lo que falla queda anotado en la tarea
- [ ] #6 Procesos y reglas de negocio de fixture revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #7 Manual de fixture revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
