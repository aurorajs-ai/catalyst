---
id: T-407
title: >-
  Limitar la edición de definiciones de reporte a los campos que sobreviven al
  arranque
status: In Progress
assignee: []
created_date: '2026-11-15T15:31:00Z'
updated_date: '2026-11-15T15:55:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:reporting
dependencies:
  - T-402
references:
  - T-402
priority: low
type: enhancement
ordinal: 279001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la pantalla «Definiciones de reporte» deja editar campos que el arranque deshace o que no tienen efecto. Todos los reportes son de sistema (los siembra el cargador desde los cubos): renombrar uno lo recrea con su nombre original y borra el renombrado con sus favoritos; desmarcar isSystem deja una copia; visibility no tiene efecto en filas de sistema. El JSON de la consulta (selection) no se ve, y el botón «Nuevo» abre un alta que nunca se puede guardar.
Evidencia: reporting-system-report-loader.service.ts:185 (find-or-create por definitionKey+name+isSystem) y :292 (borrado por nombre); el cargador siembra isSystem: true y visibility ignorada (:227-231); report-form.component.ts:267,270 exige categoryId y selection sin campo; monaco-editor declarado en report.module.yaml:103 no existe en generador ni frontend. Detectado en T-402 (PR #719).
Hecho cuando: el formulario solo deja editar los campos que se mantienen tras el arranque, muestra selection en solo lectura, y el YAML lo declara.

Decisiones abiertas para el responsable al trabajarla: lastRunAt/lastRowCount (readOnly + escritura propia en el handler de la caché, o solo ocultarlos del formulario); visibility; botón «Nuevo»; selection en solo lectura a mano o en el generador (este último es artefacto arquitectónico). Modelo de solo lectura existente: tools/procedure/features/procedure-view.component.ts.

Test command: pnpm --filter aurora-back test src/@app/reporting/report/

Files to touch:
- cliter/reporting/report.module.yaml
- backend/src/@app/reporting/report/
- backend/src/@api/reporting/report/
- frontend/src/app/domains/admin/apps/reporting/report/
- frontend/public/i18n/reporting/
- packages/cli/src/templates/backend/packages/reporting/src/@app/reporting/report/
- packages/cli/src/templates/backend/packages/reporting/src/@api/reporting/report/
- packages/cli/src/templates/frontend/packages/reporting/src/app/domains/admin/apps/reporting/report/
- packages/cli/src/templates/frontend/packages/reporting/public/i18n/reporting/
- cliter/reporting/manual/
- packages/cli/src/templates/backend/manual/reporting/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 name, definitionKey e isSystem declarados createOnly en report.module.yaml: el formulario de edición los muestra desactivados y un update que los envía responde 400
- [ ] #2 lastRunAt y lastRowCount no son editables desde el formulario, y el handler de la caché sigue escribiéndolos (test que lo prueba)
- [ ] #3 Decisión del responsable sobre visibility y el botón «Nuevo» registrada en las notas y aplicada
- [ ] #4 selection se muestra en solo lectura en el detalle de la definición
- [ ] #5 El cargador de arranque sigue sembrando reportes de sistema (test del cargador en verde)
- [ ] #6 Procesos y reglas de negocio de `reporting` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Manual de `reporting` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decisiones del responsable (2026-11-15, sesión interactiva):
- lastRunAt y lastRowCount: readOnly: true. El handler de la caché escribe por el servicio, que no pasa por @ApplySchema; precedente BR-IAM-USER-003.
- visibility: readOnly: true. Ningún código decide con su valor (reporting-is-report-visible.function.ts:27-30); el cargador sigue escribiendo 'public'. No se elimina la columna.
- Botón «Nuevo»: excludedOperations { operation: create, layers: [ui] }. La API de alta se mantiene.
- selection: createOnly: true y un <pre> de solo lectura escrito a mano en el formulario (región AI customizations). Sin partial nuevo en el generador (artefacto arquitectónico, un solo consumidor).
- name, definitionKey, isSystem: createOnly: true (criterio #1).
<!-- SECTION:NOTES:END -->
