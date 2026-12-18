---
id: T-503
title: Verificar si el e2e de bloqueo del doble factor es inestable
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-17T08:37:58Z'
updated_date: '2026-12-18T09:11:42Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:o-auth
milestone: m-25
dependencies: []
references:
  - T-459
priority: low
type: spike
ordinal: 376001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el test e2e «five wrong codes lock the step…» falló una vez y pasó al repetirlo. Si es inestable, puede dar falsos rojos en la CI.

Evidencia: T-459, ejecución de test/acceptance/auditing + test/acceptance/o-auth justo después de test/acceptance/iam; la repetición pasó. Fichero: backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:479. Causa sin investigar.

Hecho cuando: se reproduce y se corrige la causa, o se descarta con N ejecuciones medidas.

Test command: pnpm --filter aurora-back test:e2e test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts

Files to touch:
- backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Se ejecuta el test repetidas veces (solo y tras test/acceptance/iam) y se documenta el resultado medido
- [ ] #2 Si falla, la causa queda identificada y corregida en su origen; si no, la tarea se cierra con la medición
- [ ] #3 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #4 Manual de `o-auth` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
