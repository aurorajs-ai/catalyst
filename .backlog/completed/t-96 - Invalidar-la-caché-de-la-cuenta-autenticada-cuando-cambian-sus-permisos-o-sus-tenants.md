---
id: T-96
title: >-
  Invalidar la caché de la cuenta autenticada cuando cambian sus permisos o sus
  tenants
status: Done
assignee: []
created_date: '2026-09-15 20:11'
updated_date: '2026-09-16 06:30'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:iam'
milestone: m-2
dependencies: []
references:
  - T-82
priority: medium
type: bug
ordinal: 500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el proveedor local de autenticación guarda en caché la cuenta autenticada durante 5 minutos, y nada invalida esa entrada cuando cambian los permisos, los roles o los tenants de la cuenta. Las guardas de escalada de roles y de tenants confían en currentAccount.dPermissions y currentAccount.dTenants, que salen de esa caché. Consecuencia: a un administrador al que se le estrecha el alcance puede seguir concediendo permisos y tenants que ya no tiene durante hasta 5 minutos.

Evidencia medida en la rama task/T-82: local-provider.adapter.ts cachea la cuenta con CACHE_TTL_MS de 5 minutos (líneas 19 y 81-104). No existe ningún listener de iam.account.updated en backend/src ni en packages/core-back/src. La única llamada al invalidador de la caché de cuentas está en o-auth-revoke-token.service.ts:85. Un comentario del servicio de aprovisionamiento de business-partner-portal afirmaba lo contrario y se ha corregido en T-82.

Origen: es previo a T-82. Afecta por igual a la guarda de roles existente y a la guarda de tenants que añade T-82. Encontrado por la revisión de seguridad de T-82.

Hecho cuando: estrechar el alcance de una cuenta se refleja en su siguiente petición autenticada sin esperar al TTL.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.ts
- backend/src/@app/iam/account/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Actualizar los permisos, los roles o los tenants de una cuenta invalida su entrada en la caché del proveedor local de autenticación
- [x] #2 Un test demuestra que, tras estrechar el alcance de una cuenta, la siguiente petición autenticada de esa cuenta ve el alcance nuevo sin esperar a que caduque el TTL
- [x] #3 La revisión de seguridad en contexto fresco no deja hallazgos confirmados sobre esta superficie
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
Anadir un subscriber @OnEvent(iam.account.updated) en backend/src/@app/iam/account/application/update/subscribers/ que invalida la cache del proveedor local de autenticacion (ACCOUNT_CACHE_INVALIDATOR, puerto ya existente) para cada cuenta afectada (payload single o array). Registrar el subscriber en @api/iam/iam.module.ts (providers). TDD: test unitario del subscriber (payload single, array, id ausente, error silencioso) y test de integracion que reproduce el ciclo cache-set / evento / cache-miss para probar el AC2. Cierra con judgment-day de un juez (medium, directo) y /security-review en contexto fresco (AC3).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1: nuevo subscriber IamAccountUpdatedCacheInvalidatorSubscriber escucha iam.account.updated y llama a ACCOUNT_CACHE_INVALIDATOR.invalidate por cada cuenta, single o array. Registrado en backend/src/@api/iam/iam.module.ts. Ademas, IamAccountLoaderAdapter.loadById invalida la misma cache cuando su recalculo de dPermissions o dTenants persiste un cambio, porque esa escritura pasa por el service y nunca emite el evento (hallazgo de los dos jueces en la ronda uno de judgment-day, verificado y corregido en la ronda dos).

AC2: local-provider-cache-invalidation.spec.ts siembra la cache tal como validate hace en un cache miss, emite iam.account.updated con un EventEmitter2 real dentro de un TestingModule que arranca el subscriber real, y comprueba que la entrada desaparece, es decir la siguiente peticion sera un cache miss que recarga el alcance nuevo sin esperar el TTL de cinco minutos. Tambien 30 tests nuevos o ampliados en iam-account-loader.adapter.spec.ts cubren la invalidacion del segundo camino.

AC3: security-review en subagente de contexto fresco sobre el diff completo, sin hallazgos confirmados. Revisadas confusion de accountId, fuga de datos en el log de warn, fail open en la invalidacion, bypass de autorizacion desde el subscriber, y entrada externa no validada. Las cinco vias se descartan porque invalidate solo borra una clave por id ya autenticado o ya autorizado, y una fallo de invalidacion nunca decide el permiso, solo deja la cache estancada como mucho el TTL previo.

Judgment day con dos jueces por tocar el limite de autorizacion. Ronda uno hallo real el bypass de IamAccountLoaderAdapter, se corrigio, y una prueba fallo de puntualidad en el test de fail soft, se corrigio. Ronda dos aprobada, solo quedan dos sugerencias de bajo riesgo aceptadas como esta, doble invalidacion cuando cambian permisos y tenants a la vez en la misma llamada, sin coste real porque invalidate es idempotente, y falta un test que combine el modo strict con un fallo del invalidador, la logica ya aisla ese caso pero no tiene test dedicado. Suite completa del comando declarado, pnpm --filter aurora-back test, en verde, 281 suites y 2470 tests.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (unnamed-failure)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: respuesta a Blocked
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-96/intento-2
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-16 00:00
---
unnamed-failure
Rama: task/T-96
Log: .backlog/.dispatch/T-96/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-16 06:05
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/230
---

created: 2026-09-16 06:30
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
