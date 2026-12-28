---
id: T-437
title: Clasificador de relevancia para el modo manos libres
status: To Do
assignee: []
created_date: '2026-11-22T08:28:00Z'
updated_date: '2026-12-28T11:41:14Z'
field_updated_at:
  labels: '2026-12-28T11:41:14.953Z'
labels:
  - tier:medium
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-34
dependencies:
  - T-436
references:
  - T-433
priority: low
type: feature
ordinal: 311001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema potencial: en modo manos libres, el asistente puede recibir frases que no van dirigidas a él (activaciones falsas). El PRD doc-16 propone un clasificador de relevancia.

Aplazado en `/openspec-explore` de T-433 (2026-11-22): no hay ninguna incidencia medida. Esta tarea solo se trabaja si un piloto muestra activaciones falsas; hasta entonces no se diseña nada.

Test command: pnpm --filter aurora-back test src/@app/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Incidencia de activaciones falsas medida en un piloto antes de diseñar
- [ ] #2 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #3 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #4 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
