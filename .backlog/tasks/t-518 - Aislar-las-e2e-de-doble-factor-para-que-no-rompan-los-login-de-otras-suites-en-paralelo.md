---
id: T-518
title: >-
  Aislar las e2e de doble factor para que no rompan los login de otras suites en
  paralelo
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-20T22:56:28Z'
updated_date: '2026-12-20T23:36:46Z'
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
- [x] #1 La causa de la colisión queda corregida en origen: ninguna suite e2e cambia un estado global que otra suite lea mientras corren en paralelo
- [x] #2 La e2e completa (pnpm test:e2e --maxWorkers=4 desde backend/) pasa 5 veces seguidas sin fallos de login por el reto de doble factor
- [x] #3 Las dos suites de doble factor siguen cubriendo lo mismo: two-factor-sign-in y two-factor-self-service pasan solas
- [x] #4 Procesos y reglas de negocio de `iam` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #5 Manual de `iam` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
## Evidencia de los criterios

- #1: las dos suites sustituyen TOOLS_KEY_VALUE_CONFIG por el doble de backend/test/acceptance/iam/two-factor-policy.fixture.ts; ya no queda ninguna escritura en tools_key_value de iam.twoFactor.required (commit 21624a178f).
- #2: e2e completa con --maxWorkers=4, 5 pasadas seguidas: 0 fallos 'expected 204, got 200'. Pasadas 2-4 completas en verde. Pasadas 1 y 5: una suite distinta falla al arrancar (masked-property-query-guard; mailbox-unsaved-connection-test) por Unique constraint violation en el sembrado de arranque (automation rules-engine-field; business-partner-portal extraction-field). Es otra colisión, sin relación con esta tarea.
- #3: two-factor-sign-in + two-factor-self-service solas: 48/48. Con el doble forzado a false fallan 5: la sustitución llega al servicio.
- #4: sin cambios — pnpm br:check (working tree): 0 reglas impactadas; pnpm processes:validate OK; el diff solo toca backend/test/.
- #5: sin cambios — el diff no cambia comportamiento visible para el usuario.
- DoD: test command declarado en verde; Prettier OK en los 3 ficheros; tsc sin errores; 0 señales de complejidad; PR #13.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised de la tarea
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #13
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-20T23:36:46Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
