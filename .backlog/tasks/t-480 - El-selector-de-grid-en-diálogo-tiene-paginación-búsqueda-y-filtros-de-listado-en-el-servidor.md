---
id: T-480
title: >-
  El selector de grid en diálogo tiene paginación, búsqueda y filtros de listado
  en el servidor
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-09T12:08:18Z'
updated_date: '2026-12-11T08:00:42Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:aurora
milestone: m-11
dependencies: []
priority: medium
type: enhancement
ordinal: 353001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `aurora-grid-select-element` (widget `grid-select-element` del YAML) abre un diálogo con una tabla, columnas `DataTableColumnDef` y búsqueda (`searchChange`), pero no tiene las funciones de un listado: sin paginación, sin filtros por columna y sin estado de tabla. El anfitrión carga `options` a mano. Para elegir un registro viendo varias columnas relacionadas, el usuario necesita un listado navegable dentro del diálogo.

Evidencia: API de `frontend/src/@aurora/components/grid-select-element/grid-select-element.component.ts:172-184` (`value`, `options`, `columns`, `loading`, `searchChange`). El componente de la Aurora anterior (`aurora-old/aurora-front/src/@aurora/components/grid-select-element/`) tenía `columnsConfig`, `gridState`, `selectedRows`, salidas `search`, `stateChange`, `columnFiltersChange` y directivas de plantilla de celda y cabecera. El propietario espera que esta necesidad se repita a menudo.

Hecho cuando: el widget del grid en diálogo pagina, busca y filtra en el servidor con `use-graphql-paginate`, y el YAML lo declara sin código a mano.

Tier provisional `complex` (en caso de duda, el más pesado): se revisa tras medir la diferencia con el componente antiguo. Variantes a revisar con el mismo criterio: `grid-select-multiple-elements`, `grid-pick-dialog`. Una aplicación generada recibe el cambio con `catalyst upgrade` en `frontend/src/@aurora/components/`.

Test command: pnpm --filter aurora-front test --include=src/@aurora/components/grid-select-element/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/components/grid-select-element/
- frontend/src/@aurora/components/grid-select-multiple-elements/
- frontend/src/@aurora/components/grid-pick-dialog/
- packages/cli/src/templates/frontend/application/src/@aurora/components/grid-select-element/
- packages/cli/src/templates/frontend/application/src/@aurora/components/grid-select-multiple-elements/
- packages/cli/src/templates/frontend/application/src/@aurora/components/grid-pick-dialog/
- packages/cli/src/templates/codegen/partials/relationships/grid-select-element.eta
- packages/cli/src/templates/codegen/partials/relationships/grid-select-multiple-elements.eta
- .claude/skills/catalyst-schema/front-presentation.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Diferencia medida entre aurora-grid-select-element y el componente antiguo, registrada en el change con lo que se adopta y lo que se descarta
- [x] #2 El diálogo pagina en el servidor con use-graphql-paginate, con test que falla si la página siguiente no se pide
- [x] #3 La búsqueda llega a la consulta del servidor, con test; los filtros por columna quedan descartados con motivo en el change
- [x] #4 El widget grid-select-element.eta genera la carga paginada sin código a mano; lo que el YAML declara queda registrado en el change
- [x] #5 Variantes revisadas: grid-pick-dialog adaptado solo en lo que necesita grid-select-element; grid-select-multiple-elements sin cambios, con motivo
- [x] #6 Los espejos en packages/cli/src/templates/frontend/application/ son idénticos a los ficheros de frontend/
- [x] #7 Procesos y reglas de negocio de aurora revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #9 Si el campo es nullable: true, grid-select-element permite vaciar el valor y el formulario envía null, con test; si es nullable: false, no aparece la opción
- [x] #10 El pie de au-grid-pick-dialog cuenta las filas seleccionadas en todas las páginas, igual que el botón, con test; «Cancel», «Add selected» y «Filter…» salen traducidos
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
2026-12-10 — Decisiones del propietario registradas en el change add-server-paginated-grid-select-element (design.md):
- AC #9: showClear en grid-select-element (D11); el partial lo emite si nullable !== false.
- AC #10: opción A — input opcional selectedCount en au-table-pagination, enlazado por grid-pick-dialog (D12); textos por defecto con claves raíz AddSelected/Cancel/SearchPlaceholder (P10).
- P1, P2, P3, P4, P5, P6, P9 y P10 confirmados. P9: prueba en navegador sobre fixture/relation-host-view y relation-host-dialog (T-482), regenerados en la tarea 8.3.

2026-12-11 — AC #7: sin cambios. `bc:aurora` no tiene `blueprint/aurora/` (ni `processes.yaml` ni reglas de negocio), y el BC `fixture` que también toca el diff tampoco tiene. `processes:validate` y `manual:compile` en verde; `br:validate` con 0 errores y 0 avisos; ningún proceso ni regla cita `grid-select-element` ni `grid-pick-dialog`.

2026-12-11 — Change archivado en la rama como `openspec/changes/archive/2026-12-11-add-server-paginated-grid-select-element/`; specs `frontend-module-generator` (+4 ~6 -1) y `relationship-components` (+3 ~4 -1) sincronizadas. `/business-rules:promote`: sin cambios (la propuesta declara «Business rules affected: None»). Tarea 10.4 del change (PR) queda abierta en el archivo porque la PR se abre después del archivado.

2026-12-11 — Evidencia de los criterios (change archivado `A` = `openspec/changes/archive/2026-12-11-add-server-paginated-grid-select-element/`):
- #1: `A/design.md:21-31`, tabla de diferencias con el componente de aurora-old (adoptado / descartado / añadido, con motivo).
- #2: `grid-select-element.host.spec.ts:101-110` — la página siguiente pide `offset: 10, limit: 10` a `paginate`.
- #3: `grid-select-element.host.spec.ts:112-130` — la búsqueda llega con `offset: 0` y un `or` de `iLike`, columna de relación incluida; filtros por columna descartados en `A/design.md:28` (D6) y `grid-pick-dialog.component.spec.ts:279` (`filter: null`).
- #4: el partial y los hosts generados (`grid-select-element-picker*.test.ts`); lo que declara el YAML en `A/design.md:124` (P1). Fixtures `relation-host-view` y `relation-host-dialog` regenerados sin código a mano.
- #5: `grid-pick-dialog` adaptado (modo de selección simple, pie, textos); `grid-select-multiple-elements` sin diff, motivo en `A/design.md:127` (P4).
- #6: `node scripts/packager/publish.mjs` y `git status --porcelain packages/cli/src/templates` vacío; `diff -r` idéntico en grid-select-element, grid-pick-dialog, grid-select-multiple-elements y data-table.
- #8: actualizada, PR de docs https://github.com/aurorajs-ai/docs/pull/35 (guía de módulo frontend y referencia del YAML, EN y ES; build y check:links en verde).
- #9: `grid-select-element-picker.test.ts:108-116` (showClear según `nullable`) y `grid-select-element.host.spec.ts:161` (el formulario recibe `null`).
- #10: `grid-pick-dialog.component.spec.ts:192` (pie y Apply con la selección de todas las páginas), `:253-270` (textos traducidos) y `:211-222` (modo simple).
- DoD: frontend 312 ficheros / 4773 tests en verde; CLI 5540 en verde; Prettier sin avisos en los ficheros del diff; `hr:lint-barrels` sin violaciones nuevas (los avisos `[generado]` de los fixtures ya estaban en la base b12eae60f).

## Registro de ejecución

- **Modo:** supervisada — tier complex por la vía SDD, con cambio de plantillas del generador y decisiones del propietario (P1–P10, D11, D12)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: otra (correcciones visuales del «×» y decisiones del propietario en sesión)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #837
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-10T11:03:14Z

---

Pausada hasta que T-482 (catálogo de widgets de relación en fixture) esté fusionada: el propietario quiere ejemplos reales antes de implementar. Dependencia anotada como comentario porque T-480 está In Progress y sus dependencias están congeladas.

---

created: 2026-12-10T12:23:19Z

---

Decisión del propietario (2026-12-10, recorrido de T-482): T-480 incluye vaciar grid-select-element cuando el YAML declara nullable: true. Medido: ningún selector de valor único generado permite volver a null; search-select tiene showClear desactivado y el generador nunca lo activa (search-select.component.ts:70-71). El resto de selectores se clasifica aparte. Pendiente de reflejar en proposal, spec, design y tasks del change al reanudar.

---

created: 2026-12-10T14:59:04Z

---

Criterio #10 añadido por decisión del propietario en sesión (2026-12-10). Evidencia del recorrido de T-482, diálogo de candidatos de grid-select-multiple-elements en relation-host-view: con LARGE-0599 marcada en la página 1 y LARGE-0588 en la página 2, el botón decía «Add selected (2)» y el pie «1 de 600 fila(s) seleccionada(s)»; el pie solo cuenta la página actual. «Cancel», «Add selected» y «Filter…» aparecen en inglés con la interfaz en español. Va en T-480 porque el enfoque A ya reescribe au-grid-pick-dialog; una tarea aparte tocaría los mismos ficheros a la vez. Amplía el criterio #5: el diálogo se adapta también en estos dos puntos, que GSME hereda.

---

created: 2026-12-11T08:00:41Z

---

PR mergeado: tarea completada.

---

created: 2026-12-11T08:00:42Z

---

rama task/T-480 NO borrada: conserva commits que no están en origin/main (posible push de rescate sobre una PR ya mergeada — T-6.3). Revísala a mano antes de borrarla.

---
<!-- COMMENTS:END -->
