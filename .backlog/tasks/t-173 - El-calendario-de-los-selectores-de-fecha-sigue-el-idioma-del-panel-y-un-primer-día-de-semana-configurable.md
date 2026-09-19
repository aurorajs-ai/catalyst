---
id: T-173
title: >-
  El calendario de los selectores de fecha sigue el idioma del panel y un primer
  día de semana configurable
status: In Progress
assignee: []
created_date: '2026-09-19 09:09'
updated_date: '2026-09-19 09:38'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:core-front'
milestone: m-11
dependencies: []
priority: medium
type: enhancement
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el calendario de los selectores de fecha muestra los días de la semana en inglés (Su, Mo, Tu) y empieza la semana en domingo. El mes sale en el idioma del navegador, no en el idioma activo del panel.

Evidencia: nadie registra `provideBrnCalendarI18n` en la aplicación, así que Spartan usa sus valores por defecto (`@spartan-ng/brain/calendar`): abreviaturas fijas en inglés, `toLocaleDateString(undefined)` para el mes y `firstDayOfWeek: () => 0`. Captura del usuario del 2026-09-19 en production-order-header.

Hecho cuando: todos los textos del calendario siguen el idioma activo del panel y el primer día de la semana se declara por proyecto en `environment`, con un solo proveedor que cubre `date-picker` y `datetime-picker`.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/src/@aurora/components/date-picker/
- frontend/src/@aurora/components/datetime-picker/
- frontend/src/@aurora/lib/
- frontend/src/app/app.config.ts
- frontend/src/environments/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Las abreviaturas de los días, el mes de la cabecera, las listas de meses y las etiquetas de accesibilidad del calendario salen en el idioma activo del panel, derivadas con Intl, y cambian al cambiar el idioma del panel sin recargar
- [ ] #2 El tipo Environment declara calendar.weekStartsOn (0 domingo a 6 sábado) con su JSDoc, y los cinco ficheros de entorno lo definen; el valor de este proyecto es 1 (lunes)
- [ ] #3 El calendario empieza la semana en el día que declara environment.calendar.weekStartsOn; el idioma no lo decide
- [ ] #4 Un solo provideBrnCalendarI18n registrado en app.config.ts cubre date-picker y datetime-picker; ningún componente repite la configuración
- [ ] #5 Un test falla si las abreviaturas vuelven a salir en inglés con el panel en español, y otro falla si el orden de los días no sigue weekStartsOn
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
