---
id: T-96
title: >-
  Invalidar la caché de la cuenta autenticada cuando cambian sus permisos o sus
  tenants
status: Blocked
assignee: []
created_date: '2026-09-15 20:11'
updated_date: '2026-09-16 00:00'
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
ordinal: 92000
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
- [ ] #1 Actualizar los permisos, los roles o los tenants de una cuenta invalida su entrada en la caché del proveedor local de autenticación
- [ ] #2 Un test demuestra que, tras estrechar el alcance de una cuenta, la siguiente petición autenticada de esa cuenta ve el alcance nuevo sin esperar a que caduque el TTL
- [ ] #3 La revisión de seguridad en contexto fresco no deja hallazgos confirmados sobre esta superficie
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
created: 2026-09-16 00:00
---
unnamed-failure
Rama: task/T-96
Log: .backlog/.dispatch/T-96/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---
<!-- COMMENTS:END -->
