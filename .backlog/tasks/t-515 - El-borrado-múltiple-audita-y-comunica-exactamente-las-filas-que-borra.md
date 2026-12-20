---
id: T-515
title: El borrado múltiple audita y comunica exactamente las filas que borra
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-20T10:32:20Z'
updated_date: '2026-12-20T12:05:38Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
milestone: m-25
dependencies:
  - T-513
references:
  - T-513
priority: high
type: bug
ordinal: 387001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el borrado múltiple lee las filas con toda la consulta del cliente (aggregation, limit, offset) para la auditoría de pivotes y para la respuesta y el evento `<bc>.<module>.deleted`, pero el DELETE borra todas las filas que cumplen `where`. Un cliente con permiso de borrado puede borrar sin dejar auditoría de pivotes, y los listeners reciben un conjunto distinto del borrado.

Evidencia: hallazgos de /code-review medium en T-513 (2026-12-20), verificados leyendo código, ataque NO ejecutado: packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-catalyst.repository.ts:794-797 y drizzle.repository.ts:771-772 (readModels de deletingAggregateHook con mergedStatement); handler generado, p. ej. backend/src/@app/common/country/application/delete/common-delete-countries.handler.ts:28 (getService.main(queryStatement, constraint)). Misma familia que T-513.

Hecho cuando: la auditoría, la respuesta y el evento del borrado múltiple contienen exactamente las filas que el DELETE elimina.

Test command: pnpm cli:test

Files to touch:
- packages/core-back/src/infrastructure/persistence/drizzle/repositories/
- packages/cli/src/templates/codegen/backend/@app/__module_name__/application/delete/
- packages/cli/src/templates/backend/
- packages/cli/test/
- backend/src/@app/
- backend/test/acceptance/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una prueba e2e demuestra si una aggregation, limit u offset del cliente en un borrado múltiple deja filas borradas sin auditoría de pivotes; el resultado queda en las notas
- [ ] #2 Una prueba e2e demuestra si la respuesta y el evento <bc>.<module>.deleted del borrado múltiple difieren de las filas borradas; el resultado queda en las notas
- [ ] #3 Si un fallo no se reproduce, su parte se cierra con esa evidencia y sin cambios de código
- [ ] #4 La lectura de deletingAggregateHook del delete() masivo usa solo where, en DrizzleRepository y DrizzleCatalystRepository
- [ ] #5 La plantilla del handler de borrado múltiple devuelve y emite solo las filas que cumplen where; una prueba del generador falla con la plantilla anterior; las copias de backend/src/@app quedan corregidas
- [ ] #6 Las notas indican cómo llega el arreglo a los proyectos ya instalados
- [ ] #7 Procesos y reglas de negocio de cli revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
