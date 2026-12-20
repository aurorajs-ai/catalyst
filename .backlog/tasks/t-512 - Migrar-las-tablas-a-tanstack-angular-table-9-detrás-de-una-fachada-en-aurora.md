---
id: T-512
title: Migrar las tablas a @tanstack/angular-table 9 detrás de una fachada en @aurora
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-20T09:01:03Z'
updated_date: '2026-12-20T09:01:07Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:framework
  - bc:cli
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/885
priority: medium
type: chore
ordinal: 384001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la PR #885 de Dependabot sube `@tanstack/angular-table` de 8.21 a 9.3 y no puede integrarse. La v9 rediseña la API: cada tipo lleva un parámetro `TFeatures`, la tabla se crea con `injectTable` y registra sus features y row models, el estado de columnas fijadas pasa de `left/right` a `start/end` y el estado se lee con `table.atoms`.

Evidencia: medido en el worktree `chore-tanstack-table-9`: `ng build` con la v9 da ~1300 errores de tipos en 187 ficheros; 153 son código generado por 4 plantillas `.eta` de la CLI y 34 están en `frontend/src/@aurora`. Ninguna tabla usa features fuera del conjunto común (ordenación, paginación, filtrado, visibilidad, orden y fijado de columnas, selección).

Decisión (explore): fachada en `@aurora/components/data-table` (opción «A ampliada»). `@aurora` es el único sitio que conoce TanStack: define el conjunto común de features y exporta `AuroraCellContext<T, V>` y equivalentes de `flexRenderComponent` e `injectFlexRenderContext`. El código generado importa solo de `@aurora`. Sin parámetro de features por ahora (YAGNI).

Hecho cuando: `frontend` compila y pasa sus tests con `@tanstack/angular-table` 9, las plantillas generan código sin imports de `@tanstack`, y los módulos generados del repositorio están regenerados.

Test command: pnpm --filter aurora-front test --watch=false

Files to touch:
- frontend/package.json
- pnpm-lock.yaml
- frontend/src/@aurora/components/data-table/
- frontend/src/@aurora/composables/
- frontend/src/@aurora/components/grid-pick-dialog/
- frontend/src/@aurora/components/grid-select-multiple-elements/
- frontend/src/@aurora/components/status-badge/
- frontend/src/@aurora/modules/report-viewer/
- packages/cli/src/templates/codegen/frontend/module/
- frontend/src/app/domains/
- packages/cli/src/templates/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 @tanstack/angular-table ^9.3 en frontend/package.json; ng build de frontend sin errores
- [ ] #2 @aurora/components/data-table exporta la fachada: conjunto común de features, AuroraCellContext y equivalentes de flexRenderComponent e injectFlexRenderContext
- [ ] #3 Ningún fichero fuera de frontend/src/@aurora importa @tanstack/angular-table
- [ ] #4 Las 4 plantillas .eta del módulo frontend generan código que importa solo de @aurora
- [ ] #5 Módulos generados del repositorio regenerados con catalyst generate y espejo de la CLI regenerado con publish.mjs
- [ ] #6 Tests de frontend y de la CLI en verde
- [ ] #7 Procesos y reglas de negocio de framework revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #8 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #9 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
