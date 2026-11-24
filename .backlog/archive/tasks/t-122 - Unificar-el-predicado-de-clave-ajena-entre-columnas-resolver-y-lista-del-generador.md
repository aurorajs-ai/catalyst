---
id: T-122
title: >-
  Unificar el predicado de clave ajena entre columnas, resolver y lista del
  generador
status: Done
assignee: []
created_date: '2026-09-18 12:11'
updated_date: '2026-09-18 13:57'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:cli'
milestone: m-11
dependencies:
  - T-107
references:
  - T-107
  - 'https://github.com/avvale/aurora-catalyst/pull/260'
priority: medium
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el generador decide "esta propiedad es una clave ajena" con dos criterios distintos. La plantilla de columnas reconoce `many-to-one` y `one-to-one` con `field`; las de resolver y lista solo la primera. Un agregado que use la segunda forma recibe una columna de relación cuyo dato nunca se pide al servidor: la celda sale vacía, sin error y sin aviso.

Evidencia: medido el 2026-09-18 sobre el entorno de desarrollo, en la lista de OAuth > Refresh Tokens. La columna AccessToken sale vacía en las 263 filas. La petición a `/graphql` viaja sin nodo `relations` y la respuesta trae `accessTokenId` pero ningún objeto `accessToken`, así que `row.accessToken?.name` es `undefined`. Los dos criterios: `__module_name__.columns.ts.eta:45` clasifica con `getRelationBranchKind`, que acepta las dos formas; `__module_name__.resolvers.ts.eta:88` y `__module_name__-list.component.ts.eta:97` usan `p.relationship?.type === 'many-to-one'`. Seis relaciones de `blueprint/` tienen la forma afectada, y tres ya llevan el `relations` escrito a mano como parche: business-partner, partner-contact y supplier-document.

Hecho cuando: las tres plantillas consultan un único predicado y un test del generador impide que vuelvan a divergir.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/domain/property-filters.ts
- packages/cli/src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta
- packages/cli/src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta
- packages/cli/test/codegen/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un unico predicado en packages/cli/src/generator/domain/property-filters.ts decide si una propiedad es clave ajena, y las tres plantillas lo consultan
- [x] #2 Un agregado con una relacion one-to-one con field recibe el nodo relations en su resolver y en su lista, ademas de la columna
- [x] #3 Un test del generador en packages/cli/test/codegen/frontend falla si las plantillas vuelven a divergir
- [x] #4 Los agregados con many-to-one no cambian su salida, y las suites existentes siguen en verde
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
Predicado unico isForeignKeyRelationshipProperty en property-filters.ts (many-to-one, o one-to-one con field). columns.ts.eta lo consulta via getRelationBranchKind; resolvers.ts.eta y list.component.ts.eta renombran hasManyToOneFk a hasForeignKey y usan hasForeignKeyRelationshipProperties. TDD: test nuevo en rojo (fixture o-auth/refresh-token) antes del fix, verde despues. judgment-day (juez unico, tier medium via directo): ronda 1 hallo hueco real de cobertura (falta caso negativo one-to-one sin field via o-auth/access-token); anadido y ronda 2 aprobada sin hallazgos.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1: property-filters.ts anade isForeignKeyRelationshipProperty (many-to-one, o one-to-one con field no vacio), mas los getters getWithForeignKeyRelationshipProperties y hasForeignKeyRelationshipProperties. Consumido por columns.ts.eta (getRelationBranchKind), resolvers.ts.eta y list.component.ts.eta (variable renombrada hasManyToOneFk a hasForeignKey).

AC2: fixture o-auth/refresh-token (accessTokenId, one-to-one con field accessToken, el caso real medido en produccion) probado contra resolvers.ts.eta y list.component.ts.eta en test/codegen/frontend/foreign-key-predicate-unification.test.ts. Ambos emiten ahora getRelationsNode y el nodo relations, igual que un many-to-one.

AC3: test nuevo confirmado en rojo antes del fix (2 fallos exactos sobre resolvers/list con el fixture refresh-token) y en verde despues. judgment-day (juez unico) hallo en ronda 1 un hueco real: faltaba el caso negativo one-to-one SIN field (fixture o-auth/access-token, HasOne). Anadidos dos test mas que fallarian si el predicado se relajase; ronda 2 aprobada sin hallazgos, verificado deterministamente contra el codigo.

AC4: pnpm cli:test en verde: 2956 passing, 0 failing (linea base 2952 + 4 tests nuevos), 0 errores de lint (solo 74 avisos preexistentes ajenos al diff). query-dsl-emission.test.ts (cobertura previa de iam/tag, many-to-one) intacto y en verde; ademas dos tests nuevos repiten esa cobertura contra el mismo fixture.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-122/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-18 12:42
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/261
---

created: 2026-09-18 13:57
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
