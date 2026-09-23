---
id: T-183
title: Buscar y ordenar por un campo traducido de una entidad i18n
status: Done
assignee: []
created_date: '2026-09-23 09:43'
updated_date: '2026-09-23 22:38'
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
- [x] #1 El listado propio de países permite buscar por nombre y devuelve resultados en lugar de un error
- [x] #2 El listado propio de países permite ordenar por nombre sin error y sin filas duplicadas con varios idiomas cargados
- [x] #3 La columna country.name de los listados de áreas administrativas y de legal-entity vuelve a permitir buscar y ordenar
- [x] #4 La semántica de idioma de la búsqueda (idioma actual o todas las traducciones) está decidida por el propietario y cubierta por un e2e con dos idiomas
- [x] #5 judgment-day con dos jueces y /code-review high en contexto fresco, hallazgos confirmados corregidos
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
Evidencia de los criterios de aceptación (rama task/T-183, change openspec i18n-table-search-and-sort):
- #1 Buscar en países: handler generado common-paginate-countries.handler.ts llama a rewriteI18nFieldReferences; core-add-i18n-constraint.service.ts traduce name a un EXISTS sobre countryI18n con langId. e2e backend/test/acceptance/common/country-i18n-search.e2e-spec.ts casos a-e en verde. Además, UNACCENT_MAP.json=false (packages/cli/src/generator/domain/config.ts) quita searchable de la columna json administrativeAreas, que rompía la búsqueda con Postgres 42883 (tarea 7.6).
- #2 Ordenar países sin duplicados: subconsulta escalar correlacionada sin limit en el orderBy de RQB (drizzle.criteria.ts, buildScopedOrderByCallback). e2e country-i18n-sort.e2e-spec.ts casos a-f en verde, con 3 países y 6 filas de traducción y count 3.
- #3 country.name buscable y ordenable en áreas administrativas y legal-entity: plantilla __module_name__.columns.ts.eta sin la rama de solo lectura; 4 ficheros columns.ts regenerados; e2e administrative-area-level-1-country-search-sort.e2e-spec.ts (5/5) y legal-entity-country-search-sort.e2e-spec.ts (4/4) en verde.
- #4 Semántica de idioma decidida por el propietario: idioma de la petición, y con * todas las traducciones; e2e country-i18n-search.e2e-spec.ts con es y en sembrados.
- #5 judgment-day con dos jueces en tres rondas, APPROVED; el CRITICAL de la ronda 1 (oráculo de ordenación sobre campos enmascarados) se corrigió en d091b04e8. /code-review high en contexto nuevo en la ronda 1. Conformidad con la spec y /security-review en contexto nuevo, hallazgos confirmados corregidos.
- Prueba manual del propietario el 2026-09-24 con pnpm dev desde el worktree: todo correcto.

Definition of Done: pnpm --filter @aurorajs.dev/core-back test pasa 1101/1101; prettier limpio en los 31 ficheros TypeScript del diff (commit 4104b514b formatea el único que fallaba); pnpm hr:lint-barrels no marca ningún fichero de la rama (los 55 avisos son de otros módulos).

PR abierto a main: https://github.com/avvale/aurora-catalyst/pull/294. Pendiente del propietario: publicar core-back 4.4.0 (tarea 11.2).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #294
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-23 22:38
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
