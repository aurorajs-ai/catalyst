---
id: T-183
title: Buscar y ordenar por un campo traducido de una entidad i18n
status: In Progress
assignee: []
created_date: '2026-09-23 09:43'
updated_date: '2026-09-23 11:00'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:framework'
dependencies:
  - T-182
references:
  - T-182
priority: medium
type: feature
ordinal: 59001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una entidad con i18nStrategy table (hoy common/country) guarda sus campos traducidos en una tabla compañera. Buscar u ordenar por esos campos falla: en el listado propio de países el buscador envía { name: iLike } y la ordenación name sobre la tabla padre, que no tiene esa columna. A través de una relación, T-182 dejó la columna country.name solo para mostrar, sin buscar, ordenar ni filtrar.
Evidencia: medición M3 de T-182 (openspec/changes/i18n-table-through-relations/design.md, Measurements): commonPaginateCountries con where name iLike devuelve Unknown relational filter field name, y con order name devuelve el error 42703 column d0.name does not exist, en main. La ordenación a través de una relación solo baja un nivel (packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts, resolveColumn).
Hecho cuando: el listado propio de una entidad i18n table y las columnas de relación hacia ella permiten buscar y ordenar por el campo traducido, en el idioma de la petición y sin filas duplicadas.
Decisiones abiertas para la exploración: traducir en el backend un campo i18n de la tabla padre a la tabla compañera, o que la columna del frontend declare la ruta real; ordenar exige un join filtrado por idioma que hoy no existe; buscar en el idioma actual o en todas las traducciones es una decisión de producto.

Test command: pnpm --filter @aurorajs.dev/core-back test

Files to touch:
- openspec/changes/
- packages/core-back/src/infrastructure/persistence/drizzle/
- packages/core-back/src/infrastructure/i18n/
- packages/cli/src/templates/codegen/
- packages/cli/src/generator/
- packages/cli/test/
- frontend/src/@aurora/components/data-table/
- frontend/src/app/domains/admin/apps/common/
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/
- backend/test/acceptance/common/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El listado propio de países permite buscar por nombre y devuelve resultados en lugar de un error
- [ ] #2 El listado propio de países permite ordenar por nombre sin error y sin filas duplicadas con varios idiomas cargados
- [ ] #3 La columna country.name de los listados de áreas administrativas y de legal-entity vuelve a permitir buscar y ordenar
- [ ] #4 La semántica de idioma de la búsqueda (idioma actual o todas las traducciones) está decidida por el propietario y cubierta por un e2e con dos idiomas
- [ ] #5 judgment-day con dos jueces y /code-review high en contexto fresco, hallazgos confirmados corregidos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
