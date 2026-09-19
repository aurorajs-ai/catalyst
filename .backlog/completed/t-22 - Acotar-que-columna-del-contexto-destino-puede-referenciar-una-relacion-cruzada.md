---
id: T-22
title: Acotar que columna del contexto destino puede referenciar una relacion cruzada
status: Done
assignee: []
created_date: '2026-09-09 07:23'
updated_date: '2026-09-13 18:31'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:framework'
milestone: m-1
dependencies: []
references:
  - openspec/changes/generate-cross-bc-drizzle-relations
  - .backlog/archive/docs/T-4/PRD-RELACIONES-CRUZADAS.md
  - 'https://github.com/avvale/aurora-catalyst/pull/175'
  - 'https://github.com/avvale/aurora-catalyst/pull/177'
priority: medium
type: enhancement
ordinal: 59500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Hallazgo de la revision de seguridad del cambio OpenSpec `generate-cross-bc-drizzle-relations` (2026-09-09). El usuario decidio ACEPTAR la superficie tal como queda en ese cambio, documentarla, y acotarla aqui.

**El hecho medido.** Registrar una relacion cruzada no solo permite CARGAR el objeto relacionado. Permite REFERENCIAR sus columnas desde `where`, `order` y `aggregation`, y ahi no hay lista de columnas permitidas: `resolveColumn` indexa la tabla unida por el resto de la ruta con punto, sea cual sea la columna. No se limita a lo que expone el tipo de GraphQL, ni a lo marcado `filterable` o `sortable` — esos son metadatos del frontend y no gobiernan el backend.

Lo que SI acota hoy:

| Barrera | Que impide |
| --- | --- |
| La relacion debe estar en el `FieldSchema` Y en el registro fusionado | Un cliente no puede inventarse una relacion: `Unknown relation` |
| El guardian de propiedades enmascaradas | 403 ante una propiedad `secret` o `password`, tambien por la via relacional |
| El permiso de lectura del agregado PADRE | Es el unico permiso que se comprueba |

Lo que NO acota nada: que columna no enmascarada del destino se puede referenciar. Quien tenga el permiso de lectura del padre puede referenciar cualquier columna del destino que no sea `secret` ni `password`.

**El caso concreto que lo hace urgente.** Con `hubApp.accounts` resuelta, cualquier usuario autenticado con `hub.launchpad.access` — es decir, todos — puede enviar `hubGetApps(query: { where: { accounts: { email: { iLike: "..." } } } })`. La presencia o ausencia de filas es un oraculo binario sobre `IamAccount.email`, y un salto mas alla sobre las columnas no enmascaradas de `IamUser`. Acotado, no ilimitado: el filtro de permisos corre DESPUES de la consulta, asi que el oraculo solo se observa sobre apps que quien llama ya puede ver. Fuga de PERTENENCIA, no de credenciales.

**Por que no se arreglo en aquel cambio.** El sitio donde se arregla es `packages/core-back`, no el generador. Y la alternativa — una marca por relacion en el YAML que excluya del filtrado — es un concepto NUEVO del contrato de consulta: puerta de artefacto arquitectonico por si misma, que exige presentar razon, conflictos, impacto y documentacion, y consentimiento humano explicito.

**Antes esto lo contenia un accidente:** cada entrada cruzada la escribia una persona, asi que habia pocas. Con el generador emitiendolas, declarar un `relationship` con un `modulePath` de otro contexto amplia la superficie de consulta a traves de una frontera, en silencio.

**Fuera de alcance, ya cerrado:** el saneado del `constraint` en `hubUpdateAppById` y `hubDeleteAppById` (hallazgo F1), arreglado dentro del propio cambio.

**Seguimiento asociado, sin tarea todavia:** `BR-HUB-APP-003` enumera tres capas de defensa; la revision midio que son CUATRO — falta el guardian de propiedades enmascaradas, que es el que cierra la via de `aggregation`. Y el campo `accounts` del SDL queda inalcanzable en los cuatro caminos de lectura del HUB tras el arreglo de F1; decidir si se retira.

**Enmienda del contrato (2026-09-13, autorizacion delegada del supervisor; no es consentimiento humano literal).** El diagnostico midio que el vector del oraculo de `hubGetApps` es `where`, que Drizzle compila con `relationsFilterToSQL` y que nunca pasa por `resolveColumn` (este solo resuelve rutas con punto de `order`/`aggregation`, un salto, relaciones to-one). Un arreglo en `packages/core-back` no cerraria el caso. Mecanismo consensuado: rechazar con 403, nombrando la ruta, toda referencia a `accounts` en `where`/`order`/`aggregation` de los cuatro caminos de lectura del HUB. No se acota de forma general: no hay otro caso demostrado, y el riesgo general sobre las otras 17 relaciones cruzadas queda abierto y documentado, sin garantia. Solo cambia `Files to touch`; AC y DoD se mantienen. Lista original: `packages/core-back/src/infrastructure/persistence/drizzle/`, `packages/core-back/src/modules/type-handlers/masked-properties/`.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@app/hub/app/shared/
- backend/src/@app/hub/app/application/get/
- backend/src/@app/hub/app/application/find/
- backend/src/@app/hub/app/application/paginate/
- frontend/public/i18n/en.json
- frontend/public/i18n/es.json
- packages/cli/src/templates/backend/packages/hub/src/@app/hub/app/
- packages/cli/src/templates/frontend/application/public/i18n/en.json
- packages/cli/src/templates/frontend/application/public/i18n/es.json
- openspec/changes/close-hub-accounts-query-oracle/
- .backlog/archive/docs/T-4/PRD-RELACIONES-CRUZADAS.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe una decision escrita sobre si se acota que columna del destino se puede referenciar, y por que mecanismo
- [x] #2 Si se acota: una relacion cruzada declarada no permite referenciar una columna del destino fuera de lo permitido, y el rechazo nombra la columna
- [x] #3 El oraculo de existencia sobre el directorio de cuentas via hubGetApps queda cerrado o documentado como aceptado con su razon
- [x] #4 Cualquier concepto nuevo del contrato de consulta o de generacion pasa la puerta de artefacto arquitectonico con consentimiento humano explicito
- [x] #5 El apartado 5 del PRD de relaciones cruzadas queda actualizado con la resolucion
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
Phase 0 — diagnosis and proposal only (supervised session, Opus 5). No source edits until consensus with the supervisor.

1. Diagnosis (read-only, evidence by code + existing tests) — DONE, see notes.
2. Consensus with supervisor on: mechanism (A local HUB boundary vs B core-back per-call relation restriction vs C general cross-BC key-only rule), base branch (origin/main vs task/T-21 head), contract amendment of "Files to touch".
3. OpenSpec lifecycle (path:sdd, tier:complex): /opsx:explore (this diagnosis) -> /opsx:propose (proposal, design, delta specs on masked-property-query-guard / hub-app-registry / aurora-query-dsl as applicable, tasks incl. fresh-context /security-review) -> /opsx:apply in worktree task/T-22 with TDD -> /security-review -> judgment-day -> PR -> /opsx:archive.
4. AC4: if the chosen mechanism adds a query-contract concept, run the Architectural Artifact Gate; record supervisor consent as supervisor consent, never as literal human consent.
5. AC5: update PRD-RELACIONES-CRUZADAS section 5 with the resolution.
Out of scope: SDL `accounts` retirement, BR-HUB-APP-003 layer count, resolveColumn silent-undefined on unknown column, new tasks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Diagnosis 2026-09-13 (read-only, base origin/main a5f144971):
- Oracle HOLDS: hubGetApps (@Auth hub.launchpad.access, seeded for all users) sanitizes only include/relations (hub-sanitize-eager-loads.function.ts); `where: { accounts: { email } }` compiles through drizzle relationsFilterToSQL (drizzle.criteria.ts:341-358) as EXISTS through the HubAppAccount pivot. Masked guard only rejects secret/password; IamAccount.email/username and IamUser name/surname/avatar/mobile pass. Post-filter by per-app permission runs after the query (hub-get-apps.handler.ts:68-78).
- Correction to the historical description: `resolveColumn` (drizzle.criteria.ts:541-556) serves only order/aggregation dot-paths, one hop, to-one only; hubApp.accounts is to-many, so order/aggregation through it is already rejected (assertJoinableRelations). The live vector for the HUB case is `where` (multi-hop, to-many), which never touches resolveColumn. assertKnownRelationsInWith covers only `with`; unknown where keys fail in drizzle with a 500.
- Guard coverage: all 18 cross-BC registry entries have a matching FieldSchema relation; no guard bypass found.
- Compatibility: 8 live admin columns filter/sort a non-key cross-BC column (billing-run launchedByAccount.email, report favorites.email, bpp tenant.name x3, partner-contact account.email, production-planning account(s).email). No frontend caller sends accounts/application.* on the 4 HUB reads. No runtime aggregate->BC map exists.
- Only hub.launchpad.access is a universal read permission among the source aggregates; the rest are module .get permissions (reporting.report.get breadth UNVERIFIED).

Re-contrato 2026-09-13 (autorización delegada del supervisor, no consentimiento humano literal). Motivo: la sección 11 de catalyst-backlog congela la descripción en In Progress, y la evidencia del diagnóstico mueve el sitio del arreglo. El vector del oráculo de hubGetApps es `where` (relationsFilterToSQL), que nunca pasa por `resolveColumn`; un arreglo en packages/core-back no lo cerraría. Se vuelve a To Do SOLO para enmendar `Files to touch`; AC y DoD NO cambian. `Files to touch` original: packages/core-back/src/infrastructure/persistence/drizzle/ y packages/core-back/src/modules/type-handlers/masked-properties/. Mecanismo consensuado: A (frontera de lectura del HUB). No se encola; vuelve a In Progress en la misma sesión.

Vuelve a In Progress tras enmendar solo `Files to touch` (ver descripcion). Base local: task/T-21 en 10ecee3f0 (verificado: 0c3296b86 es ancestro; el unico commit nuevo anade 4 documentos del tablero, sin codigo). Rama task/T-22 en worktree propio; sin push ni PR hasta coordinar la base final tras T-21.

2026-09-13 — Cambio implementado, revisado y publicado. PR #175 → `main`: https://github.com/avvale/aurora-catalyst/pull/175 (cabeza `e50400d1ad39f7a0660a30428475dc14d138b704`, base `main` `79dcda00a`, 32 ficheros, +1473/−31).

**Rescate.** La sesión anterior dejó las secciones 1 y 2 de `tasks.md` implementadas pero SIN commitear en el worktree (la función, su spec y los cuatro handlers). Se commitearon primero (`d2151589c`) y después se integró `main`; sin eso, el trabajo moría con el worktree.

**Secciones 3–5 completadas.** i18n `Errors.HubAppAccountsNotQueryable` en en/es, espejo del CLI, PRD §5 y fila de T-22 en §10, y toda la verificación.

**Calidad de los tests, medida y no afirmada.** No se puede demostrar de forma retroactiva que los tests heredados se escribieran en rojo primero. Sí se demostró que no son tautológicos con tres mutaciones: aserción inerte → 20 tests fallan en 5 suites; solo `accounts` exacto sin rutas con punto → 8 en 4 suites; rama lógica sin `not` → 3.

**Cuatro revisiones en contexto fresco, ninguna del implementador.** Conformidad: los 14 requisitos y escenarios del delta spec implementados con evidencia fichero:línea. Seguridad: cero vulnerabilidades confirmadas, 29 formas de sentencia probadas. Judgment day (dos jueces ciegos, dos rondas): 0 CRITICAL, 0 severos confirmados por ambos, `JUDGMENT: APPROVED`.

**Correcciones nacidas de las revisiones:** (1) fail-open real cerrado — `and`/`or` normalizaban un hijo no-array y `not` no, así que `{ not: [ { accounts: … } ] }` dejaba pasar el recorrido; reproducido antes de arreglar (`85c844610`). (2) Las tres ramas lógicas fusionadas en una, en el walker y en el descenso por ruta (`8ee509e94`, `50b290c9e`). (3) Dos afirmaciones falsas del `design.md` corregidas: el `constraint` de update/delete NO «solo acota la fila objetivo» (esa acotación ES el oráculo), y el contrato del descenso prueba la FORMA del valor, no la pertenencia a `WHERE_OPERATOR`. (4) Test nuevo que fija el acoplamiento de profundidad entre el walker y `QueryDslValidator`, la única suposición que sostenía el diseño sin vigilancia.

**Verificación final:** `pnpm --filter aurora-back test` 256 suites / 2273 tests verdes (base 255/2241); `@app/hub/app` 14/177; `hr:lint-barrels` sobre los `.ts` de backend del diff EXIT 0 con 0 hallazgos; Prettier limpio; espejo del packager sin deriva; `pnpm test:packager` 220/220. El `hr:lint-barrels` global sigue en EXIT 2 con hallazgos preexistentes ajenos a este cambio — no se reporta como verde.

**Lecturas honestas de los AC.** AC2 se cumple EN EL ALCANCE ACORDADO: se acota `hubApp.accounts` en los cuatro caminos de lectura, no las 17 relaciones cruzadas restantes; el riesgo general queda abierto y documentado sin garantía. AC4 se cumple POR NO HABER artefacto nuevo: el mecanismo es una aserción local del HUB, sin vocabulario nuevo en el DSL y sin tocar `packages/core-back` ni el generador, así que la puerta de artefacto arquitectónico no llegó a aplicarse.

**Riesgo residual con tarea: T-66** — `hubUpdateAppById` y `hubDeleteAppById` siguen aceptando un `constraint` sin comprobar; misma sonda, al precio de un permiso de administración. Lo vieron las cuatro revisiones de forma independiente.

**Abierto y sin tarea:** ningún test de transporte fija que el 403 llegue al cliente con `translation` y `params`, ni que la clave i18n exista en los dos catálogos; el precedente hermano `MaskedPropertyNotQueryable` sí tiene ambos.

La tarea sigue `In Progress`: el merge de la PR es del humano.

2026-09-13 — Cierre del ciclo SDD. PR #175 fusionada (commit `8e794d640`); el reconciliador puso la tarea en `Done` y el worktree se retiró a mano (el barrido no lo toca).

`/opsx:archive` ejecutado en un worktree propio sobre `docs/archive-close-hub-accounts-query-oracle` — PR **#177**: https://github.com/avvale/aurora-catalyst/pull/177 (6 ficheros, +45, `MERGEABLE/CLEAN`). Sincroniza el requisito y sus 8 escenarios al spec principal `openspec/specs/hub-app-registry/spec.md` (7 → 8 requisitos), colocado junto a «Query registered applications», y mueve el cambio a `openspec/changes/archive/2026-09-13-close-hub-accounts-query-oracle/`.

Verificado antes de archivar: artefactos los cuatro `done`, `isComplete: true`; 11/11 tareas; los 8 escenarios del delta presentes literalmente en el spec principal; `openspec validate change/close-hub-accounts-query-oracle` ✓.

`openspec validate --all` reporta `✗ spec/hub-app-registry`, pero es PREEXISTENTE: restaurando el spec de `origin/main` los totales son idénticos (146 pasan, 22 fallan). Afecta a 22 specs del repo, a los que les falta la cabecera `## Purpose` / `## Requirements`. No se toca aquí: es una decisión de convención sobre todos esos ficheros.

`/business-rules:promote` NO aplica: la propuesta declara que ninguna regla se crea, extiende ni deroga; `BR-HUB-APP-003` y `BR-HUB-APP-016` se citan como contexto y quedan intactas.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-13 18:27
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
