---
id: T-519
title: >-
  Evitar que dos arranques simultáneos de la app siembren la misma fila en la
  e2e
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-21T08:06:57Z'
updated_date: '2026-12-21T08:08:55Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:automation
  - bc:business-partner-portal
milestone: m-33
dependencies: []
references:
  - T-518
priority: medium
type: bug
ordinal: 391001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: con la e2e completa en paralelo (--maxWorkers=4), cada fichero arranca su propia app contra la BD compartida y varias siembran a la vez las mismas filas. Una suite distinta falla en el arranque con `ConflictException: Unique constraint violation`. Sola, cada suite pasa.

Evidencia: 5 e2e completas en la rama de T-518 (2026-12-20), 2 en rojo.
- Pasada 1: `o-auth/masked-property-query-guard`, en `AutomationRulesEngineRegistrarAdapter.registerEntity` → rules-engine-field.
- Pasada 5: `tools/mailbox-unsaved-connection-test`, en `business-partner-portal-extraction-field-custom-reconciler.service.ts:122`.

Hecho cuando: la e2e completa en paralelo no falla en el arranque por sembrar dos veces la misma fila.

Test command: pnpm --filter aurora-back test src/@bridges/automation/rules-engine/

Files to touch:
- backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts
- backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La causa de cada choque está medida y corregida donde nace: registrar de automation y reconciler de extraction-field
- [ ] #2 5 e2e completas seguidas con --maxWorkers=4 sin ningún ConflictException en el arranque
- [ ] #3 Procesos y reglas de negocio de `automation` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #4 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #5 Manual de `automation` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #6 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
