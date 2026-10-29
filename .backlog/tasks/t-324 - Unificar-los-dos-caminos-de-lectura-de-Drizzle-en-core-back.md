---
id: T-324
title: Unificar los dos caminos de lectura de Drizzle en core-back
status: Done
assignee: []
created_date: '2026-10-28T18:41:00Z'
updated_date: '2026-10-29T08:01:00Z'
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
- [x] #1 La lectura con relaciones usa siempre dos pasos: el paso 1 con el core builder y el paso 2 con attachRelations
- [x] #2 El orden por una relación to-one y to-many tiene una sola implementación, compartida por todas las lecturas
- [x] #3 Las agregaciones siguen funcionando igual que hoy, con tests que lo prueban
- [x] #4 El banco de carga de T-161 mide la página por defecto y la página profunda antes y después, sin regresión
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
En pausa hasta que termine T-328 (actualizar Drizzle a 1.0.0-rc.5). La rc.5 cambia relationsFilterToSQL/relationToSQL y la estrategia de rqb, que son la base del diseño, y el banco de T-161 tiene que medirse otra vez con rc.5 para que el criterio #4 compare la misma versión.

Evidencia de los criterios (cambio OpenSpec unify-drizzle-read-paths, rama task/T-324):
- AC #1: executeFindMany/executeFindFirst ejecutan siempre buildSelect y después attachRelations; el único findMany rqb está en attachRelations. Tests: drizzle-base.repository.spec.ts (bloque two-step reads), drizzle.repository.spec.ts (offset 0 y offset 10).
- AC #2: classifyOrderClause y buildOrderExpressions son el único camino de orden (to-one por leftJoin, to-many por subconsulta correlacionada en core). Specs con PgDialect real en drizzle.criteria.spec.ts. e2e de orden por relación: 119/119.
- AC #3: specs de regresión de agregaciones escritas antes del cambio (SQL exacto, max/min/sum con null, coerción numérica, rechazo de aggregation+relations).
- AC #4: banco T-161, 60 002 filas, tres parejas alternas con la máquina libre. Mediana de p50 antes → después (ms): página por defecto 12.6 → 12.5; estado 30.3 → 30.2; sociedad 13.3 → 13.5; fechas 10.0 → 10.8 (+8 %); importes 23.2 → 23.1; búsqueda 255.2 → 253.3; página profunda 30.3 → 29.1. Ningún escenario supera el 10 %.
- Puertas: conformidad con la spec sin ausencias; /security-review sin hallazgos; judgment-day (2 jueces) y /code-review high: 1 hallazgo verificado (tests debilitados), corregido y revisado otra vez. JUDGMENT: APPROVED.
- core-back 1201/1201 tests y tsc limpio; backend 6926/6926 tests y los mismos 55 errores de tsc que main; test:packager 366/366.

PR: https://github.com/avvale/aurora-catalyst/pull/560

## Registro de ejecución

- **Modo:** supervisada — toca packages/core-back/, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #560
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T08:01:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
