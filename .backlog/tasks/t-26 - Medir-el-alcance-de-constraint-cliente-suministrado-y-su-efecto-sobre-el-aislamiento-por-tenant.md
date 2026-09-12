---
id: T-26
title: >-
  Medir el alcance de constraint cliente-suministrado y su efecto sobre el
  aislamiento por tenant
status: In Progress
assignee: []
created_date: '2026-09-09 13:18'
updated_date: '2026-09-12 10:29'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:iam'
  - 'kind:security'
  - 'risk:tenant-isolation'
milestone: m-2
dependencies: []
references:
  - T-18
  - 'https://github.com/avvale/aurora-catalyst/pull/119'
priority: high
type: spike
ordinal: 14250
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
SPIKE. El entregable es una MEDICION ESCRITA con recomendacion, no codigo de produccion.

## El hecho, ya verificado

Las operaciones de cuenta reciben dos filtros. `queryStatement` es lo que pide el cliente.
`constraint` es, POR CONTRATO DEL PROYECTO, lo que impone el servidor: aislamiento por tenant y
filtro de permisos (`backend/.claude/skills/catalyst-field-schema/references/query-statement.md`,
"server-side scope (tenant isolation, permission filter)").

Pero `constraint` NO es ambito de servidor aqui. Llega del cliente:

- `backend/src/@api/iam/account/resolvers/iam-update-accounts.resolver.ts:20` — `@Args('constraint')`
- el controller REST lo toma del body igual
- lo mismo en los resolvers de get y paginate

Y se funde ENCIMA del queryStatement:
`packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts:214`

    const merged: QueryStatement = merge({}, query, constraintDsl);   // lodash: gana la ULTIMA fuente

## Por que importa

Dos consecuencias, y la segunda es la grave.

1. Es lo que hizo alcanzable el bypass de T-18. Una guarda que leia filas para decidir si rechazaba
   una escritura masiva era esquivable enviando `constraint: { limit: 0 }`, que pisaba el limite que
   la propia guarda se ponia. Esa via concreta quedo cerrada en T-18 (decidir con `count`, que
   compila solo WHERE), pero la puerta sigue abierta para cualquier guarda que se escriba manana.
2. HOY NO HAY AISLAMIENTO POR TENANT EN LAS CUENTAS. Lo unico que separa un tenant de otro son los
   permisos planos `iam.account.*`. No aparece `@TenantPolicy` ni `@TenantConstraint` en ninguna
   parte de `backend/src/@api/iam/account/`.

Ambos revisores de T-18, trabajando por separado y sin verse, señalaron esto como causa raiz y lo
declararon fuera del alcance de aquella tarea.

## Por que un spike y no un arreglo directo

El arreglo depende de cuanta superficie afecte, y eso no se sabe todavia. Si solo es `iam`, es un
cambio acotado. Si `constraint` viene del cliente en TODOS los contextos, es un cambio transversal
del contrato de transporte, y entonces es Complejo y va por SDD. Medir primero evita elegir el
tamano equivocado del arreglo.

NO implementar la correccion en esta tarea. Medir, escribir, recomendar, y parar.

Test command: pnpm --filter aurora-back test --testPathPatterns src/@api/iam/account

Files to touch:
- backend/src/@api/iam/account/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Esta escrito en cuantos bounded contexts llega `constraint` desde el cliente, enumerados con file:line, y en cuantos es realmente ambito de servidor
- [ ] #2 Esta escrito si existe hoy algun mecanismo de aislamiento por tenant activo sobre cuentas, y con que evidencia se afirma
- [ ] #3 Esta escrito el impacto: que puede leer o escribir un titular de `iam.account.*` fuera de su tenant, con un escenario concreto
- [ ] #4 Hay una recomendacion con tamano estimado (acotado a iam / transversal) y el tier que le corresponderia
- [ ] #5 Queda dicho explicitamente si el arreglo debe ir por SDD o por via directa, con la razon
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
