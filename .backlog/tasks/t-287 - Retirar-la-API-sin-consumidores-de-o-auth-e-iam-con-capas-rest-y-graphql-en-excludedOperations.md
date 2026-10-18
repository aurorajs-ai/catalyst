---
id: T-287
title: >-
  Retirar la API sin consumidores de o-auth e iam con capas rest y graphql en
  excludedOperations
status: In Progress
assignee: []
created_date: '2026-10-17 23:57'
updated_date: '2026-10-18 00:30'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-25
dependencies: []
references:
  - T-284
  - T-258
  - T-279
priority: high
type: chore
ordinal: 159001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: o-auth e iam exponen unos 245 endpoints sin ningún consumidor, varios con acceso a datos sensibles (iamUpdateUserById acepta password; POST o-auth/impersonate; role-account y tenant-account completos). El YAML no puede retirarlos: la capa api de excludedOperations quita REST y GraphQL juntos, y find, findById, get, paginate, updateById y deleteById no tienen entrada en OPERATIONS_PATTERN_PATHS.
Evidencia: auditoría de consumidores del 2026-10-18 (sesión de T-284): o-auth 25/54 GQL y 54/63 REST muertos; iam 59/110 GQL y 108/110 REST muertos. Ningún REST CRUD de la app tiene consumidor en el front. El propietario confirma que no hay integraciones externas. Enfoque B decidido en /opsx:explore. Integra T-284 y T-258.
Hecho cuando: los YAML de o-auth e iam declaran la retirada por operación y transporte, la regeneración no la deshace, y el schema y el REST ya no exponen nada sin consumidor.

Test command: pnpm cli:test

Files to touch:
- openspec/changes/retire-unconsumed-auth-api/
- packages/cli/src/
- packages/cli/test/
- cliter/
- backend/src/
- backend/test/acceptance/
- frontend/src/app/domains/admin/apps/
- frontend/src/app/aurora.types.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 excludedOperations admite las capas rest y graphql; api sigue siendo el atajo de las dos y los YAML que hoy declaran layers: [api, ui] generan lo mismo que antes
- [ ] #2 OPERATIONS_PATTERN_PATHS tiene entradas find, findById, get, paginate, updateById y deleteById, y la entrada create incluye su DTO de @api
- [ ] #3 La plantilla de documentos GraphQL del front omite las lecturas excluidas en la capa ui, y graphql-codegen del front pasa
- [ ] #4 Antes de cambiar el significado de una exclusión sin capas se mide quién consume los servicios de @app de los YAML afectados, y los que los necesitan pasan a la forma con capas
- [ ] #5 Los YAML de o-auth e iam declaran la retirada de todo su REST CRUD y de las operaciones GraphQL sin consumidor del inventario, y la regeneración no deja ficheros .origin sin reconciliar
- [ ] #6 Las entradas de excludedFiles que solo cubrían estos huecos se retiran, y o-auth-credential.graphql vuelve a ser generado
- [ ] #7 El backend arranca, el schema no expone ninguna operación retirada, y las rutas de protocolo OAuth, forgot-password y reset-password siguen respondiendo
- [ ] #8 El e2e de client credentials usa un endpoint protegido que sigue existiendo
- [ ] #9 El responsable aprueba de forma explícita el cambio de gramática tras la puerta de artefactos arquitectónicos documentada en design.md
- [ ] #10 /security-review pasa sobre el diff y sus hallazgos confirmados están corregidos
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
created: 2026-10-18 00:30
---
Puerta de artefactos arquitectónicos (design.md D2): el responsable aprueba de forma explícita el 2026-10-18 partir la capa api de excludedOperations en rest y graphql, con api como atajo de las dos, y ampliar OPERATIONS_PATTERN_PATHS con find, findById, get, paginate, updateById, deleteById y el DTO de create.
---
<!-- COMMENTS:END -->
