---
id: T-412
title: >-
  Reordenar las columnas del listado de eventos de producción y añadir lote y
  kilos/hora
status: Done
assignee: []
created_date: '2026-11-16T13:06:00Z'
updated_date: '2026-11-16T13:51:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:production-planning
milestone: m-24
dependencies: []
priority: medium
type: enhancement
ordinal: 284001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en el listado de eventos de producción (production-planning/production-order-position-event) faltan el lote (batch) y los kilos/hora, el código del lote se titula «Lote de producción» y el orden de las columnas no sigue la lectura del usuario.
Evidencia: petición del responsable (2026-11-16). La columna productionOrderPosition.code usa la clave ProductionOrderPosition = «Lote de producción». Los informes de kg/h (T-196) ya calculan el ratio al vuelo en el cubo: (gramos/1000) ÷ (segundos/3600).
Hecho cuando: el listado muestra Id de fila, Lote, Código, Equipo, Operario, Peso total, Duración total, Kilos/hora y después el resto de columnas en su orden actual.
Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/production-planning/production-order-position-event/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/production-planning/production-order-position-event/production-order-position-event.columns.ts
- frontend/public/i18n/production-planning/es.json
- frontend/public/i18n/production-planning/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El listado standalone muestra las columnas en este orden: Id de fila, Lote, Código, Equipo, Operario, Peso total, Duración total, Kilos/hora y después el resto en su orden actual
- [x] #2 La columna Lote muestra productionOrderPosition.batch
- [x] #3 La columna del código del lote se titula «Código» (es) / «Code» (en)
- [x] #4 Kilos/hora se calcula al vuelo como (totalWeight/1000) ÷ (totalDuration/3600), con el mismo formato en pantalla y en la exportación; la celda queda vacía si falta el peso o la duración, o si la duración es 0
- [x] #5 El diálogo de eventos de un lote sigue sin columnas del lote (ni Código ni Lote) y sin pedir la relación productionOrderPosition
- [x] #6 Procesos y reglas de negocio de `production-planning` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Manual de `production-planning` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Catálogos
- Reglas de negocio (production-order-position-event: BR-PROD-EVENT-001..004): ninguna trata el listado ni el kg/h; sin contradicción.
- Reglas del harness por byPath (frontend/src/app/domains/admin/apps/**, frontend/src/app/**): HR-BARRELS-001..005, HR-MODES-001, HR-CODEGEN-001.

2. Declaraciones
- Procesos afectados: None (solo presentación del listado).
- Reglas de negocio: None. El kg/h sigue la definición ya usada por el cubo de T-196.
- Reglas del harness: HR-CODEGEN-001 COMPLY (cambios en el fichero generado dentro de #region AI customizations); HR-BARRELS-* COMPLY (el helper se importa del barrel ../shared, como ya se hace); HR-MODES-001 COMPLY (sin cambios de modo).

3. Diseño
- Enfoque A (elegido): columna calculada en el accessor, kg/h = formatGramsAsKilograms(totalWeight * 3600 / totalDuration, 2) + ' Kg/h'. Mismo valor en pantalla y exportación, mismo patrón que totalWeight/totalDuration. sortable, filterable y searchable a false: no hay columna en la base y el listado ordena y filtra en servidor.
- Enfoque B: columna persistida o virtual en la base. Descartado ahora (YAGNI): los informes de kg/h ya existen en el cubo (T-196); se estudia si algún día hace falta ordenar o filtrar por kg/h.
- Lote: nueva columna productionOrderPosition.batch con relation productionOrderPosition (la consulta ya pide batch).
- Código: la clave i18n ProductionOrderPosition (solo la usa esta columna) pasa a «Código»/«Code»; clave nueva Batch («Lote»/«Batch») y KilogramsPerHour («Kilos/hora»/«Kilograms/hour»).
- Diálogo embebido: el filtro quita también la columna Lote, para que siga sin columnas del lote.
- Tests: production-order-position-event.columns.spec.ts con Vitest/ng test (Test command de la tarea).

4. Pasos (TDD)
- Test rojo: orden de ids de columnas del listado standalone → reordenar el array.
- Test rojo: columna Lote lee productionOrderPosition.batch → añadirla.
- Test rojo: kg/h (valor, vacío sin peso, sin duración y con duración 0, no ordenable ni filtrable) → añadir la columna.
- Test rojo: el embebido excluye Código y Lote y no pide productionOrderPosition → ampliar el filtro.
- i18n es/en.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (commit 879009a57, rama task/T-412):
- #1 orden: production-order-position-event.columns.ts (array de getProductionOrderPositionEventStandaloneColumns); test «leads with row id, lot, code, equipment, operator, weight, duration and kg/h».
- #2 Lote: columna productionOrderPosition.batch; tests «reads the batch of the parent lot…» y «renders empty when the lot has no batch yet».
- #3 Código: es.json/en.json, clave ProductionOrderPosition = «Código» / «Code» (solo la usa esta columna).
- #4 Kilos/hora: accessor con formatKilosPerHour (shared/pipes/kilos-per-hour.pipe.ts), cabecera explícita, sortable/filterable false, exportable; tests de valor, vacío, cabecera y flags.
- #5 Diálogo embebido: el filtro quita code y batch; test «does not request the lot relation…».
- #6 Procesos y reglas de negocio de production-planning revisados: procesos con /processes:check — sin cambios (catálogo válido; solo cambian columnas y etiquetas); reglas con /business-rules:check — sin cambios (las 15 reglas cruzadas por ruta tratan cascadas, validaciones de edición, panel del operador y UTC; ninguna el listado).
- #7 Manual de production-planning revisado con catalyst-user-manual — actualizado production-order-position-event (es, en): tabla «Qué muestra la lista»; manual:compile OK.
Verificación: 69/69 tests del módulo, tsc --noEmit exit 0, Prettier limpio, hr:lint-barrels sin violaciones en los ficheros del commit, espejo del packager regenerado y test:packager exit 0.

Experimento T-351 — hallazgos graves verificados por ronda:
- Ronda 1 (judgment-day, un juez + /code-review medium): 1 CRITICAL verificado (la cabecera de Kilos/hora mostraba el id kilogramsPerHour: applySortHeaders no crea cabecera en columnas no ordenables) y 4 WARNING (real) verificados (test sin cubrir la cabecera, región vacía, espejo del packager y del manual sin regenerar). Rechazados: orden persistido en localStorage (preferencia del usuario, por diseño), «0 Kg/h» con peso 0 (valor correcto), etiqueta «Código» en filtro/exportación (es lo pedido), helper kilosPerHourLabel (YAGNI, un solo uso).
- Ronda 2 (re-judgment, un juez): 0 graves; 1 WARNING (real) en el texto del manual (no mencionaba la duración cero), corregido.

## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión interactiva con el responsable
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #732
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-16T13:51:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
