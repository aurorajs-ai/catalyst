---
id: T-518
title: >-
  Aislar las e2e de doble factor para que no rompan los login de otras suites en
  paralelo
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-20T22:56:28Z'
updated_date: '2026-12-20T22:59:09Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:iam
milestone: m-25
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/12
priority: medium
type: bug
ordinal: 390001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: dos suites e2e activan la clave global `iam.twoFactor.required` en `tools_key_value`. Mientras está activa, cualquier otra suite que hace login en paralelo recibe el reto de doble factor (200) en lugar del 204 y falla. Un rojo intermitente sin relación con el cambio impide poner la e2e como puerta en la CI.

Evidencia: e2e completa sobre `origin/main` `9173603264` (2026-12-20, `--maxWorkers=4`, 125 s): 14 fallos, todos en `test/acceptance/mcp/mcp-server.e2e-spec.ts` (`signInCookie` → `expected 204, got 200`); la suite sola pasa 16/16. La misma colisión, con `password-reset` como víctima: T-279 (2026-10-17) y T-285 (4 de 5 ejecuciones, 2026-10-18). La clave la cambian `test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts` y `test/acceptance/iam/two-factor-self-service.e2e-spec.ts`.

Hecho cuando: la e2e completa pasa sin este fallo en ejecuciones repetidas con `--maxWorkers=4`, y la corrección está en el origen (ninguna suite cambia un estado global que lean las demás mientras corren en paralelo).

Test command: pnpm --filter aurora-back test:e2e test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts test/acceptance/iam/two-factor-self-service.e2e-spec.ts

Files to touch:
- backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts
- backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts
- backend/vitest.config.e2e.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La causa de la colisión queda corregida en origen: ninguna suite e2e cambia un estado global que otra suite lea mientras corren en paralelo
- [ ] #2 La e2e completa (pnpm test:e2e --maxWorkers=4 desde backend/) pasa 5 veces seguidas sin fallos de login por el reto de doble factor
- [ ] #3 Las dos suites de doble factor siguen cubriendo lo mismo: two-factor-sign-in y two-factor-self-service pasan solas
- [ ] #4 Procesos y reglas de negocio de `iam` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #5 Manual de `iam` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
