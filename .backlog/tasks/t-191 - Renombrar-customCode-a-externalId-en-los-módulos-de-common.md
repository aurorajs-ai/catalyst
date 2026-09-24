---
id: T-191
title: Renombrar customCode a externalId en los módulos de common
status: In Progress
assignee: []
created_date: '2026-09-24 17:13'
updated_date: '2026-09-24 17:20'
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

El cambio va en base de datos: la columna `custom_code` se RENOMBRA a `external_id` en las 5 tablas conservando los datos (migración Drizzle con `--hints`; "create" pierde datos). El renombre empieza en los YAML de `cliter/common/` y se regenera con `catalyst generate`.

Puntos a cubrir en el diseño:
- `backend/src/@aurora/modules/lang/core-langs.ts` y `CommonLangSeeder` usan `customCode`; la regla BR-COMMON-LANG-001 cita esos metadatos, así que el proposal declara la acción sobre la regla y se ejecuta `/business-rules:promote` tras el archive.
- Consumidores fuera de `common`: `frontend/src/@aurora/modules/lang/lang.graphql.ts`, `lang.service.spec.ts` y `business-partner-portal/legal-entity/data-access/legal-entity.graphql.ts`.
- Claves i18n `CustomCode` → `ExternalId` en `common` (es/en).

Va supervisada: modo SDD interactivo elegido por el desarrollador, y migración de la base de datos compartida.

Test command: pnpm --filter aurora-back test

Files to touch:
- cliter/common/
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
- [ ] #1 Los 5 YAML de cliter/common declaran externalId y ninguno declara customCode
- [ ] #2 La migración renombra custom_code a external_id en las 5 tablas sin perder datos (RENAME COLUMN, no DROP + ADD)
- [ ] #3 No queda ninguna referencia a customCode en backend/src ni en frontend/src
- [ ] #4 coreLangs y CommonLangSeeder usan externalId y BR-COMMON-LANG-001 queda actualizada vía /business-rules:promote
- [ ] #5 Las pantallas de common muestran la etiqueta traducida de externalId en es y en
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
