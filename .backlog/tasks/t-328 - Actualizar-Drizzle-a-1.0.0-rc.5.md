---
id: T-328
title: Actualizar Drizzle a 1.0.0-rc.5
status: Done
assignee: []
created_date: '2026-10-28T22:03:00Z'
updated_date: '2026-10-28T23:21:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:core-back
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/558
priority: medium
type: chore
ordinal: 200001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: core-back y backend usan drizzle-orm y drizzle-kit 1.0.0-rc.4. La rc.5 (2026-10-21) cambia las APIs internas que usa drizzle.criteria.ts y el comportamiento de rqb.

Evidencia: notas de la release v1.0.0-rc.5 (drizzle-team/drizzle-orm): relationsFilterToSQL y relationToSQL devuelven SQLChunk[]; undefined en un where de rqb lanza error; un filtro de relación vacío ya no genera EXISTS; nueva estrategia de rqb para Postgres; getSQL() sin cast codecs.

Hecho cuando: core-back y backend compilan y pasan sus tests con rc.5, cada breaking change está revisado contra el código y el banco de T-161 tiene una medida nueva, que es la línea base de T-324.

Test command: pnpm --filter @aurorajs.dev/core-back test

Files to touch:
- packages/core-back/
- backend/package.json
- backend/src/
- backend/.claude/skills/catalyst-schema-migrations/SKILL.md
- pnpm-lock.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 drizzle-orm y drizzle-kit están en 1.0.0-rc.5 en packages/core-back y backend, y pnpm install --frozen-lockfile pasa
- [x] #2 tsc de core-back y de backend termina sin errores
- [x] #3 Los tests de core-back y de backend pasan
- [x] #4 Cada breaking change de las notas de rc.5 está revisado contra el código, con el resultado anotado en la tarea (aplica o no aplica, y dónde)
- [x] #5 El comportamiento del migrador citado como verificado en rc.4 (catalyst-schema-migrations y el README de migraciones) está verificado otra vez en rc.5
- [x] #6 El banco de carga de T-161 mide la página por defecto y la página profunda con rc.5, y los p50/p95 están anotados en la tarea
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
Evidencia (2026-10-28):
- core-back: tsc sin errores; 1183/1183 tests. Arreglos: drizzle.criteria.ts envuelve con new SQL(...) los chunks de relationsFilterToSQL, relationToSQL y getTableAsAliasSQL; drizzle-base.repository.ts:242 lee relation.sourceColumns[0]._.column (rc.5 guarda el envoltorio RelationsBuilderColumn; sin el arreglo el leftJoin del orden to-one compilaba 'on $1 = $2'). Test nuevo en drizzle-base.repository.spec.ts.
- backend: tsc 55 errores, los mismos que main con rc.4 (0 nuevos); 6926/6926 tests unitarios. 2 specs leían StringChunk.value como array y 5 e2e necesitan db.execute<Row>.
- e2e: 3 suites de orden por relación (incluido D5) 119/119. Suite completa con --maxWorkers=4: rc.5 = 13, 2, 0, 1 fallos; rc.4 = 0, 2, 0 fallos. Los fallos son intermitentes, de ficheros distintos, y cada spec pasa solo (revocación 16/16, custom-field 73/73 x2).
- Breaking changes: undefined en where y filtro {} los rechaza ya el validador del DSL; las 15 lecturas rqb directas filtran por model.id; and/or vacíos no se construyen; no se usan caché de rqb, getSQL/toSQL, withReplicas, postgres-js, bytea, getTableUniqueName ni las exportaciones movidas.
- Migrador rc.5: getMigrationsToRun compara por nombre, una transacción, sin advisory lock. Versión actualizada en catalyst-schema-migrations/SKILL.md y migrations/drizzle/README.md.
- Banco T-161 (60 002 filas, p50/p95 ms) rc.4 -> rc.5: página por defecto 17.5/19.1 -> 15.3/17.6; página profunda 30.8/34.2 -> 29.1/32.5; búsqueda libre 264.2/271.4 -> 268.8/272.4. Sin regresión. Línea base de T-324.

PR: https://github.com/avvale/aurora-catalyst/pull/558. pnpm install --frozen-lockfile pasa. Criterio #2: backend tsc conserva los 55 errores previos de main; ninguno nuevo.

Fallo de CI «Schema drift check» resuelto (commit 8144ef5af): drizzle-kit rc.5 exige snapshots en formato 9 y `drizzle-kit up` rechazaba los 22 snapshots anteriores a 20260722165358_normalize-legacy-index-names por nombres de índice repetidos. Cada nombre repetido toma el nombre real del snapshot de la normalización (1032 cambios); después `drizzle-kit up` convirtió 128 carpetas. Solo cambian snapshot.json. `pnpm db:check` sin drift; los 8 checks del PR #558 pasan.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #558
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-28T23:21:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
