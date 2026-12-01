---
id: T-255
title: >-
  Filtrar los listados por tipo de dato, con grupos AND/OR y relaciones
  asíncronas
status: Done
assignee:
  - '@carlos'
created_date: '2026-10-10T20:58:00Z'
updated_date: '2026-11-30T22:49:16Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:framework
milestone: m-11
dependencies:
  - T-461
priority: high
type: feature
ordinal: 125001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el filtro por columnas de los listados (`au-table-filters`) solo ofrece texto libre con seis operadores fijos combinados con AND; no hay rango de fechas, rango numérico, selector, grupos AND/OR ni búsqueda en relaciones.
Evidencia: T-153 (cola de revisión de facturas) no se puede cumplir con el filtro actual; `ColumnDefinition` (`frontend/src/@aurora/components/data-table/types.ts`) no lleva el tipo de dato y `__module_name__.columns.ts.eta` no lo emite; `build-filter-where.ts` solo traduce a `iLike`/`eq`/`gt`/`lt`. Ampliada en la exploración del 2026-11-27/28 (cambio [2] de cuatro).
Hecho cuando: cada columna filtrable muestra el control de su tipo en el YAML, las condiciones se combinan en grupos AND/OR de hasta 2 niveles, y las relaciones muchos-a-uno se filtran con búsqueda asíncrona; el árbol viaja en el formato de URL del cambio de identidad y estado de trabajo.

Allowed new artifacts: tipo de dato del filtro en la definición de columna, emitido por la plantilla de columnas desde el `type` del YAML (aprobado en la sesión de T-153); constructor de filtros por grupos; filtro de relación asíncrono generado desde el YAML (aprobados el 2026-11-28).

Test command: pnpm --filter aurora-front test --include=src/@aurora/**/*.spec.ts --watch=false

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/
- frontend/src/@aurora/components/data-table/
- frontend/src/@aurora/composables/presets/
- frontend/src/app/domains/admin/apps/
- .claude/skills/catalyst-schema/front-presentation.md
- frontend/.claude/skills/catalyst-data-table-management/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La plantilla de columnas emite el tipo de dato de cada columna filtrable a partir del type de la propiedad en el YAML
- [x] #2 Una columna de fecha se filtra por rango de fechas con selector (gte/lte, límites incluidos)
- [x] #3 Una columna numérica o decimal se filtra por rango desde/hasta (gte/lte, límites incluidos)
- [x] #4 Una columna booleana o enum se filtra con un selector de valores
- [x] #5 Una columna de relación muchos-a-uno se filtra con async-multiple-search-select generado desde el YAML, con los operadores «es uno de» y «no es ninguno de»
- [x] #6 Al restaurar un filtro de relación se muestran los nombres de sus uuid; un uuid que ya no existe descarta todo el filtro con aviso
- [x] #7 El constructor de filtros combina condiciones en grupos con un solo operador AND u OR por grupo y un máximo de 2 niveles
- [x] #8 El árbol de filtros viaja en el parámetro filter definido en T-461, y su analizador valida operador y valor según el tipo de cada columna
- [x] #9 Las columnas de todos los listados están regeneradas y los ficheros .origin conciliados
- [x] #10 La skill de tablas documenta los tipos de filtro, los grupos AND/OR y el filtro de relaciones
- [x] #11 Procesos y reglas de negocio de `framework` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #12 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #13 Revisión visual hecha por una persona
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
## Evidencia de los criterios (2026-11-30)

- #1 `getColumnFilterType` en `packages/cli/src/generator/domain/property-filters.ts` con tests; plantilla de columnas emite `filter` (tareas 1.x, 8.9: ningún `filterable: true` sin `filter`).
- #2 Fecha y fecha-hora por rango gte/lte con selectores; verificado en el navegador (11.2) y en los specs exactos de `build-filter-where`.
- #3 Número/decimal desde-hasta con límite abierto; navegador (11.2) y specs de `build-filter-where`.
- #4 Booleano con Sí/No y enum con multiselect `in`/`notIn`; navegador: enum notIn + boolean eq true (44 filas).
- #5 Relación muchos-a-uno con `au-async-multiple-search-select` generado desde el YAML (`relationFilterSources`), operadores «es uno de»/«no es ninguno de»; navegador: `legalEntityId in [...]`.
- #6 Restauración por ids con nombres antes del primer fetch; uuid inexistente descarta todo el filtro con aviso (navegador 11.2 y specs de `use-url-working-state`).
- #7 Constructor con un operador AND/OR por grupo y subgrupos solo en la raíz (2 niveles); `A AND (B OR C)` aplicado y restaurado tras recargar.
- #8 Árbol en el parámetro `filter` (base64url sin relleno); el analizador valida operador y valor por tipo (texto `greaterThan` → aviso).
- #9 Listados regenerados en todos los BC (grupo 8), `.origin` conciliados, ninguno pendiente (8.9).
- #10 Skill `catalyst-data-table-management` y `front-presentation.md` actualizadas (10.1-10.2), incluido el botón partido, el popover y el borrador.
- #11 `/processes:check` → sin cambios; `/business-rules:check` → sin cambios (BR-REPORT-015 se mantiene).
- #12 Por `openspec/config.yaml` (`operations.archive.guidance`), `catalyst-docs-from-spec` se ejecuta sobre el cambio ARCHIVADO, después de la PR; el número de la PR de docs se añadirá aquí.
- #13 Revisión visual hecha por @carlos en la app del worktree: aprobada tras los cambios pedidos (fichas en popover tras un botón partido, «Limpiar» del panel quita el filtro, borrador conservado al cerrar, descripción e icono en la cabecera, tema oscuro con `--popover` = `--card`).

Verificación: judgment-day (dos jueces) + `/code-review high` sobre el cambio; segundo judgment-day (dos jueces + re-juicio) sobre los commits posteriores: APPROVED. Specs de `src/@aurora`: 2077 en verde; `pnpm cli:test`: 5322 en verde; build del front en verde (aviso de presupuesto inicial ya presente en main: +52,6 kB en main, +69,5 kB en la rama); `hr:lint-barrels` sin violaciones bloqueantes (34 avisos informativos HR-BARRELS-005 nuevos en listados generados: importan `../../<destino>/<destino>.columns` en vez del barrel).

PR: https://github.com/aurorajs-ai/catalyst/pull/804

Archivo (2026-11-30): cambio archivado como openspec/changes/archive/2026-11-30-add-typed-table-filters; specs principales sincronizadas (data-table-filters nueva; data-table-working-state, frontend-module-generator, frontend-query-dsl-builders y data-table-composables actualizadas). /business-rules:promote: sin cambios (la propuesta solo declara BR-REPORT-015 como mantiene, sin reglas nuevas).

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised: cambio del framework (bc:framework, tier:complex, ruta SDD)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 11 — tipo: otra (cambios pedidos en la revisión visual: Y/O no seleccionable, borde punteado en modo oscuro, borrador al cerrar, botón partido con popover, icono, alineación, espacio, Limpiar del panel, etiqueta Limpiar, descripción, icono y tamaño del título)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #804

Documentación técnica (#12): catalyst-docs-from-spec sobre el cambio archivado → PR aurorajs-ai/docs#24 (concepto, guía y referencia de filtros tipados en EN y ES; páginas de estado de trabajo, composables y module-yaml actualizadas).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-30T18:19:13Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-255/, y con updated_date de hace 24.1h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---

created: 2026-11-30T22:42:48Z

---

PR mergeado: tarea completada.

---

created: 2026-11-30T22:42:49Z

---

rama task/T-255 NO borrada: conserva commits que no están en origin/main (posible push de rescate sobre una PR ya mergeada — T-6.3). Revísala a mano antes de borrarla.

---
<!-- COMMENTS:END -->
