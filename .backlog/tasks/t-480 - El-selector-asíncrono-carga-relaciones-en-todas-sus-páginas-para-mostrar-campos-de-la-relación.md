---
id: T-480
title: >-
  El selector asíncrono carga relaciones en todas sus páginas para mostrar
  campos de la relación
status: To Do
assignee: []
created_date: '2026-12-09T12:08:18Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:aurora
milestone: m-11
dependencies: []
references:
  - T-360
priority: medium
type: enhancement
ordinal: 353001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `useAsyncSearchList` no envía `relations` en `fetchPage`. Un selector asíncrono no puede mostrar un campo de una relación (p. ej. «código de campaña — nombre del producto»): cada búsqueda y cada «cargar más» devuelve la relación a `null`; solo la semilla del resolver (`initial`) la trae. La búsqueda por la relación ya funciona (`buildSearchWhere(q, ['code', 'product.name'])`).

Evidencia: proyecto consumidor tradichem-production-planning, tarea T-12 (selector de campaña en el formulario de evento de lote). `frontend/src/@aurora/lib/use-async-search-list.ts`: `fetchPage` construye `{ where, offset, limit, order }`. `useGraphqlPaginate` ya acepta `relations`. La plantilla con punto (`{product.name}`) es T-360: esta tarea adopta su solución y no la repite.

Hecho cuando: `UseAsyncSearchListConfig` acepta `relations` opcional y lo envía en todas las páginas; el punto 1 se entrega sin esperar a las decisiones del YAML ni del componente nuevo.

Alcance a explorar (`/openspec-explore`):
- Si el YAML debe declarar `relations` para los widgets relacionales (regla de oro 1: el YAML declara, el framework no infiere) o queda como personalización a mano.
- Componente «grid select en diálogo» (referencia: aurora-old `src/@aurora/components/grid-select-element/`) sobre la tabla de datos actual (TanStack + Spartan) y `use-graphql-paginate`. Es un artefacto arquitectónico: pasa la puerta de artefactos y espera el consentimiento del propietario antes de construirse.

Entrega: `catalyst upgrade`. Una aplicación generada recibe `frontend/src/@aurora/lib/use-async-search-list.ts` y su spec (espejo en `packages/cli/src/templates/frontend/application/src/@aurora/lib/`).

Artefactos nuevos permitidos: ninguno (el componente grid select necesita consentimiento explícito).

Test command: pnpm --filter aurora-front test --include=src/@aurora/lib/use-async-search-list.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/lib/use-async-search-list.ts
- packages/cli/src/templates/frontend/application/src/@aurora/lib/use-async-search-list.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 UseAsyncSearchListConfig acepta relations opcional con la misma forma que useGraphqlPaginate
- [ ] #2 fetchPage envía relations en la búsqueda y en «cargar más», con test que falla si se omite en cualquiera de las dos
- [ ] #3 Sin relations, la consulta enviada no cambia, con test que lo prueba
- [ ] #4 El espejo en packages/cli/src/templates/frontend/application/ es idéntico al fichero de frontend/
- [ ] #5 Decisión registrada: el YAML declara relations para widgets relacionales, o queda como personalización a mano, con el motivo
- [ ] #6 Componente grid select en diálogo: puerta de artefactos presentada al propietario y su respuesta registrada (construir, aplazar o descartar)
- [ ] #7 Procesos y reglas de negocio de aurora revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
