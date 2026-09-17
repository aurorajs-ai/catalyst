---
id: T-103
title: 'Generar type: date como columna date real de Postgres'
status: In Progress
assignee: []
created_date: '2026-09-16 06:44'
updated_date: '2026-09-17 07:35'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
milestone: m-10
dependencies: []
priority: high
type: bug
ordinal: 91000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El tipo `date` del YAML se genera hoy como columna `timestamptz`, igual que `dateTime`. Los dos tipos colapsan en la misma columna, así que el YAML declara una distinción que la base de datos no conserva.

Esto produjo un fallo en producción: el calculador del biller recibe `2026-06-10 15:20:41+00` en `device.deregisteredAt` y lanza «is not a calendar date in YYYY-MM-DD format», dejando la ejecución de facturación parada en la etapa Cliente tras 5 intentos.

El resto del proyecto ya asume que `date` es una fecha de calendario: `DateTypeHandler` exige `YYYY-MM-DD` al escribir, el mocker del CLI emite fechas puras, la tabla de tipos SQL del propio generador declara `date: 'date'`, y el frontend lleva desplegado un normalizador (`toWireDate`) cuyo comentario nombra la columna DATE real como el arreglo profundo pendiente. La columna es la única pieza que no lo cumple.

Alcance medido: 26 propiedades `type: date` en 11 ficheros de esquema, 3 bounded contexts (biller, production-planning, business-partner-portal), 11 tablas. Los campos de auditoría son `dateTime` y quedan fuera. `DateTypeHandler` no necesita cambios.

Riesgo principal: `drizzle-kit` genera el cast como `USING "col"::date`, que trunca en la zona horaria de la sesión de Postgres. El cast debe reescribirse a mano como `(col AT TIME ZONE 'UTC')::date`, porque UTC es el marco en el que el frontend ya lee estos campos hoy. Así la migración no altera ningún día visible.

Los normalizadores del frontend NO se retiran en esta tarea: quedan como defensa frente a datos de terceros y se cierran en una tarea posterior del mismo milestone.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/domain/config.ts
- packages/cli/test/generator/domain/property-mappers.test.ts
- packages/cli/test/codegen/backend/custom-field-value-schema-template.test.ts
- backend/src/@app/biller/
- backend/src/@app/production-planning/
- backend/src/@app/business-partner-portal/
- backend/src/database/migrations/drizzle/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El mapeo de `date` en config.ts emite date(col, { mode: 'string' }) y ya no timestamp con zona horaria
- [x] #2 Los dos tests del CLI que afirmaban el mapeo antiguo afirman el nuevo y pasan
- [x] #3 Los módulos afectados están regenerados y sus 22 columnas declaran el tipo date; los cuatro campos start/end de production-planning quedan reclasificados como dateTime
- [x] #4 La migración existe y su cast es (col AT TIME ZONE 'UTC')::date en las 22 columnas, no el cast implícito de drizzle-kit
- [x] #5 El calculador del biller recibe YYYY-MM-DD en deregisteredAt y la ejecución de facturación llega al final sin lanzar
- [x] #6 Los cuatro puntos de documentación que describían el estado antiguo describen el estado nuevo: config.ts, to-wire-date.ts, format-iso-date.ts y la skill catalyst-schema
- [x] #7 Los normalizadores del frontend siguen en su sitio y sin cambios
- [x] #8 DateTypeHandler valida un día de calendario real y ya no reescribe el valor: 2026-02-30 se rechaza en lugar de convertirse en 2026-03-02
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
PR https://github.com/avvale/aurora-catalyst/pull/241

El tipo `date` del YAML genera ahora una columna `date` real de Postgres. 22 columnas de 10 módulos migradas con el cast `USING (col AT TIME ZONE 'UTC')::date`; ninguna de las 81 filas con valor cambió de día.

Cambios que la tarea no preveía:
- `DateTypeHandler` (core-back) valida un día de calendario real y ya no reescribe el valor. Antes aceptaba `2026-02-30` y lo guardaba como `2026-03-02`.
- Cuatro campos de production-planning (`startDate` y `endDate` de header y de position) se reclasificaron a `dateTime`: sus handlers sellan instantes y las reglas BR-PROD-HEADER-001/005 y BR-PROD-POSITION-003 dicen `NOW()`.
- Test de regresión en `backend/test/acceptance/biller/biller-device-date-columns.e2e-spec.ts`.

Verificación: CLI 2899 tests, core-back 247, production-planning 77, e2e de biller 14, `db:check` sin deriva, `tsc` del backend sin errores, build del frontend correcto, espejo del packager sin deriva. Criterio 5 en la aplicación: ejecución de facturación `6daa9bd1` con 8 clientes correctos, 0 fallos y 7 facturas.

Revisión: dos jueces a ciegas, verificador de conformidad y `/code-review high`. Los cuatro avisos reales corregidos.

Pendientes para el milestone m-10: retirar los normalizadores del frontend; revisar los caminos de escritura que llaman a los servicios sin pasar por `@ApplySchema`, porque no validan ni normalizan.
<!-- SECTION:FINAL_SUMMARY:END -->
