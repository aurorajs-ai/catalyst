---
id: T-528
title: >-
  El test de scroll de async-multiple-search-select deja de fallar de forma
  intermitente
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-23T17:35:15Z'
updated_date: '2026-12-23T17:47:11Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:framework
dependencies: []
references:
  - T-524
priority: low
type: bug
ordinal: 400001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el test «keeps the active row and the scroll position when the host appends a page» falla de forma intermitente al ejecutar la suite completa del frontend con la máquina cargada. Da falsos rojos y obliga a repetir la suite.

Evidencia: dos fallos el 2026-12-23 (12:06 y 18:28) en la suite completa, con el mismo error: scrollIntoView no debía llamarse y se llamó (4 veces en el segundo). Solo, el fichero pasa 2 de 2 (35 tests). Ningún fallo de este test en los 3 últimos fallos de app-unit-tests en la CI. Fichero: async-multiple-search-select.component.spec.ts:422. Hipótesis sin confirmar: el espía es global (Element.prototype) y cuenta un desplazamiento pendiente de un paso anterior.

Hecho cuando: la causa está demostrada y corregida en su origen, sea del test o del componente. Fuera de alcance: reintentos o tiempos de espera más largos.

Test command: pnpm --filter aurora-front test --watch=false --include=src/@aurora/components/async-multiple-search-select/async-multiple-search-select.component.spec.ts

Files to touch:
- frontend/src/@aurora/components/async-multiple-search-select/async-multiple-search-select.component.ts
- frontend/src/@aurora/components/async-multiple-search-select/async-multiple-search-select.component.spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El fallo se reproduce y se demuestra si la causa está en el test o en el componente
- [ ] #2 El test pasa 20 ejecuciones seguidas con la máquina cargada
- [x] #3 El test falla si el componente desplaza la lista cuando el host añade una página
- [x] #4 Procesos y reglas de negocio de `framework` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencias de los criterios (main en c930d5423e; la corrección ya estaba integrada con el PR #23, commit d312db39bf):

- AC1: la causa está en los tests, no en el componente. command-palette.component.spec.ts y command-palette-i18n.spec.ts dejaban un vi.fn() en Element.prototype.scrollIntoView. Angular ejecuta los specs con isolate: false y vi.spyOn devuelve el mock existente con sus llamadas anteriores. Con cada spec antiguo ejecutado antes, el test falla: «called 4 times» (async-multiple-search-select.component.spec.ts:437). Con los specs corregidos, pasa (80/80 y 38/38).
- AC3: con el componente alterado para desplazar la fila activa al añadir una página, falla solo este test (1 de 35). Alteración revertida; 35/35 en verde.
- AC4: sin cambios. processes:validate (9 ficheros) y br:validate (46 ficheros, 0 errores) en verde; no existe blueprint/framework y la corrección solo toca specs.
- AC2: pendiente del resultado de 20 ejecuciones con carga.
<!-- SECTION:NOTES:END -->
