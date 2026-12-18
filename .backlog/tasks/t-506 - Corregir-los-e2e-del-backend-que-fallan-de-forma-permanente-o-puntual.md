---
id: T-506
title: Corregir los e2e del backend que fallan de forma permanente o puntual
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-18T11:12:33Z'
updated_date: '2026-12-18T16:23:14Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
  - bc:iam
  - bc:tools
  - bc:o-auth
dependencies: []
references:
  - T-503
priority: medium
type: spike
ordinal: 378001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la suite e2e del backend tiene 14 tests en rojo en 4 ficheros, y una vez rechazó a la vez todos los códigos TOTP válidos. Un rojo permanente oculta los fallos nuevos.

Evidencia: T-503, ejecución completa `pnpm test:e2e --maxWorkers=4` del 2026-12-18 (fallan igual con y sin el cambio de T-503):
- purchase-invoice-review: 7 fallos («expected 150 to be 176»), DrizzleQueryError al insertar/actualizar legal_entity.
- core-back-exception-status: 2 fallos («expected 'INTERNAL_SERVER_ERROR' to be 404»), `TypeError: account.dTenants is not iterable`.
- user-sensitive-fields-masking: 3 fallos (casos 2, 3 y 4), «expected undefined to be 403».
- assistant-ask: 2 fallos, `toEqual` distinto en los casos REST «access» y «refusal».
- two-factor-sign-in: 1 de 85 ejecuciones, los 11 tests TOTP con 400 a la vez y un timeout de 5 s; hipótesis sin medir: desfase de reloj host↔Postgres en Docker (33 sondas posteriores ≤ 0,6 s).

Hecho cuando: cada fallo tiene su causa medida y queda corregido en origen (test, código o estado de la base de datos local), o descartado con medición.

Test command: pnpm --filter aurora-back test:e2e test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts test/acceptance/iam/core-back-exception-status.e2e-spec.ts test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts test/acceptance/tools/assistant-ask.e2e-spec.ts

Files to touch:
- backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts
- backend/test/acceptance/iam/core-back-exception-status.e2e-spec.ts
- backend/test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts
- backend/test/acceptance/tools/assistant-ask.e2e-spec.ts
- backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 purchase-invoice-review: causa de los 7 fallos medida y corregida en origen, o descartada con medición
- [ ] #2 core-back-exception-status: causa de los 2 fallos (dTenants is not iterable) medida y corregida en origen
- [ ] #3 user-sensitive-fields-masking: causa de los 3 fallos (casos 2, 3 y 4) medida y corregida en origen
- [ ] #4 assistant-ask: causa de los 2 fallos (casos REST access y refusal) medida y corregida en origen
- [ ] #5 Rechazo puntual de códigos TOTP en two-factor-sign-in: se mide si se repite (N ejecuciones con sonda de reloj host↔Postgres) y, si se repite, se corrige en origen; si no, se cierra con la medición
- [ ] #6 Suite e2e completa (pnpm test:e2e --maxWorkers=4) en verde, o cada fallo restante explicado
- [ ] #7 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Procesos y reglas de negocio de `iam` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #9 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #10 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #11 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #12 Manual de `iam` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #13 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #14 Manual de `o-auth` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
