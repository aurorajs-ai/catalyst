---
id: T-496
title: Pantalla del registro de decisiones del motor de reglas
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-14T18:31:05Z'
updated_date: '2026-12-14T18:36:16Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:automation
milestone: m-17
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/854
  - https://github.com/aurorajs-ai/docs/pull/42
documentation:
  - >-
    openspec/changes/archive/2026-12-14-add-rules-engine-decision-record/proposal.md
priority: medium
type: feature
ordinal: 369001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el registro de decisiones del motor (T-494) solo se ve en la línea de tiempo de la factura de BPP. Para cualquier otra entidad, o para buscar entre todas las decisiones, hay que usar la API o la base de datos: no hay pantalla en `automation`.
Evidencia: blueprint/automation/rules-engine-decision.module.yaml excluye la operación `ui` (excludedOperations); frontend/src/app/domains/admin/apps/automation/ no tiene carpeta rules-engine-decision. Precedente de la misma forma: state-machine-history (solo lectura, con pantalla). La documentación técnica (docs PR #42) dice hoy «no browse screen».
Hecho cuando: un usuario con permiso abre en `automation` la lista de decisiones, la filtra por entidad e item, y en el detalle lee los hechos y el «por qué» de cada regla y sus acciones.

Al diseñar: la línea de tiempo de BPP ya pinta reglas, condiciones y acciones de una decisión; decidir si se extrae a un componente compartido (posible artefacto nuevo, Architectural Artifact Gate) o se pinta aparte.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/automation/rules-engine-decision/**/*.spec.ts --watch=false

Files to touch:
- blueprint/automation/rules-engine-decision.module.yaml
- blueprint/automation/manual/
- frontend/src/app/domains/admin/apps/automation/rules-engine-decision/
- frontend/src/app/domains/admin/apps/automation/automation.routes.ts
- frontend/src/app/domains/admin/apps/automation/automation.navigation.ts
- frontend/src/app/domains/admin/apps/automation/automation.types.ts
- frontend/public/i18n/automation/en.json
- frontend/public/i18n/automation/es.json
- openspec/changes/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La lista de decisiones en `automation` muestra fecha, entidad, item, cuenta y reglas cumplidas, y se filtra por entidad e item
- [ ] #2 El detalle de una decisión muestra los hechos del paso y cada regla evaluada (cumplida o no) con sus condiciones (operando, hecho, resultado) y sus acciones (estado, error)
- [ ] #3 La pantalla es solo de lectura y exige el permiso `automation.rulesEngineDecision.get`
- [ ] #4 Procesos y reglas de negocio de `automation` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #5 Manual de `automation` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
