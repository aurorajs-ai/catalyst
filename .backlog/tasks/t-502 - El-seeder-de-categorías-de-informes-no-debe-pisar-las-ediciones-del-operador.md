---
id: T-502
title: El seeder de categorías de informes no debe pisar las ediciones del operador
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-17T08:37:57Z'
updated_date: '2026-12-18T09:10:46Z'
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
- [x] #1 El seeder pasa conflictUpdateFields vacío y core-back emite ON CONFLICT DO NOTHING
- [x] #2 Un test falla si el seeder vuelve a emitir DO UPDATE
- [x] #3 Procesos y reglas de negocio de `reporting` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #4 Manual de `reporting` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Evidencia (PR #877, commit 423a2f5ce):
- AC1: el servicio pasa conflictUpdateFields: []; core-back resolveConflictUpdateFieldNames devuelve [] (drizzle-base.repository.ts:1050) y el SET vacío emite onConflictDoNothing (l. 826-828).
- AC2: el spec exige conflictUpdateFields = []; visto en rojo (2 fallos) antes del arreglo.
- AC3: reporting no tiene processes.yaml (sin cambios). Reglas: actualizada la evidencia de BR-REPORT-CATEGORY-002 (enunciado intacto); br:validate 0 errores.
- AC4: manual sin cambios: report-category.md:37 (es/en) ya dice que las categorías no vuelven a su valor al reiniciar; el arreglo lo hace cierto.
- DoD: tests 25/25; Prettier y hr:lint-barrels limpios en el diff.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #877
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-18T09:10:46Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
