---
id: T-337
title: provision deja de marcar como cambiadas las variables que no cambian
status: In Progress
assignee: []
created_date: '2026-10-29T12:09:00Z'
updated_date: '2026-10-29T12:11:00Z'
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
- [ ] #1 La causa está medida contra la API de Coolify del servidor de QA: valor que envía provision y valor que devuelve GET applications/{uuid}/envs para las tres variables
- [ ] #2 Un test de diffVariables reproduce el caso medido y falla antes del arreglo
- [ ] #3 Dos pasadas seguidas de catalyst provision --env quality informan de 0 variables cambiadas en la segunda
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
