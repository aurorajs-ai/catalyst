---
id: T-122
title: >-
  Unificar el predicado de clave ajena entre columnas, resolver y lista del
  generador
status: In Progress
assignee: []
created_date: '2026-09-18 12:11'
updated_date: '2026-09-18 12:16'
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

Evidencia: medido el 2026-09-18 sobre el entorno de desarrollo, en la lista de OAuth > Refresh Tokens. La columna AccessToken sale vacía en las 263 filas. La petición a `/graphql` viaja sin nodo `relations` y la respuesta trae `accessTokenId` pero ningún objeto `accessToken`, así que `row.accessToken?.name` es `undefined`. Los dos criterios: `__module_name__.columns.ts.eta:45` clasifica con `getRelationBranchKind`, que acepta las dos formas; `__module_name__.resolvers.ts.eta:88` y `__module_name__-list.component.ts.eta:97` usan `p.relationship?.type === 'many-to-one'`. Seis relaciones de `cliter/` tienen la forma afectada, y tres ya llevan el `relations` escrito a mano como parche: business-partner, partner-contact y supplier-document.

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
- [ ] #1 Un unico predicado en packages/cli/src/generator/domain/property-filters.ts decide si una propiedad es clave ajena, y las tres plantillas lo consultan
- [ ] #2 Un agregado con una relacion one-to-one con field recibe el nodo relations en su resolver y en su lista, ademas de la columna
- [ ] #3 Un test del generador en packages/cli/test/codegen/frontend falla si las plantillas vuelven a divergir
- [ ] #4 Los agregados con many-to-one no cambian su salida, y las suites existentes siguen en verde
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
