---
id: T-116
title: El handler de timestamp acepta la cadena que su columna no puede guardar
status: Done
assignee: []
created_date: '2026-09-17 17:16'
updated_date: '2026-09-17 23:20'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:core-back'
  - 'mode:supervised'
milestone: m-10
dependencies: []
references:
  - T-110
  - 'https://github.com/avvale/aurora-catalyst/pull/244'
  - 'https://github.com/avvale/aurora-catalyst/pull/251'
priority: low
type: bug
ordinal: 105500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una propiedad `type: timestamp` vive en una columna `bigint` y su forma canónica es un epoch numérico, pero su handler está invertido respecto a esa columna. Acepta una cadena ISO y la emite como texto ISO, que Postgres rechaza; y rechaza la cadena numérica, que Postgres sí guardaría. Quien declare el tipo y mande un ISO recibe un error crudo de base de datos en vez de un error de validación traducido.

Evidencia: medido el 2026-09-17 ejecutando el handler. `"2026-08-01T00:00:00Z"` pasa `validate` y `sanitize` devuelve la cadena `"2026-08-01T00:00:00.000Z"`; llevada a Postgres, `ERROR: invalid input syntax for type bigint`. `"1785542400000"` la rechaza `validate`, y Postgres la convierte a `bigint` sin problema. El número pasa intacto. Causa: el `sanitize` de `timestamp.type-handler.ts` es una copia literal del de `datetime.type-handler.ts`; el propio fichero ya documenta que retiró un `format()` copiado del mismo sitio. El spec solo fija el camino numérico: ningún test cubre la rama de cadenas. El escalar `GraphQLTimestamp` no tiene implementación, así que la cadena llega al handler sin filtro. Hoy ninguna propiedad de `blueprint/` declara este tipo, pero el framework lo distribuye.

Hecho cuando: el handler solo deja pasar lo que su columna puede guardar, y un valor que no es un epoch numérico se rechaza con un error de validación, nunca con un error de Postgres.

Eslabón sin medir: no se ejecutó Drizzle entre el handler y Postgres. Se asume que pasa la cadena tal cual; confirmarlo es parte de la tarea.

Test command: pnpm --filter @aurorajs.dev/core-back test

Files to touch:
- packages/core-back/src/modules/type-handlers/handlers/timestamp.type-handler.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Se confirma ejecutándolo qué hace Drizzle con una cadena en una columna bigint de modo number, que es el eslabón que la medición original dejó sin cerrar
- [x] #2 validate rechaza todo valor que no sea un número finito, con un error de validación y nunca con un error de Postgres
- [x] #3 sanitize no contiene ninguna rama que convierta una cadena o un Date a texto ISO
- [x] #4 Los tests nuevos fallan si la rama de cadenas vuelve: un ISO y una cadena numérica quedan cubiertos de forma explícita
- [x] #5 Si la decisión cambia qué acepta el tipo, la fila timestamp de la tabla How a date value travels en .claude/skills/catalyst-schema/types-reference.md se actualiza en el mismo cambio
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
## Registro de ejecución

- **Modo:** supervisada — `bc:core-back` está en `SUPERVISED_ONLY_PATHS`; ninguno de los dos carriles puede despacharla
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day + code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra (decisión de alcance sobre tres documentos fuera de los ficheros declarados)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #251
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-17 23:20
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
