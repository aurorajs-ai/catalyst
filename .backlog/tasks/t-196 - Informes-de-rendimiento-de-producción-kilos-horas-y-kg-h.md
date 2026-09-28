---
id: T-196
title: 'Informes de rendimiento de producción (kilos, horas y kg/h)'
status: Done
assignee: []
created_date: '2026-09-24 22:40'
updated_date: '2026-09-28 17:58'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:production-planning'
milestone: m-24
dependencies:
  - T-195
documentation:
  - .backlog/docs/tradichem/doc-11 - PRD_aurora_production_planning.md
priority: high
type: feature
ordinal: 71001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD de Tradichem pide tres informes de rendimiento (kilos, horas y kg/h) a partir del diario de fabricación, filtrables por fechas y exportables a Excel.
Evidencia: .backlog/docs/tradichem/doc-11, sección Informes. No existe ningún cubo sobre production-planning. El motor ya soporta todo lo necesario desde T-195 (PR #322 y #323): tenant opcional por alias, medida ratio, filtro declarado within y registro de cubos por BC.
Hecho cuando: los tres informes aparecen en el catálogo de informes y devuelven cifras correctas sobre los eventos del rango de fechas elegido.

Decisiones ya tomadas con el responsable:
- Tabla de hechos: production_planning_production_order_position_event (un evento por fila).
- Ubicación: backend/src/@app/production-planning/shared/cubes/<nombre>.cube.ts con barrel, reexportado desde shared/index.ts; registro con ReportEngineModule.forFeature en backend/src/@api/production-planning/production-planning.module.ts. Clave con prefijo fijo: reporting.production-planning.<nombre>.
- tenantColumns vacío: el BC no tiene tenant y el join de iam_account no se declara.
- Dimensiones: producto (evento, lote, campaña, producto), lote (production_order_position.batch), usuario (nombre y apellidos de iam/user a través de la cuenta; sin cuenta = sin usuario), equipo y proceso. Proceso va en los tres informes porque una máquina puede hacer varios procesos.
- Medidas: kilos = SUM(total_weight)/1000 (gramos), horas = SUM(total_duration)/3600 (segundos), kg/h bruto = ratio de ambas. Todos los eventos cuentan, también limpieza, montaje y pesada inicial.
- Filtro declarado de rango: un evento entra solo si desde <= start_at y end_at <= hasta; hasta incluye el día completo (el widget ya convierte a instantes de la zona del usuario).
- Informes de sistema: producto|lote|usuario|equipo|proceso, producto|equipo|proceso y usuario|equipo|proceso.
- Categoría nueva Producción en reportCategories de reporting.seed.ts; resultMode client; permiso productionPlanning.productionOrderPositionEvent.get.
Pendiente declarado (no se construye): kg/h neto, solo máquinas y procesos con peso.

Test command: pnpm --filter aurora-back test -- src/@app/production-planning/shared/

Files to touch:
- backend/src/@app/production-planning/shared/cubes/
- backend/src/@app/production-planning/shared/index.ts
- backend/src/@api/production-planning/production-planning.module.ts
- backend/src/@app/reporting/reporting.seed.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe un cubo sobre production-order-position-event con tenantColumns vacío y permiso productionPlanning.productionOrderPositionEvent.get
- [x] #2 El cubo expone las dimensiones producto, lote (batch), usuario (nombre y apellidos), equipo y proceso
- [x] #3 Medidas: kilos = SUM(total_weight)/1000, horas = SUM(total_duration)/3600, y kg/h bruto como ratio de ambas sobre todos los eventos
- [x] #4 Filtro de fechas: un evento entra solo si desde <= start_at y end_at <= hasta, con hasta incluyendo el día completo
- [x] #5 Tres systemReports: producto|lote|usuario|equipo|proceso, producto|equipo|proceso y usuario|equipo|proceso
- [x] #6 Los informes pertenecen a una categoría nueva Producción y usan resultMode client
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
Evidencias de los criterios de aceptación (rama task/T-196):
- #1: production-performance.cube.ts, tenantColumns vacío y requiredPermissions productionPlanning.productionOrderPositionEvent.get (el permiso existe en production-planning.seed.ts:460). Test: 'declares no tenant scoping' y 'requires exactly the production-order-position-event read permission'.
- #2: dimensiones product (evento, posición, cabecera, producto), batch (pos.batch), user (TRIM de name y surname de iam_user, LEFT JOIN por evt.account_id), equipment y process. Test: golden buildSql del informe más amplio.
- #3: kilos = SUM(total_weight / 1000.0), hours = SUM(total_duration / 3600.0), kg_per_hour ratio con NULLIF(hours, 0); sin baseFilter, cuentan todos los eventos. Tests compileMeasureExpression.
- #4: filtro declarado period con within sobre evt.start_at y evt.end_at, que compila a start_at >= from AND end_at < to. report-date-range.ts:29 envía to = medianoche local del día siguiente, así que el día 'hasta' entra completo.
- #5: tres systemReports: producto|lote|usuario|equipo|proceso, producto|equipo|proceso y usuario|equipo|proceso.
- #6: categoría Producción añadida en reporting.seed.ts; resultMode client.
Ampliación acordada con el responsable (opción A): la exportación CSV/Excel escribe las columnas numéricas como número (sin comillas, 3 decimales como máximo, coma decimal, sin separador de miles), documentada en BR-REPORT-015.
Revisiones: /security-review sin hallazgos; dos jueces más /code-review medium sobre el cubo; un juez más /code-review medium sobre la exportación; todos los hallazgos verificados están corregidos y la segunda revisión de cada parte queda aprobada.

PR: https://github.com/avvale/aurora-catalyst/pull/341

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #341
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-28 17:58
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
