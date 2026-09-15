---
id: T-91
title: >-
  Endurecer el módulo de ciclos: lecturas acotadas y tipo del argumento de
  lanzamiento
status: In Progress
assignee: []
created_date: '2026-09-15 06:25'
updated_date: '2026-09-15 22:27'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-9
dependencies: []
references:
  - T-87
priority: medium
type: chore
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: dos asperezas del facturador que no rompen nada hoy pero escalan mal o esconden errores.

Evidencia: verificación de conformidad de T-87, 2026-09-15.
1. Las guardas de borrado del ciclo leen sin límite solo para comprobar si hay referencias (biller-delete-billing-cycle-by-id.handler.ts:44 y biller-delete-billing-cycles.handler.ts:82). Sobre el ciclo grande que el cliente describe, unas 200.000 facturas al mes, un intento de borrado materializa la población entera en memoria. Basta una lectura de un elemento. Aviso: hoy el ConflictException informa del recuento exacto de clientes y ejecuciones que referencian el ciclo. Una guarda que solo pregunte por existencia pierde esas cifras; decide entre un mensaje sin recuento o un count agregado, y justifica la elección.
2. El argumento cycle de la mutación de lanzamiento se declara String! y transporta un UUID (biller-billing-run.graphql:152). Un valor que no sea UUID llega a Postgres y produce un error de conversión con código 500 en lugar de un 400. La línea siguiente del mismo esquema ya usa runId: ID!, que es la convención del resto del fichero.

La tercera aspereza original, la suite de aceptación que no termina, se separó a su propia tarea porque necesita otro comando de test y el despachador solo admite uno.

Hecho cuando: las guardas preguntan por existencia sin traerse la población, y el argumento rechaza un valor mal formado antes de llegar a la base de datos.

Test command: pnpm --filter aurora-back test -- biller

Files to touch:
- backend/src/@app/biller/billing-cycle/application/delete/
- backend/src/@api/biller/billing-run/graphql/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Las dos guardas de borrado comprueban la existencia de referencias sin materializar la población completa
- [ ] #2 Un identificador de ciclo mal formado en el lanzamiento se rechaza como petición inválida, no como error de servidor
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 21:59
---
Bloqueado: el "Test command:" declarado no pasa la allowlist (test command no permitido): "pnpm --filter aurora-back test -- biller && pnpm --filter aurora-back test:e2e -- biller". Se admite solo la convención del repo — pnpm [--filter <pkg> | --dir <ruta>] [run] <test | cli:test | test:*> [args…] — sin metacaracteres de shell. Corrige la línea y vuelve a encolar.
---

created: 2026-09-15 22:18
---
Desbloqueada. Causa: yo mismo le puse un Test command con `&&` para encadenar la suite unitaria y la e2e, y `resolveTestCommand` (scripts/backlog/guards.ts:424) rechaza cualquier metacarácter de shell. Medido además que la allowlist admite un solo comando, y que la regla permanente del carril frontier (`Bash(pnpm --filter * test *)`) cubre `test -- biller` pero no `test:e2e`: el literal ` test ` no casa con ` test:e2e `. Por tanto los dos comandos no caben en la misma tarea. Reparación: T-91 conserva los AC 1 y 2 con su comando original, y el AC 3 (la suite de aceptación que no termina) pasa a una tarea propia con `test:e2e -- biller`. No había rama task/T-91: el bloqueo ocurrió en la guarda, antes de gastar un slot.
---
<!-- COMMENTS:END -->
