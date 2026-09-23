---
id: T-182
title: Mostrar el nombre traducido de una entidad i18n a través de una relación
status: Done
assignee: []
created_date: '2026-09-22 21:11'
updated_date: '2026-09-23 09:45'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:framework'
dependencies: []
references:
  - T-180
  - T-129
priority: medium
type: feature
ordinal: 58001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una entidad con i18nStrategy table (hoy common/country) guarda sus campos traducidos en una tabla compañera. Cuando otro módulo la carga como relación, el nombre llega null: nadie pide la fila de traducción filtrada por idioma ni la aplana sobre la subrelación. Los listados de áreas administrativas y de sociedades muestran por eso el código ISO en lugar del nombre del país.
Evidencia: backend/test/acceptance/common/administrative-area-level-1-country-relation.e2e-spec.ts (name null a través de la relación, con traducción existente). coreAddI18nConstraintService.add solo escribe en la raíz (packages/core-back/src/infrastructure/i18n/core-add-i18n-constraint.service.ts:89-95). Las plantillas del CLI ya emiten add y el aplanado para la raíz; no para una relación. Incidentes: T-180 y T-129.
Hecho cuando: un módulo con una relación hacia una entidad i18n table muestra el campo traducido en el idioma de Content-Language, generado por el CLI a partir del YAML de destino. Buscar y ordenar por el campo traducido quedan fuera (alcance B); la primera tarea del cambio mide si la búsqueda por nombre en el listado propio de países falla hoy.

Test command: pnpm cli:test

Files to touch:
- openspec/changes/
- packages/core-back/src/infrastructure/i18n/
- packages/cli/src/templates/codegen/backend/
- packages/cli/src/generator/
- packages/cli/test/
- backend/src/@app/common/
- backend/src/@api/common/
- backend/src/@app/business-partner-portal/legal-entity/
- backend/src/@api/business-partner-portal/legal-entity/
- backend/test/acceptance/common/
- frontend/src/app/domains/admin/apps/common/
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un e2e con dos idiomas cargados muestra el nombre del país a través de una relación en el idioma de Content-Language, y en APP_FALLBACK_LANG sin cabecera
- [x] #2 El CLI emite la petición anidada y el aplanado en los handlers de lectura de un módulo cuya relación apunta a una entidad con i18nStrategy table, a partir del YAML de destino y sin nada nuevo en el YAML consumidor
- [x] #3 Los resolvers de lectura de ese módulo reciben Content-Language
- [x] #4 Los listados de áreas administrativas y de legal-entity vuelven a mostrar el nombre del país en lugar del código ISO
- [x] #5 Está medido y registrado si buscar un país por nombre en su propio listado falla hoy
- [x] #6 judgment-day con dos jueces y /code-review high en contexto fresco, hallazgos confirmados corregidos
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
Criterio 6 (2026-09-23): conformidad de especificación, security-review sin hallazgos, judgment-day con dos jueces y /code-review high en contexto fresco. Hallazgos verificados y corregidos: cabecera traducida explícita en la columna de relación solo de lectura; comentarios emitidos sin referencias a la tarea ni al diseño; test de orden de parámetros con tenant que puede fallar; tres escenarios e2e nuevos (idioma sin traducción, relación no pedida, país inexistente); alcance acotado a relaciones con clave foránea propia. Refutado: que falte el YAML de destino rompa la generación, porque generate ya exige que exista. Re-juicio de un juez: resuelto. M3 medido: buscar y ordenar países por nombre en su propio listado falla hoy en main (Unknown relational filter field name y error 42703); es el alcance B, fuera de este cambio.

## Registro de ejecución

- **Modo:** supervisada — toca packages/core-back y las plantillas del CLI, cambio SDD en modo automático
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #287

Pendiente tras el merge de la PR 287 y la publicación de core-back 4.3.0 (2026-09-23, verificado en el dist del paquete): subir la versión mínima de core-back del molde del CLI a ^4.3.0 (tarea 7.4 del cambio; el valor vive en scripts/packager, no en el espejo) y archivar el cambio de OpenSpec i18n-table-through-relations. Revisión visual de la columna País en el panel (tarea 6.5) a cargo del propietario.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: apply-phase
created: 2026-09-22 22:49
---
Evidence per acceptance criterion:
#1 — backend/test/acceptance/common/administrative-area-level-1-country-relation.e2e-spec.ts (Content-Language: en → en name; no header → es/fallback name) and backend/test/acceptance/business-partner-portal/legal-entity-country-relation.e2e-spec.ts (cross-BC case). Both GREEN.
#2 — packages/cli/src/generator/domain/cross-schema-resolver.ts:getI18nTableRelations (new helper) consumed by the four handler templates under packages/cli/src/templates/codegen/backend/@app/__module_name__/application/{find,get,paginate}/*.eta (guarded add()) and the matching *.service.ts.eta (flatten<Relation>I18n). packages/core-back/src/infrastructure/i18n/core-add-i18n-constraint.service.ts now walks a dotted path. No new YAML key.
#3 — the 8 read resolver/controller templates under packages/cli/src/templates/codegen/backend/@api/__module_name__/{resolvers,controllers}/*.eta gained @ContentLanguage() gated on the same boolean (needsContentLanguage).
#4 — regenerated consumers: frontend/src/app/domains/admin/apps/common/administrative-area-level-{1,2,3}/administrative-area-level-{1,2,3}.columns.ts and .../business-partner-portal/legal-entity/legal-entity.columns.ts now show country.name, display-only (no sortable/searchable/filterable).
#5 — design.md § Measurements M3: measured (throwaway e2e, not committed) — where by name -> 'Unknown relational filter field'; order by name -> Postgres 42703 'column d0.name does not exist'. Not fixed (non-goal), reported for the owner to decide on scope B.
#6 left unticked — judgment-day + /code-review high run by the orchestrator in fresh context, not by this implementer.

DoD: #1 pnpm cli:test green (3131 passing); pnpm --filter @aurorajs.dev/core-back test green (1051 passing); pnpm --filter aurora-back test green (2190 passing); e2e specs green. #2 prettier --check clean on all changed files; hr:lint-barrels passed on every commit (pre-commit hook). #3 all 6 AC ticked above with evidence. #4 intentionally left to the owner (workspace rule: this implementer does not push or open the PR).
---

created: 2026-09-23 07:13
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
