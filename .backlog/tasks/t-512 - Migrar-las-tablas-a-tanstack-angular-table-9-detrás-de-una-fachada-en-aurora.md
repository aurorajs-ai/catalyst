---
id: T-512
title: Migrar las tablas a @tanstack/angular-table 9 detrás de una fachada en @aurora
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-20T09:01:03Z'
updated_date: '2026-12-20T16:01:55Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:framework
  - bc:cli
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/922
  - https://github.com/aurorajs-ai/docs/pull/57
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
- [x] #1 @tanstack/angular-table ^9.3 en frontend/package.json; ng build de frontend sin errores
- [x] #2 @aurora/components/data-table exporta la fachada: conjunto común de features, AuroraCellContext y equivalentes de flexRenderComponent e injectFlexRenderContext
- [x] #3 Ningún fichero fuera de frontend/src/@aurora importa @tanstack/angular-table
- [x] #4 Las 4 plantillas .eta del módulo frontend generan código que importa solo de @aurora
- [x] #5 Módulos generados del repositorio regenerados con catalyst generate y espejo de la CLI regenerado con publish.mjs
- [x] #6 Tests de frontend y de la CLI en verde
- [x] #7 Procesos y reglas de negocio de framework revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #8 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #9 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
## Evidencia de los criterios de aceptación

- #1: `@tanstack/angular-table ^9.3.0` en `frontend/package.json`; `ng build` OK.
- #2: `frontend/src/@aurora/components/data-table/lib/table-engine.ts` exporta `auroraTableFeatures`, `AuroraCellContext` y demás tipos `Aurora*`, `auroraRenderComponent`, `injectAuroraRenderContext` y `AuroraRender`.
- #3: `grep` de `@tanstack/angular-table` fuera de `frontend/src/@aurora`: 0 imports (solo `package.json` y un `SKILL.md`).
- #4: las 4 plantillas `.eta` (columns, list.component, list-actions-cell, list-translations-cell) importan solo de `@aurora`.
- #5: módulos generados regenerados con `catalyst generate`; mirror regenerado con `scripts/packager/publish.mjs` (último sync en 5623402711).
- #6: frontend 321 ficheros / 4890 tests en verde; CLI 5788 tests en verde; `cli:build` OK.
- #7: framework — sin cambios. `blueprint/framework` no tiene catálogo de procesos ni de reglas; el diff no toca backend.
- #8: cli — sin cambios. `blueprint/cli` no tiene catálogo; los ficheros de reporting tocados no cambian export ni validación de config (BR-REPORT-013/015 se mantienen).
- #9: actualizada aurorajs-ai/docs#57 (guía nueva `upgrade-the-table-engine` EN/ES y cuatro páginas de conceptos).
- DoD #2: Prettier en verde sobre los 277 ficheros del diff tras formatear 6 (commit 5623402711); `hr:lint-barrels` exit 2, solo HR-BARRELS-005 informativo en ficheros generados.

## Registro de ejecución

- **Modo:** supervisada — cambio de framework (`frontend/src/@aurora`) y de plantillas de la CLI, con verificación en navegador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day (2 rondas) y code-review high (1 ronda)
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra (login en el navegador; permiso de informes en la BD de desarrollo)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #922
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-20T16:01:55Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
