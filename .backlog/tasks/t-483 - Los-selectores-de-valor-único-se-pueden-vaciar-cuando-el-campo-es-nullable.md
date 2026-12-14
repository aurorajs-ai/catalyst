---
id: T-483
title: Los selectores de valor único se pueden vaciar cuando el campo es nullable
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-10T12:24:38Z'
updated_date: '2026-12-11T12:34:57Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:aurora
milestone: m-11
dependencies:
  - T-482
references:
  - T-482
  - T-480
priority: medium
type: bug
ordinal: 356001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: después de elegir un valor en `select`, `search-select` o `async-search-select`, el usuario no puede volver a dejar el campo vacío, aunque el YAML declare `nullable: true`. La pantalla no cumple lo que el YAML declara.

Evidencia: medido en el navegador durante el recorrido de T-482 (hosts `relation-host-view` y `relation-host-dialog` del BC fixture, campos con `nullable: true`). `select.eta` solo pinta las opciones del destino. `search-select` tiene la entrada `showClear` desactivada por defecto (`frontend/src/@aurora/components/search-select/search-select.component.ts:70-71`) y el generador nunca la activa; el único uso está escrito a mano en `business-partner-form.component.ts:283`. `async-search-select` no tiene esa opción. `grid-select-element` se resuelve en T-480 (criterio #9).

Hecho cuando: los tres selectores generados muestran la opción de vaciar si el campo es `nullable: true`, envían `null` al guardar, y no la muestran si es `nullable: false`.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/partials/relationships/select.eta
- packages/cli/src/templates/codegen/partials/relationships/search-select.eta
- packages/cli/src/templates/codegen/partials/relationships/async-search-select.eta
- packages/cli/test/codegen/frontend/
- frontend/src/@aurora/components/async-search-select/
- packages/cli/src/templates/frontend/application/src/@aurora/components/async-search-select/
- frontend/src/app/domains/admin/apps/fixture/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 select generado con nullable: true permite vaciar el valor y el formulario envía null; con nullable: false no aparece la opción, con test de la plantilla
- [ ] #2 search-select generado activa showClear solo cuando el campo es nullable: true, con test de la plantilla
- [ ] #3 async-search-select tiene la opción de vaciar el valor, con test del componente, y la plantilla la activa solo cuando el campo es nullable: true
- [ ] #4 El espejo de async-search-select en packages/cli/src/templates/frontend/application/ es idéntico al fichero de frontend/
- [x] #5 En el navegador, los tres selectores de relation-host-view y relation-host-dialog se vacían, se guardan y se reabren vacíos
- [x] #6 Procesos y reglas de negocio de aurora revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #7 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
AC#5 (2026-12-11): relation-host-view regenerado con --force (commit efe1e8fd8 en task/T-483); relation-host-dialog ya regenerado por T-487. En el navegador (worktree, front 4291 / back 9170), en DEMO-VIEW-1 y DEMO-DIALOG-1: los tres selectores muestran «×», se vacían, la mutación de update envía selectItemId/searchItemId/asyncItemId = null y al reabrir el registro los tres campos aparecen vacíos. AC#1–#4 ya cumplidos por T-487 (PR #839).

AC#6: sin cambios — el diff solo toca el BC fixture (lockfile + formulario generado de relation-host-view); fixture no tiene processes.yaml ni catálogo de reglas, y no existe blueprint/aurora. AC#7: sin cambios — regeneración de una pantalla de ejemplo, sin cambio en generador, framework ni CLI; la documentación del cambio del generador la revisó T-487.

PR #843. DoD#1: pnpm cli:test 5555 passing; 6 timeouts por carga (1 h de ejecución), relanzados sus 4 ficheros: 144 passing.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #843
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-11T12:34:57Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
