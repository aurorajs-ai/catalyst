---
id: T-473
title: >-
  Cortar el ciclo de imports de los resolvers generados con el barrel del módulo
  destino (NG0919)
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-03T19:10:34Z'
updated_date: '2026-12-03T20:17:59Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
dependencies: []
references:
  - T-470
priority: high
type: bug
ordinal: 346001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el detalle de un business partner (/business-partner-portal/business-partner/edit/:id) no se abre; Angular lanza NG0919 (dependencia circular). La plantilla de resolvers del generador importa el `<X>_LIST_CONFIG` de otro módulo desde su barrel raíz, que reexporta `features/`. T-470 corrigió solo la plantilla de listas.

Evidencia: ciclo medido el 2026-12-03: `business-partner.resolvers.ts:28` importa `'../../legal-entity'` → `legal-entity-detail.component.ts:57-60` importa `'../../business-partner'` → `business-partner/features` → detalle. Hay 23 resolvers generados en frontend/ con el mismo patrón.

Hecho cuando: la plantilla de resolvers importa el `_LIST_CONFIG` de otro módulo desde su sub-barrel `data-access` (HR-BARRELS-005, caso 2), los resolvers generados lo reflejan y el detalle del business partner abre sin NG0919.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta
- packages/cli/test/codegen/frontend/
- packages/cli/src/templates/frontend/
- frontend/src/app/domains/admin/apps/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La plantilla de resolvers emite el _LIST_CONFIG de otro módulo desde '<módulo>/data-access', con un test de la plantilla que falla sin el cambio
- [x] #2 Los resolvers generados de frontend/ y de las plantillas de paquetes importan el _LIST_CONFIG de otro módulo desde su sub-barrel data-access
- [x] #3 El detalle de un business partner en /business-partner-portal/business-partner abre sin NG0919, comprobado en el navegador
- [x] #4 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia de los criterios:
- #1: plantilla resolvers.ts.eta L52-59 (`<destino>/data-access`, mismo BC y otro BC); test nuevo resolver-list-config-import-path.test.ts:48,55, rojo sin el cambio (0 pasan, 2 fallan) y verde con él.
- #2: 23 resolvers de frontend/ y 11 copias del espejo; ningún resolver importa ya el _LIST_CONFIG de otro módulo desde un barrel raíz. `node scripts/packager/publish.mjs` no deja deriva.
- #3: el usuario editó un business partner en la app del worktree (:4222) sin NG0919 (2026-12-03).
- #4: sin cambios. `cli` no tiene processes.yaml ni catálogo de reglas en blueprint/.
- #5: sin cambios. La documentación no muestra imports de _LIST_CONFIG de otro módulo desde un barrel raíz.

Suite completa de la CLI: 5403 pasan, 0 fallan.

## Registro de ejecución

- **Modo:** supervisada — criterio de comprobación visual en el navegador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #818
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-03T20:17:59Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
