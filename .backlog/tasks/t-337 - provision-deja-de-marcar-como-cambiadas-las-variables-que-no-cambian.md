---
id: T-337
title: provision deja de marcar como cambiadas las variables que no cambian
status: Done
assignee: []
created_date: '2026-10-29T12:09:00Z'
updated_date: '2026-10-29T13:02:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:deploy
milestone: m-28
dependencies: []
references:
  - T-336
priority: low
type: bug
ordinal: 208001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: catalyst provision informa en cada pasada de que GRAPHQL_TYPE_PATH, DATABASE_QUERY_USER y DATABASE_QUERY_PASSWORD del backend han cambiado, y avisa de que hay que redesplegar, aunque no cambia nada. El aviso falso esconde un cambio real y se repetirá en development y production.

Evidencia: medido el 2026-10-29 en T-336 (QA de tradichem-pp-aurora, 194.164.160.215): dos pasadas seguidas informan de las tres como updated. En la tabla de Coolify las tres filas tienen valor vacío (longitud 0), los mismos flags que envía envVarBody (literal, runtime, sin buildtime ni multiline) y updated_at del 2026-10-19: el PATCH applications/{uuid}/envs/bulk no las persiste. La causa (qué valor envía provision y qué devuelve la API para esas filas) está sin medir.

Hecho cuando: una pasada de provision sin cambios en .env.quality informa de 0 variables cambiadas.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/deploy/domain/coolify-diff.ts
- packages/cli/test/deploy/coolify-desired-state.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La causa está medida contra la API de Coolify del servidor de QA: valor que envía provision y valor que devuelve GET applications/{uuid}/envs para las tres variables
- [x] #2 Un test de diffVariables reproduce el caso medido y falla antes del arreglo
- [x] #3 Dos pasadas seguidas de catalyst provision --env quality informan de 0 variables cambiadas en la segunda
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
Evidencia (2026-10-29):
- AC#1: backend/.env.quality.enc declara GRAPHQL_TYPE_PATH, DATABASE_QUERY_USER y DATABASE_QUERY_PASSWORD con valor vacío (longitud 0); GET applications/{uuid}/envs de quality-backend devuelve value: null y real_value: null en las filas main y preview, con los mismos flags. diffVariables comparaba null !== '' y las marcaba como updated.
- AC#2: test 'yields no change for an empty value that Coolify returns as null' en coolify-desired-state.test.ts falló antes del arreglo (3 items updated) y pasa después; suite del CLI: 4985 passing.
- AC#3: dos pasadas seguidas de provision --env quality con el CLI de la rama informan '0 application item(s) changed' las dos.
- Nota de entorno: IONOS_API_KEY del shell (otra cuenta) tapa la del .env del proyecto, porque dotenv no sobrescribe; y GITHUB_TOKEN inválido en el shell rompe gh. Se ejecutó con env -u IONOS_API_KEY GITHUB_TOKEN=.

DoD: suite del CLI 4985 passing; Prettier limpio en las líneas nuevas (los dos ficheros ya incumplían Prettier en main); hr:lint-barrels: 0 hallazgos en packages/cli (21 previos en backend/frontend, ajenos al diff); PR #575 a main. Revisión: juez ciego sin defectos y conformidad completa; /code-review medium: 4 hallazgos sin incidente o con premisa refutada por la medida, sin cambios.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #575
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T13:02:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
