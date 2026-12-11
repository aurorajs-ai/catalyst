---
id: T-484
title: async-search-select conserva la opción elegida desde una búsqueda
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-10T14:01:28Z'
updated_date: '2026-12-11T09:23:36Z'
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
  - T-483
priority: high
type: bug
ordinal: 357001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en `au-async-search-select`, si el usuario escribe, el servidor devuelve una opción que no estaba en la primera página y el usuario la elige, el campo vuelve a «Seleccionar» y el valor no se guarda. El usuario pierde su elección sin aviso.

Evidencia: recorrido en el navegador de T-482 (2026-12-10), BC fixture, destino large-catalog-item (600 filas). Escribir `0333`, elegir `LARGE-0333`: el campo vuelve a «Seleccionar». Reproducido dos veces en relation-host-view (modo página) y una vez en relation-host-dialog (modo diálogo). Al guardar, el registro `DEMO-VIEW-1` quedó con `LARGE-0599` (elegida sin buscar); `LARGE-0333` nunca llegó al formulario. Una opción de la primera página sí se queda. No contradice la medición de T-481 (elegir, después buscar otro texto: la etiqueta se mantiene); aquí la opción solo existe gracias a la búsqueda.

Hecho cuando: una opción elegida desde los resultados de una búsqueda queda seleccionada, muestra su etiqueta y el formulario la envía.

Solape: T-483 toca el mismo componente (botón de vaciar). Sin dependencia declarada; si las dos avanzan a la vez, la segunda rebasa sobre la primera.

Test command: pnpm --filter aurora-front test --include=src/@aurora/components/async-search-select/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/components/async-search-select/
- packages/cli/src/templates/frontend/application/src/@aurora/components/async-search-select/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La causa está identificada y anotada en la tarea con fichero y línea
- [ ] #2 Una opción que solo aparece en los resultados de una búsqueda queda seleccionada al elegirla y muestra su etiqueta, con un test que falla sin el arreglo
- [ ] #3 El formulario envía el id de esa opción al guardar (comprobado en relation-host-view y relation-host-dialog del BC fixture)
- [ ] #4 El caso medido en T-481 sigue igual: elegir una opción y después buscar otro texto conserva la etiqueta
- [ ] #5 El espejo del CLI en packages/cli/src/templates/frontend/application/src/@aurora/components/async-search-select/ queda igual que el componente
- [ ] #6 Procesos y reglas de negocio de `aurora` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
