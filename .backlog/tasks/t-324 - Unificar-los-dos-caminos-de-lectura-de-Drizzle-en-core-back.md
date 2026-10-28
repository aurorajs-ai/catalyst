---
id: T-324
title: Unificar los dos caminos de lectura de Drizzle en core-back
status: In Progress
assignee: []
created_date: '2026-10-28T18:41:00Z'
updated_date: '2026-10-28T22:03:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:core-back
dependencies:
  - T-162
references:
  - T-162
priority: medium
type: enhancement
ordinal: 196001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: DrizzleRepositoryBase.executeFindMany tiene dos motores de lectura. El motor core (db.select + attachRelations) y el motor rqb (connection.query[...].findMany) duplican la lógica de orden: resolveColumn en core y el callback D5 (buildScopedOrderByCallback) en rqb. La elección del motor está en drizzle.criteria.ts translate().

Evidencia: la duplicación ya produjo tres arreglos:
- 643e32679: un orden por una relación desconocida ordenaba en silencio por otra columna.
- d091b04e8: límite de saltos en el orden to-many, para igualarlo con core.
- 578528e22.

Hecho cuando: el paso 1 de toda lectura usa el core builder y el paso 2 usa attachRelations, con una sola lógica de orden. Costes sin medir que el diseño debe resolver: reescribir D5 para el core builder, el límite de 65 535 parámetros del IN cuando no hay limit, y una consulta más por cada lectura con relaciones.

Depende de T-162, porque las dos tareas cambian drizzle-base.repository.ts.

Test command: pnpm --filter @aurorajs.dev/core-back test

Files to touch:
- packages/core-back/src/infrastructure/persistence/drizzle/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La lectura con relaciones usa siempre dos pasos: el paso 1 con el core builder y el paso 2 con attachRelations
- [ ] #2 El orden por una relación to-one y to-many tiene una sola implementación, compartida por todas las lecturas
- [ ] #3 Las agregaciones siguen funcionando igual que hoy, con tests que lo prueban
- [ ] #4 El banco de carga de T-161 mide la página por defecto y la página profunda antes y después, sin regresión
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
En pausa hasta que termine T-328 (actualizar Drizzle a 1.0.0-rc.5). La rc.5 cambia relationsFilterToSQL/relationToSQL y la estrategia de rqb, que son la base del diseño, y el banco de T-161 tiene que medirse otra vez con rc.5 para que el criterio #4 compare la misma versión.
<!-- SECTION:NOTES:END -->
