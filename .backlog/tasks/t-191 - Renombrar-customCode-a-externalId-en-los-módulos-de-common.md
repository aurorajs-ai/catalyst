---
id: T-191
title: Renombrar customCode a externalId en los módulos de common
status: Done
assignee: []
created_date: '2026-09-24 17:13'
updated_date: '2026-09-24 18:55'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:common'
dependencies: []
references:
  - T-190
priority: medium
type: enhancement
ordinal: 66001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`externalId` es el nombre estándar para reflejar identificadores externos a Aurora: ya lo declaran 8 YAML (`business-partner-portal/*`, `support/issue`, `support/comment`, `tools/webhook`). Los 5 módulos de `common` (`lang`, `country`, `administrative-area-level-1/2/3`) usan todavía `customCode` para lo mismo. El desarrollador lo pidió en la sesión de pulido T-190 al ver la columna CustomCode en la lista de idiomas.

El cambio va en base de datos: la columna `custom_code` se RENOMBRA a `external_id` en las 5 tablas conservando los datos (migración Drizzle con `--hints`; "create" pierde datos). El renombre empieza en los YAML de `blueprint/common/` y se regenera con `catalyst generate`.

Puntos a cubrir en el diseño:
- `backend/src/@aurora/modules/lang/core-langs.ts` y `CommonLangSeeder` usan `customCode`; la regla BR-COMMON-LANG-001 cita esos metadatos, así que el proposal declara la acción sobre la regla y se ejecuta `/business-rules:promote` tras el archive.
- Consumidores fuera de `common`: `frontend/src/@aurora/modules/lang/lang.graphql.ts`, `lang.service.spec.ts` y `business-partner-portal/legal-entity/data-access/legal-entity.graphql.ts`.
- Claves i18n `CustomCode` → `ExternalId` en `common` (es/en).

Va supervisada: modo SDD interactivo elegido por el desarrollador, y migración de la base de datos compartida.

Test command: pnpm --filter aurora-back test

Files to touch:
- blueprint/common/
- backend/src/@app/common/
- backend/src/@api/common/
- backend/src/@api/graphql.ts
- backend/src/@aurora/modules/lang/core-langs.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/common/
- frontend/src/app/aurora.types.ts
- frontend/src/@aurora/modules/lang/
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/data-access/legal-entity.graphql.ts
- frontend/public/i18n/common/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los 5 YAML de blueprint/common declaran externalId y ninguno declara customCode
- [x] #2 La migración renombra custom_code a external_id en las 5 tablas sin perder datos (RENAME COLUMN, no DROP + ADD)
- [x] #3 No queda ninguna referencia a customCode en backend/src ni en frontend/src
- [x] #4 coreLangs y CommonLangSeeder usan externalId; BR-COMMON-LANG-001 no cambia porque no nombra el campo
- [x] #5 Las pantallas de common muestran la etiqueta traducida de externalId en es y en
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
Evidencia de los criterios (commit 02113406e, rama task/T-191, change OpenSpec rename-common-custom-code-to-external-id):
- #1: los 5 YAML de blueprint/common declaran externalId; grep customCode sobre blueprint/common/*.aurora.yaml no devuelve nada.
- #2: migración 20260924174810_rename-common-custom-code-to-external-id con 5 RENAME COLUMN y 5 ALTER INDEX RENAME, sin DROP. Aplicada en desarrollo con el mismo recuento de filas antes y después (5 / 248 / 3332 / 1177 / 0) y el mismo recuento de valores no nulos.
- #3: grep customCode sobre backend/src y frontend/src no devuelve nada fuera del historial de migraciones.
- #4: core-langs.ts, CommonLangSeeder y el mapper de filas usan externalId. BR-COMMON-LANG-001 sin cambios porque no nombra el campo (criterio reformulado con el desarrollador en la exploración).
- #5: comprobado en el navegador. Las 5 listas y el formulario de lang muestran ID externo en es y External ID en en.

Gates: conformidad en contexto nuevo, 5/5 implementados. judgment-day con dos jueces ciegos (la migración es un límite de datos), 0 hallazgos: APPROVED. Prettier y hr:lint-barrels sin fallos en los ficheros del diff.

Fallos que ya estaban en main y no dependen del cambio: aurora-field-schemas.spec.ts espera 5 agregados con propiedad enmascarada y encuentra 7; tsc del backend da 41 errores en test/acceptance por supertest/types; hr:lint-barrels da 55 violaciones HR-BARRELS-004 en otros BC.

PR abierto: https://github.com/avvale/aurora-catalyst/pull/312 (task/T-191 -> main).

## Registro de ejecución

- **Modo:** supervisada — migración de la base de datos compartida y modo SDD interactivo elegido por el desarrollador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: corrección de triaje, otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #312
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-24 18:55
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
