---
id: T-470
title: >-
  Cortar el ciclo de imports de las listas generadas con el barrel del módulo
  destino (NG0919)
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-02T21:54:44Z'
updated_date: '2026-12-02T22:35:48Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
dependencies: []
priority: high
type: bug
ordinal: 343001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el detalle de una sociedad (/business-partner-portal/legal-entity/edit/:id) no se abre; Angular lanza NG0919 (dependencia circular). La plantilla de listas del generador importa el `<X>_LIST_CONFIG` de otro módulo desde su barrel completo, que reexporta `features/`. Si el detalle de X embebe esa lista, se cierra un ciclo detalle → lista → barrel de X → detalle.

Evidencia: medido en el chunk de desarrollo `chunk-GHJRF4SR.js` (2026-12-02): `LegalEntityExtractionFieldListComponent` se define después de `LegalEntityDetailComponent`, cuyo array `dependencies` la lee aún `undefined`. Origen: `legal-entity-extraction-field-list.component.ts:63` (`from '../../legal-entity'`); el mismo ciclo existe en `legal-entity-contact-list.component.ts:53` y hoy no falla solo por el orden del chunk. La plantilla emite ese import en los bloques de opciones embebidas y de fuentes de filtro.

Hecho cuando: la plantilla importa el `_LIST_CONFIG` de otro módulo desde su sub-barrel `data-access` (permitido por HR-BARRELS-005, caso 2), las listas generadas lo reflejan y el detalle de la sociedad abre sin NG0919.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta
- packages/cli/test/codegen/frontend/
- packages/cli/src/templates/frontend/
- frontend/src/app/domains/admin/apps/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La plantilla de listas emite el _LIST_CONFIG de otro módulo desde '<módulo>/data-access' en los bloques de opciones embebidas y de fuentes de filtro, con un test de la plantilla que falla sin el cambio
- [x] #2 Las listas generadas de frontend/ y de las plantillas de paquetes importan el _LIST_CONFIG de otro módulo desde su sub-barrel data-access
- [x] #3 El detalle de una sociedad en /business-partner-portal/legal-entity abre sin NG0919, comprobado en el navegador
- [x] #4 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #5 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios:
- #1: plantilla L361-376 y L390; tests embed-relation-options.test.ts:96,164 y list-relation-filter-sources.test.ts:116-128. Los 4 fallan con la plantilla de main.
- #2: 34 listas de frontend/ y 17 copias del espejo (packager). No queda ningún `_LIST_CONFIG` de otro módulo importado desde un barrel raíz.
- #3: app del worktree. El detalle abre, las 3 pestañas cargan sus tablas y la consola no muestra errores (2026-12-02).
- #4: sin cambios. `cli` no tiene processes.yaml ni catálogo de reglas en blueprint/.
- #5: sin cambios. La documentación solo muestra imports del list-config del propio módulo, y la spec frontend-module-generator ya admite el sub-barrel público.

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva con diagnóstico en el navegador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #815
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-02T22:35:48Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
