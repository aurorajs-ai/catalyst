---
id: T-519
title: >-
  Evitar que dos arranques simultáneos de la app siembren la misma fila en la
  e2e
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-21T08:06:57Z'
updated_date: '2026-12-21T09:32:12Z'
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
- [x] #1 La causa de cada choque está medida y corregida donde nace: registrar de automation y reconciler de extraction-field
- [x] #2 5 e2e completas seguidas con --maxWorkers=4 sin ningún ConflictException en el arranque
- [x] #3 Procesos y reglas de negocio de `automation` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #4 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #5 Manual de `automation` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #6 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Evidencia de los criterios (PR #27, fusionada 2026-12-21 09:27 UTC):
- #1: cerrojo pg_advisory_xact_lock como primera sentencia de la transacción en el registrar de automation y en el reconciler de extraction-field.
- #2: 5 e2e completas seguidas con --maxWorkers=4 sobre el código final: 5/5 en verde (1183 tests), 0 ConflictException.
- #3 automation: sin cambios. Ninguna regla de rules-engine.md ni ningún proceso de processes.yaml describe el orden ni la concurrencia del registro; processes:validate y br:validate en verde.
- #4 business-partner-portal: actualizados BR-BPP-EXTRACTION-FIELD-002 (derogada), BR-BPP-EXTRACTION-FIELD-005 (sucesora), BR-BPP-EXTRACTION-FIELD-004 (caso 6 reformulado). Procesos sin cambios.
- #5 manual de automation: sin cambios. Los capítulos rules-engine-entity y state-machine-machine dicen que la aplicación da de alta las entidades; el cambio solo serializa ese alta.
- #6 manual de business-partner-portal: sin cambios. Ningún capítulo describe la reconciliación de campos al arranque.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised del triaje
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #27
<!-- SECTION:NOTES:END -->
