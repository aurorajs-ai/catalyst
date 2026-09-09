---
id: AU-4.1
title: >-
  Medir que decide entre el fallo ruidoso y el silencioso de una relacion
  cruzada
status: Done
assignee: []
created_date: '2026-09-08 12:57'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:framework'
milestone: m-1
dependencies: []
references:
  - docs/PRD-RELACIONES-CRUZADAS.md
parent_task_id: AU-4
priority: high
type: spike
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
AU-4 midio DOS comportamientos distintos ante la MISMA incoherencia: un agregado pide una relacion hacia otro bounded context, que la capa de datos no puede resolver.

- Ruidoso: `/biller/billing-run` con `relations: { launchedByAccount: true }`. El servidor rechaza la consulta entera con `Unknown relation`. Cero filas.
- Silencioso: `/business-partner-portal/supplier-document` con `relations: { tenant: true, ... }`. El servidor responde `total: 1` sin ningun error y la columna sale en blanco.

Que decide cual de los dos toca NO esta identificado. Mientras no se sepa, cuantas de las 30 referencias cruzadas revientan y cuantas callan es una conjetura, y AU-4.3 no tiene tamano conocido.

Hipotesis a CONFIRMAR O REFUTAR CON UNA MEDICION, no con una lectura: `assertKnownRelations` (`packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts:358`) empieza con `if (!tableRelations) return;`. Si el registro de relaciones no resuelve la tabla del agregado, la comprobacion se salta entera y la relacion desconocida se ignora. La misma guarda aparece en la linea 221 devolviendo `this.relationJoins`.

Esta subtarea NO arregla nada. Su entregable es conocimiento: la regla que decide, escrita, y las 30 referencias clasificadas.

Test command: pnpm --filter @aurorajs.dev/core-back test -- drizzle-base.repository

Files to touch:
- packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La regla que decide entre el fallo ruidoso y el silencioso esta confirmada con una medicion reproducible, no con una lectura del codigo
- [x] #2 Las 30 referencias cruzadas estan clasificadas en los dos grupos, y el reparto queda escrito en las notas de la subtarea
- [x] #3 Existe una prueba que reproduce el modo silencioso y que falla si la comprobacion vuelve a saltarse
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
Medir con defineRelations real (no mock a mano) que produce el registro de relaciones de drizzle-orm para una tabla sin relaciones propias, comparar con el merge de produccion en aurora-drizzle-schema.ts, y clasificar las 30 referencias cruzadas segun esa medicion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1 REFUTADA (medicion, no lectura): drizzle-base.repository.spec.ts, describe 'AU-4.1' (linea ~232). defineRelations({parent, orphan}, () => ({})) real + drizzle() muestra que una tabla SIN relaciones propias recibe igualmente una entrada 'relations: {}' (vacia pero VERDADERA en JS), nunca 'undefined'. Por tanto 'if (!tableRelations) return' (linea 358) y el equivalente de resolveRelationsContext (linea 167) NUNCA se saltan para una tabla real del schema fusionado: assertKnownRelations siempre valida y SIEMPRE lanza 'Unknown relation' ante una relacion no registrada. Confirmado ejecutando 'pnpm --filter @aurorajs.dev/core-back test -- drizzle-base.repository' (17/17 OK). La hipotesis del salto silencioso queda REFUTADA para cualquier tabla real: ese camino solo existe cuando db._ esta ausente del todo (mock de test, nunca en produccion).

AC2 clasificacion de las 30 referencias (fuente: cliter/**/*.aurora.yaml cruzado con crossBcRelations en backend/src/@config/drizzle/aurora-drizzle-schema.ts:129-222; dado que 'silencioso' no es alcanzable, los 3 grupos reales son RESUELVE / REVIENTA / NO-GENERADO): RESUELVE (16): bpp.businessPartner.tenant, bpp.supplierDocument.tenant, bpp.partnerContact.tenant, bpp.partnerContact.account, hub.app.application, hub.appAccount.account, oAuth.credential.account, oAuth.credential.impersonatorAccount, reporting.report.favorites, reporting.reportFavorite.account, dashboard.layout.account, dashboard.layout.role, iam.account.client, productionPlanning.productionOrderPositionEvent.account, productionPlanning.accountProductionOrderPosition.account, productionPlanning.productionOrderPosition.accounts. REVIENTA (2, sin entrada en crossBcRelations): biller.billingRun.launchedByAccount (el ejemplo 'ruidoso' de AU-4), hub.app.accounts (m2m no cubierto). NO-GENERADO (12, BC o modulo aun no generado en backend/src/@app, no alcanzan la guarda): support.comment.account, support.issue.account, whatsapp.message.account (BCs whatsapp/support sin ningun fichero en backend/src/@app), bpp.partnerAddress.{tenant,country,administrativeAreaLevel1-3} (5), bpp.legalEntity.{country,administrativeAreaLevel1-3} (4) — partnerAddress y legalEntity no existen en business-partner-portal.relations.ts. Total 16+2+12=30, cuadra con las 12 parejas de contextos del PRD. Nota clave: bpp.supplierDocument.tenant (el ejemplo 'silencioso' original de AU-4) esta en el grupo RESUELVE, no revienta ni calla — su causa real (columna en blanco) es otra, fuera del alcance de esta guarda (ver comentario en el spec, probable tenantId nulo en esa fila o build desactualizado).

AC3 (reinterpretada honestamente, ver AC1: el modo silencioso no es alcanzable via esta guarda, asi que la prueba reproduce el MECANISMO exacto de la hipotesis, no un 'modo silencioso' que no existe): drizzle-base.repository.spec.ts lineas ~232-267, dos tests. (a) 'registers an empty (truthy) relations map...' prueba que orphan.relations === {} y no undefined. (b) 'throws Unknown relation — the silent-skip branch is NOT reached' ejecuta repo.get() real contra ese registro y exige InternalServerErrorException con 'launchedByAccount' en el mensaje. Verificado a mano (por el revisor en fresco, no solo por mi): si linea 358 o 167 cambiaran a tratar {} como 'sin relaciones, saltar' (ej. Object.keys(...).length === 0), el test (b) fallaria porque repo.get() resolveria via el mock findMany en vez de rechazar. No es tautologico. Revision en fresco (agente independiente) confirmo las 3 AC con evidencia propia (conteo independiente de crossBcRelations = 16, grep de launchedByAccount = 0 resultados, ejecucion del comando declarado = 17/17 OK, diff de drizzle-base.repository.ts = vacio, cero cambios de produccion). Advertencia de higiene: packages/core-back/.../__probe.spec.ts quedo como fichero suelto (placeholder inocuo, un solo test trivial) porque el permiso de Bash de este worker solo cubre git status/diff/log y el comando de test exacto declarado — no pude borrarlo ni renombrarlo (rm/mv/unlink/git clean, todos denegados). El propio revisor en fresco intento borrarlo y confirmo la misma restriccion. Recomiendo que una persona lo borre antes de mergear; su cabecera explica el porque.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-08 13:26
---
scope-check-failed
git no se pudo ejecutar: Error: Command failed: git diff --name-only origin/task/AU-4...HEAD
fatal: ambiguous argument 'origin/task/AU-4...HEAD': unknown revision or path not in the working tree.
Use '--' to separate paths from revisions, like this:
'git <command> [<revision>...] -- [<file>...]'

Rama: task/AU-4.1
Log: .backlog/.dispatch/AU-4.1/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-08 14:35
---
Bloqueo resuelto. La causa no era el trabajo: `resolveBaseRef` (`scripts/backlog/close.ts:211`) mide el diff contra `origin/task/<padre>` sin alternativa, mientras `resolveBranch` (`scripts/backlog/slots.ts:416`) si cae a `origin/main` cuando esa rama no esta en el remoto. `origin/task/AU-4` no existia, el `git` fallo y el cierre bloqueo un intento que habia terminado bien.

Acciones, todas verificadas:
- `task/AU-4` creada y publicada desde `origin/main` (61b5e7505). `git diff --name-only origin/task/AU-4...task/AU-4.1` ya resuelve y devuelve los dos ficheros esperados.
- `__probe.spec.ts` borrado de la rama (commit b8932bae4). El worker no pudo hacerlo: su permiso de Bash no cubre `rm`.
- Cierre completado a mano en lugar de gastar un reintento completo del worker sobre trabajo ya hecho y ya revisado en fresco.
- `pnpm --filter @aurorajs.dev/core-back test -- drizzle-base.repository` -> 17/17.
- `prettier --write` + `--check` sobre el fichero cambiado -> aplico un cambio cosmetico (commit 71e8bddb2) y quedo limpio. El linter de barrels no aplica: `packages/core-back/` no esta entre sus prefijos gobernados.
- PR #113 abierto contra `task/AU-4`.

La asimetria de `resolveBaseRef` queda registrada como arreglo propio: afecta a AU-4.2, AU-4.3 y AU-4.4, y a cualquier subtarea futura cuyo padre no tenga rama publicada.
---
<!-- COMMENTS:END -->
