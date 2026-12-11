---
id: T-484
title: async-search-select conserva la opción elegida desde una búsqueda
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-10T14:01:28Z'
updated_date: '2026-12-11T10:04:07Z'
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
- [x] #1 La causa está identificada y anotada en la tarea con fichero y línea
- [x] #2 Una opción que solo aparece en los resultados de una búsqueda queda seleccionada al elegirla y muestra su etiqueta, con un test que falla sin el arreglo
- [x] #3 El formulario envía el id de esa opción al guardar (comprobado en relation-host-view y relation-host-dialog del BC fixture)
- [x] #4 El caso medido en T-481 sigue igual: elegir una opción y después buscar otro texto conserva la etiqueta
- [x] #5 El espejo del CLI en packages/cli/src/templates/frontend/application/src/@aurora/components/async-search-select/ queda igual que el componente
- [x] #6 Procesos y reglas de negocio de `aurora` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Causa (criterio #1): frontend/src/@aurora/components/async-search-select/async-search-select.component.ts:113 (antes del arreglo) — `selectedOption` solo resolvía la opción desde `options()`. El host sustituye `options` en cada búsqueda; cuando vuelve a la primera página, la opción elegida desde una búsqueda ya no está, `selectedOption` pasa a null y el combobox recibe `[value]=null`: la etiqueta se borra. Medido en jsdom: `value()` seguía en la opción elegida y el texto del campo quedaba vacío. Arreglo: el componente recuerda la última opción elegida (`pickedOption`) y la usa si `options()` ya no la contiene.

Evidencia en navegador (2026-12-11, worktree, puertos 4262/9142):
- #3 relation-host-view: buscar 0333, elegir LARGE-0333, la etiqueta se mantiene al perder el foco; guardar → DEMO-VIEW-1 pasa de LARGE-0599 a LARGE-0333 en el listado.
- #3 relation-host-dialog: mismo recorrido → DEMO-DIALOG-1 pasa de LARGE-0595 a LARGE-0333.
- #4 relation-host-view: elegir LARGE-0598, escribir 0010, Escape, perder el foco → value = ...0598, texto «LARGE-0598 - LARGE item 0598», options = [LARGE-0010]. Sin guardar.
Hallazgo aparte (no es el fallo de esta tarea): al volver a abrir el registro con un valor fuera de la primera página, el campo muestra «Seleccionar». value() = ...0333, pero route.data.item.item.asyncItem = null: el resolver de edición generado (relation-host-view.resolvers.ts:145, igual en relation-host-dialog) no pide la relación asyncItem, y la siembra de detail.component no tiene registro que añadir.

Criterios: #2 y #4 con tests en async-search-select.component.spec.ts (los dos fallan sin el arreglo; 12 pasan). #5 espejo idéntico, publish.mjs sin diferencias. #6 sin cambios: no existe blueprint/aurora/ (sin procesos ni reglas). #7 pendiente tras la fusión (#docs en la PR). Revisión: judgment-day 1 juez sin hallazgos y conformidad completa; /code-review medium sin hallazgos. Barrels lint: 106 avisos previos, ninguno en el diff. Hallazgo aparte → T-488.

## Registro de ejecución

- **Modo:** supervisada — criterio de comprobación en el navegador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #838

#7: sin cambios — catalyst-docs-from-spec modo B sobre PR #838: corrección de comportamiento sin cambio de API; las únicas páginas que citan el componente (configure-a-frontend-module y form-field-widths, en/es) no describen la selección ni la etiqueta.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-11T10:04:07Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
