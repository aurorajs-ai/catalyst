---
id: T-502
title: El seeder de categorías de informes no debe pisar las ediciones del operador
status: To Do
assignee: []
created_date: '2026-12-17T08:37:57Z'
labels:
  - tier:minor
  - lane:local
  - path:direct
  - mode:headless
  - bc:reporting
dependencies: []
references:
  - T-459
priority: medium
type: bug
ordinal: 375001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el seeder de categorías de informes documenta inserción sin actualización (ON CONFLICT DO NOTHING), pero ejecuta DO UPDATE: en cada arranque vuelve a escribir los valores de fábrica sobre lo que un operador haya editado (por ejemplo, el color).

Evidencia: reporting-seed-report-categories.service.ts llama a insert con conflictTarget ['name'] y sin conflictUpdateFields; core-back toma entonces todas las columnas (drizzle-base.repository.ts, resolveConflictUpdateFieldNames). Medido en T-459: 8 registros de auditoría por arranque, uno por categoría. Ya existe en main.

Hecho cuando: un arranque no modifica ninguna categoría existente.

Test command: pnpm --filter aurora-back test src/@app/reporting/report-category/

Files to touch:
- backend/src/@app/reporting/report-category/application/create/reporting-seed-report-categories.service.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El seeder pasa conflictUpdateFields vacío y core-back emite ON CONFLICT DO NOTHING
- [ ] #2 Un test falla si el seeder vuelve a emitir DO UPDATE
- [ ] #3 Procesos y reglas de negocio de `reporting` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #4 Manual de `reporting` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
