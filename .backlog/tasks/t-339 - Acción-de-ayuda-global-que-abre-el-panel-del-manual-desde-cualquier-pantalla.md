---
id: T-339
title: Acción de ayuda global que abre el panel del manual desde cualquier pantalla
status: Done
assignee: []
created_date: '2026-10-29T13:03:00Z'
updated_date: '2026-10-29T21:12:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies: []
documentation:
  - openspec/changes/add-in-app-user-manual/proposal.md
  - openspec/changes/add-in-app-user-manual/design.md
priority: medium
type: feature
ordinal: 198501
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Hoy el panel de ayuda solo se abre desde el botón de una pantalla que ya tiene capítulo, así que buscar en el manual exige saber de antemano qué pantalla tiene la respuesta. Esta tarea añade una acción de ayuda global en la cabecera del sitio que abre el panel sin capítulo, con la búsqueda de la fase 2 enfocada. No depende del asistente ni de los recorridos; el asistente (T-338) usará este mismo modo del panel.

Cambio OpenSpec: openspec/changes/add-in-app-user-manual (tarea 8.4 de tasks.md; requisito «A global help action opens the panel from any screen»).

Test command: pnpm --filter aurora-front test --include=src/@aurora/modules/manual/**/*.spec.ts --include=src/app/domains/admin/layout/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/modules/manual/
- frontend/src/app/domains/admin/layout/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El panel de ayuda se abre sin capítulo, con la caja de búsqueda enfocada
- [x] #2 La cabecera del sitio muestra la acción de ayuda global en cualquier pantalla y no la muestra si el índice del manual está vacío
- [x] #3 El botón de ayuda de cada pantalla sigue abriendo su capítulo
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
Evidencia de los criterios (commit ef1ddf410):
- #1: ManualHelpService.openSearch() abre el panel sin capítulo; el panel enfoca la caja de búsqueda con [autoFocus] y la caja está fuera de la vista *transloco del scope; el panel precarga el scope manual. Tests: manual-help-panel.component.spec.ts (foco síncrono, scope que llega tarde, etiqueta lista en la primera apertura).
- #2: site-header.ts muestra el botón data-testid=site-header-help solo si manual.index().length > 0. Tests: site-header.spec.ts, describe 'SiteHeader — global help action' (índice vacío, con capítulo, clic abre sin capítulo).
- #3: openHelp(chapterId) no cambia de comportamiento; los botones de key-value-list, key-value-detail y account-list siguen igual. Tests: manual-help.service.spec.ts y manual-help-panel.component.spec.ts.
Tests acotados: 13 ficheros, 113 tests en verde. judgment-day: 3 rondas, APPROVED.

PR: https://github.com/avvale/aurora-catalyst/pull/579

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #579
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T21:12:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
