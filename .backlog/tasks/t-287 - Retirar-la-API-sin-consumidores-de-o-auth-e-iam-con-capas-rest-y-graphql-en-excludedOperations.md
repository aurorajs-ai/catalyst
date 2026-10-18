---
id: T-287
title: >-
  Retirar la API sin consumidores de o-auth e iam con capas rest y graphql en
  excludedOperations
status: Done
assignee: []
created_date: '2026-10-17 23:57'
updated_date: '2026-10-18 10:02'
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
- [x] #1 excludedOperations admite las capas rest y graphql; api sigue siendo el atajo de las dos y los YAML que hoy declaran layers: [api, ui] generan lo mismo que antes
- [x] #2 OPERATIONS_PATTERN_PATHS tiene entradas find, findById, get, paginate, updateById y deleteById, y la entrada create incluye su DTO de @api
- [x] #3 La plantilla de documentos GraphQL del front omite las lecturas excluidas en la capa ui, y graphql-codegen del front pasa
- [x] #4 Antes de cambiar el significado de una exclusión sin capas se mide quién consume los servicios de @app de los YAML afectados, y los que los necesitan pasan a la forma con capas
- [x] #5 Los YAML de o-auth e iam declaran la retirada de todo su REST CRUD y de las operaciones GraphQL sin consumidor del inventario, y la regeneración no deja ficheros .origin sin reconciliar
- [x] #6 Las entradas de excludedFiles que solo cubrían estos huecos se retiran, y o-auth-credential.graphql vuelve a ser generado
- [x] #7 El backend arranca, el schema no expone ninguna operación retirada, y las rutas de protocolo OAuth, forgot-password y reset-password siguen respondiendo
- [x] #8 El e2e de client credentials usa un endpoint protegido que sigue existiendo
- [x] #9 El responsable aprueba de forma explícita el cambio de gramática tras la puerta de artefactos arquitectónicos documentada en design.md
- [x] #10 /security-review pasa sobre el diff y sus hallazgos confirmados están corregidos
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
## Medición previa (tareas 1.1 y 1.2, 2026-10-18)

### 1.1 Exclusiones simples que cambian de significado
Solo aparecen updateById y deleteById en forma simple (ningún YAML excluye find, findById, get ni paginate así). Con handler o service de @app usado por otro código, y que deben pasar a la forma con capas que conserva app:
- sap-integration/sap-event-log: updateById (event-log.service.ts)
- automation/rules-engine-definition: updateById; rules-engine-definition-column, -row, -cell: deleteById y updateById; rules-engine-action y rules-engine-condition: deleteById; rules-engine-rule: deleteById y updateById (automation-rules-engine-write-plan-executor.service.ts, automation-rules-engine-renumber.service.ts)
- business-partner-portal/purchase-invoice-position, purchase-invoice-tax-breakdown, purchase-invoice-position-tax: deleteById y updateById (save-purchase-invoice-header.handler.ts, purchase-invoice-tax-validation.service.ts)
Sin consumidor (la forma simple puede quedarse): sap-sync-error updateById, rules-engine-action updateById, rules-engine-condition updateById, extraction-field deleteById. El resto de pares no tiene ficheros hoy.
create en forma simple (solo gana la retirada del DTO): refresh-token, access-token, tools/migration, tools/procedure, northwind/shipment, sap-sync-error, sap-event-log, iam/user, business-partner-portal/extraction-field.

### 1.2 Operaciones muertas de o-auth e iam cuyo @app se usa (conservan app)
- o-auth: application find; application-client create (bridge provisioner y seeder)
- iam: account find; user findById, updateById, deleteById; role find, get; permission find, get, createPermissions; role-account create, findById; bounded-context find, createBoundedContexts
- Además conservan app los FindById que usa un handler hermano que se queda (D5).
Sin consumidor: el resto del inventario, incluidas las cuatro masivas iamUpdateAccounts, iamDeleteAccounts, iamUpdateTenants, iamDeleteTenants (solo barrels y un comentario).

## Evidencia de los criterios de aceptación

- **#1** `packages/cli/src/generator/domain/excluded-operations.ts` (capas api, rest, graphql, app, ui; api = rest + graphql). Tests: `excluded-operations.test.ts`, `excluded-operation-transports.test.ts`, y el golden `excluded-api-ui-emission-baseline.test.ts` (identidad byte a byte para las operaciones cuyo conjunto de artefactos no cambió; create con api retira además su DTO, ver comentario del criterio 1).
- **#2** `packages/cli/src/generator/utils/path-allowed.ts`: entradas find, findById, get, paginate, updateById, deleteById; DTO de create bajo rest (el DTO de updateById queda fuera de la tabla, judgment-day B). Test `path-allowed.test.ts`.
- **#3** Plantilla `__module_name__.graphql.ts.eta` con puerta ui en las 4 lecturas; `graphql-documents-excluded-reads.test.ts`; `pnpm --filter aurora-front graphql:types` y build del front en verde.
- **#4** Medición en las notas («Medición previa»): 19 pares con @app en uso pasan a la forma con capas (automation, business-partner-portal, sap-integration).
- **#5** YAML de o-auth e iam con la retirada declarada (diseño D5, apéndice); `catalyst origin list` vacío tras la conciliación.
- **#6** 134 entradas de excludedFiles retiradas (más session pasado a excludedOperations, mismos 41 ficheros emitidos); `o-auth-credential.graphql` vuelve a ser generado.
- **#7** Backend arrancado en el worktree: 0 de 84 campos retirados en la introspección; token/authorize/revoke/forgot-password/reset-password responden (400/415) y las rutas REST retiradas dan 404.
- **#8** `client-credentials.e2e-spec.ts` usa la GraphQL `iamPaginateTags`; e2e de o-auth e iam 134/134.
- **#9** Comentario «Puerta de artefactos arquitectónicos» del 2026-10-18 en esta tarea.
- **#10** `/security-review` en contexto limpio: sin hallazgos confirmados. judgment-day aprobado en la ronda 3.

## Registro de ejecución

- **Modo:** supervisada — cambio del contrato de generación con puerta de artefactos y conciliación grande de `.origin`
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 7 — tipo: otra
- **Fallos de entorno:** red
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #467
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-18 00:30
---
Puerta de artefactos arquitectónicos (design.md D2): el responsable aprueba de forma explícita el 2026-10-18 partir la capa api de excludedOperations en rest y graphql, con api como atajo de las dos, y ampliar OPERATIONS_PATTERN_PATHS con find, findById, get, paginate, updateById, deleteById y el DTO de create.
---

created: 2026-10-18 08:44
---
Matiz del criterio 1 (judgment-day ronda 1, 2026-10-18): layers: [api, ui] genera lo mismo que antes para toda operación cuyo conjunto de artefactos no cambió. La excepción es create: con api (que incluye rest) ahora también retira su DTO REST, porque el DTO de create pasó a la capa rest. El CHANGELOG lo marca como BREAKING junto al cambio de la forma simple.
---

created: 2026-10-18 10:02
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
