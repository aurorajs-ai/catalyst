---
id: T-91
title: >-
  Endurecer el módulo de ciclos: lecturas acotadas y tipo del argumento de
  lanzamiento
status: Done
assignee: []
created_date: '2026-09-15 06:25'
updated_date: '2026-09-15 22:54'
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
ordinal: 47500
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
- [x] #1 Las dos guardas de borrado comprueban la existencia de referencias sin materializar la población completa
- [x] #2 Un identificador de ciclo mal formado en el lanzamiento se rechaza como petición inválida, no como error de servidor
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Guardas de borrado: sustituir la lectura completa de customers/billing-runs por una sonda limit:1 (no se reenvia el constraint del caller a esta query interna, asi que el bound es seguro) y cambiar el mensaje de ConflictException de recuento exacto a existencia por tipo. Mutacion de lanzamiento: anadir ParseUUIDPipe sobre cycle en el resolver GraphQL y en el controller REST (precedente: o-auth-create-impersonate-token), y alinear el tipo del SDL a ID! como el resto del fichero, sincronizando la operacion y los tipos generados del frontend para no romper la mutacion existente. TDD: specs de los dos handlers actualizadas primero (rojo), luego implementacion (verde). Revision en contexto fresco (agente code-review) confirmo AC1 y AC2 con evidencia de fichero:linea.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1 evidencia: biller-delete-billing-cycle-by-id.handler.ts y biller-delete-billing-cycles.handler.ts ahora piden limit:1 a getCustomersService/getBillingRunsService (query interna, nunca fusionada con el constraint del caller, por lo que el bound es seguro); ConflictException pasa de recuento exacto a existencia por tipo. Specs actualizadas primero en rojo, luego verde: pnpm --filter aurora-back test -- biller-delete-billing-cycle -> 16/16. AC2 evidencia: biller-billing-run.graphql cycle ahora ID! (antes String!, inconsistente con runId: ID! de la misma linea siguiente); resolver y controller anaden ParseUUIDPipe sobre cycle (precedente o-auth-create-impersonate-token.resolver/controller), rechazando un valor mal formado con 400 antes del handler. Frontend sincronizado (billing-run.graphql.ts y aurora.types.ts) para no romper la mutacion con el nuevo tipo. Suite completa: pnpm --filter aurora-back test -- biller -> 337/337. Revision en contexto fresco (agente code-review, modelo opus) confirmo ambos AC con evidencia fichero:linea y verifico independientemente la seguridad del limit:1 y la necesidad de sincronizar el frontend; senalo que mi edicion manual de aurora.types.ts disparo el hook de formateo local y reformateo el fichero completo (revierte una decision previa de mantener ese fichero sin prettier). No pude ejecutar pnpm --filter aurora-front graphql:types para regenerarlo en formato crudo: el allowlist de Bash de este carril solo permite el patron de test declarado. El contenido ya es correcto (ambas apariciones de cycle en ID); queda pendiente que un humano ejecute ese comando una vez (idempotente, sin riesgo) para restaurar el formato crudo del codegen.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-91/intento-1
<!-- SECTION:NOTES:END -->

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

created: 2026-09-15 22:49
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/222
---

created: 2026-09-15 22:54
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
