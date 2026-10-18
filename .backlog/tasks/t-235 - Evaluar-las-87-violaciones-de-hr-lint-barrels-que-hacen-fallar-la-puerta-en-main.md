---
id: T-235
title: 'Evaluar las 87 violaciones de HR-BARRELS-004 que hr:lint-barrels avisa en main'
status: In Progress
assignee: []
created_date: '2026-10-02 07:10'
updated_date: '2026-10-18 19:28'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:harness'
dependencies: []
references:
  - T-176
priority: medium
type: spike
ordinal: 106001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: pnpm hr:lint-barrels sobre todo el repositorio avisa de 87 imports por deep-path (exit 2). No bloquea ninguna puerta: el cierre del despachador lo ejecuta solo sobre el diff y acepta el exit 2 como aviso (scripts/backlog/close.ts, advisoryStatuses: [2]), igual que .husky/pre-commit. Pero el aviso sobre todo el repositorio ya no distingue una violación nueva de las antiguas.
Evidencia: medido en T-176 el 2026-10-02 sobre a6a618ea3. 87 violaciones, todas HR-BARRELS-004 (severidad informational): 62 en ficheros generados ([generado]) y 25 escritos a mano. Por BC: production-planning 22, automation 21, business-partner-portal 17, iam 10, frontend 8, reporting 4, otros 5.
Hecho cuando: cada grupo tiene una decisión registrada (plantilla del generador, código a mano o la propia regla).

Test command: pnpm test:catalog

Files to touch:
- scripts/harness-rules/
- cliter/harness-rules/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada una de las 87 violaciones queda clasificada en un grupo: plantilla .eta del generador, código escrito a mano, o falso positivo de la regla
- [ ] #2 Cada grupo tiene su arreglo hecho o su propia tarea creada con la evidencia
- [ ] #3 Para las 62 violaciones generadas se mide si su origen es una plantilla .eta del generador, y la decisión queda en la tarea
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
