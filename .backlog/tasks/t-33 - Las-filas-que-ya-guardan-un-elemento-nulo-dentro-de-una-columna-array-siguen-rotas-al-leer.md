---
id: T-33
title: >-
  Las filas que ya guardan un elemento nulo dentro de una columna array siguen
  rotas al leer
status: To Do
assignee: []
created_date: '2026-09-09 17:21'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:database'
dependencies: []
references:
  - T-29
priority: medium
type: bug
ordinal: 39000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
T-29 (PR #122) cerro la puerta de entrada: ArrayTypeHandler rechaza un elemento nulo al escribir. No toco lo que ya estaba guardado. Medido el 2026-09-08 en AU-2: iam_account.d_tenants tenia 12 nulos de 15.

Esas filas siguen rompiendo su propia lectura. Si el SDL declara [ID!]!, un solo elemento nulo propaga la no-nulidad y anula el objeto entero, con HTTP 200 y el detalle en errors. El path del error apunta al indice, que es lo que distingue "el array es nulo" de "un elemento lo es".

Entregable: la lista medida de columnas array con elementos nulos hoy, y una migracion declarativa que limpie las filas afectadas.

Dos avisos que no debes saltarte:
- El descubrimiento necesita una consulta de solo lectura al catalogo. Un worker headless no la tiene: es la capacidad de T-9, hoy bloqueada. Mientras no exista, la consulta la ejecuta una persona desde el checkout principal, como se hizo en T-6.3. No adivines el alcance.
- Decide que hace la limpieza cuando el array queda vacio al quitar los nulos, y si esa columna admite un array vacio. Mira el schema de cada columna afectada; no lo asumas.

Artefactos nuevos permitidos: ninguno.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/database/migrations/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe la lista medida de tablas y columnas array con elementos nulos, con su recuento real, no una estimacion
- [ ] #2 Una migracion declarativa elimina los elementos nulos de las columnas afectadas y es idempotente
- [ ] #3 Queda escrito que hace la limpieza cuando el array queda vacio, y por que esa decision es correcta para cada columna afectada
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
