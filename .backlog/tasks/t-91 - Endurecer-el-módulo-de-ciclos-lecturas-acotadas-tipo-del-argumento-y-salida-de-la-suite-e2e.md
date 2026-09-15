---
id: T-91
title: >-
  Endurecer el módulo de ciclos: lecturas acotadas, tipo del argumento y salida
  de la suite e2e
status: Blocked
assignee: []
created_date: '2026-09-15 06:25'
updated_date: '2026-09-15 21:59'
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
Problema: tres asperezas del facturador que no rompen nada hoy pero escalan mal o esconden errores.

Evidencia: verificación de conformidad de T-87, 2026-09-15.
1. Las guardas de borrado del ciclo leen sin límite solo para comprobar si hay referencias (biller-delete-billing-cycle-by-id.handler.ts:44 y biller-delete-billing-cycles.handler.ts:82). Sobre el ciclo grande que el cliente describe, unas 200.000 facturas al mes, un intento de borrado materializa la población entera en memoria. Basta una lectura de un elemento. Aviso: hoy el ConflictException informa del recuento exacto de clientes y ejecuciones que referencian el ciclo. Una guarda que solo pregunte por existencia pierde esas cifras; decide entre un mensaje sin recuento o un count agregado, y justifica la elección.
2. El argumento cycle de la mutación de lanzamiento se declara String! y transporta un UUID (biller-billing-run.graphql:152). Un valor que no sea UUID llega a Postgres y produce un error de conversión con código 500 en lugar de un 400. La línea siguiente del mismo esquema ya usa runId: ID!, que es la convención del resto del fichero.
3. La suite de aceptación no termina: Jest avisa de descriptores abiertos tras arrancar la aplicación completa. En integración continua el trabajo se queda colgado. Ojo: la configuración por defecto de Jest tiene rootDir src y testRegex de .spec.ts, así que NO ejecuta la suite de aceptación, que vive en backend/test/ y termina en .e2e-spec.ts. Solo el script test:e2e la corre, y es el que usa integración continua en deploy-unified.yml:119. Por eso el Test command de abajo lleva las dos suites.

Hecho cuando: las guardas preguntan por existencia sin traerse la población, el argumento rechaza un valor mal formado antes de llegar a la base de datos, y la suite de aceptación termina sola.

Test command: pnpm --filter aurora-back test -- biller && pnpm --filter aurora-back test:e2e -- biller

Files to touch:
- backend/src/@app/biller/billing-cycle/application/delete/
- backend/src/@api/biller/billing-run/graphql/
- backend/test/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Las dos guardas de borrado comprueban la existencia de referencias sin materializar la población completa
- [ ] #2 Un identificador de ciclo mal formado en el lanzamiento se rechaza como petición inválida, no como error de servidor
- [ ] #3 La suite de aceptación termina por sí sola, sin descriptores abiertos que cuelguen la integración continua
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
<!-- COMMENTS:END -->
