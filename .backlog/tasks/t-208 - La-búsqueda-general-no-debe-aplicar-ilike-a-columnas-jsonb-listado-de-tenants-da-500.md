---
id: T-208
title: >-
  La búsqueda general no debe aplicar ilike a columnas jsonb (listado de tenants
  da 500)
status: Done
assignee: []
created_date: '2026-09-27 17:07'
updated_date: '2026-09-27 20:37'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:iam'
dependencies: []
references:
  - T-201
priority: medium
type: bug
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: escribir cualquier texto en el buscador del listado de tenants de IAM devuelve un error 500. La búsqueda general aplica `ilike` a todas las columnas `searchable: true`, y `logo` es `jsonb`: Postgres responde `operator does not exist: jsonb ~~* unknown`.

Evidencia: sesión de T-201 (2026-09-27). `iamPaginateTenants` con el término `asdf` falla en `select count(*) from "iam_tenant" where ... or ("iam_tenant"."logo" ilike $4) ...`. Medido por separado: la condición de `logo` es la única que falla; `name`, `code`, `managed_by` y las relaciones funcionan. `frontend/src/app/domains/admin/apps/iam/tenant/tenant.columns.ts:64-72` declara `logo` con `searchable: true`, igual en `origin/main` (es anterior a T-201). El componente de campos personalizados ya fuerza `searchable: false` por tipo (`@aurora/components/data-table/lib/merge-custom-field-columns.ts:68`), pero las columnas generadas desde el YAML no tienen esa guarda.

Hecho cuando: el generador no emite `searchable: true` para una propiedad cuyo tipo no admite `ilike` (como `jsonb`), la plantilla lo cubre con un test, y el listado de tenants busca sin error. Revisar en el mismo paso si otras columnas generadas del repo tienen el mismo problema.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/
- frontend/src/app/domains/admin/apps/iam/tenant/tenant.columns.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Buscar texto en el listado de tenants de IAM devuelve resultados sin error
- [x] #2 La plantilla de columnas del CLI no emite searchable true para propiedades jsonb, con un test que falla si vuelve a emitirlo
- [x] #3 Las columnas ya generadas en el repo con el mismo problema quedan corregidas o listadas en la tarea
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Localizar la causa raiz en UNACCENT_MAP.jsonb, dejada true a proposito en T-183 pendiente de este incidente. TDD: extender el fixture y el test existente de T-183 con un caso jsonb, confirmar rojo, corregir config.ts a false, confirmar verde con pnpm cli:test. Corregir a mano la columna logo ya generada en tenant.columns.ts, que lleva cabecera aurora-catalyst-generated. Auditar el resto del repo por el mismo defecto en otras columnas jsonb generadas y listar los casos fuera del alcance declarado de ficheros en vez de ampliarlo. Revision con un juez ciego en contexto limpio mas code-review medium antes de cerrar.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1: causa raiz confirmada y cerrada. UNACCENT_MAP.jsonb en packages/cli/src/generator/domain/config.ts pasa de true a false; isUnaccentProperty ya no marca logo como searchable en frontend/src/app/domains/admin/apps/iam/tenant/tenant.columns.ts. Revision independiente confirmo que el backend compila iLike sin gate por tipo (core-back query-dsl-validator.ts y drizzle.criteria.ts), asi que el flag del frontend es la unica puerta y queda cerrada.

AC2: test de regresion anadido en packages/cli/test/codegen/frontend/json-column-search-eligibility.test.ts, caso jsonb scalar column is NOT emitted searchable sobre una propiedad logoMeta anadida al fixture jsonb. Confirmado en rojo antes del fix (3417 passing, 1 failing) y en verde despues (3418 passing, 0 failing) con pnpm cli:test. El test renderiza la plantilla real via render(), asi que revertir UNACCENT_MAP.jsonb a true lo vuelve a romper.

AC3: revision completa de las 22 yaml con type jsonb en blueprint, cruzada con cada columns.ts generado. Corregido en este diff: iam tenant logo. Encontrados con el mismo defecto y NO corregidos aqui, por quedar fuera de Files to touch: business-partner-portal supplier-document, propiedad file en linea 139 de supplier-document.columns.ts y propiedad ocrData en linea 289, ambas jsonb con searchable true todavia activo y alcanzable. Tambien production-planning production-order-position, propiedad equipments en linea 123, jsonb con searchable true en el literal pero ya filtrada de ambos arrays exportados por una region de AI customizations, por lo que hoy no es alcanzable en runtime aunque el literal siga mal. Verificado por una revision adversarial independiente en contexto limpio. Quedan listados aqui como follow up, no como tarea nueva, siguiendo la clausula corregidas o listadas del criterio.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-208/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-27 17:48
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/333
---

created: 2026-09-27 20:37
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
