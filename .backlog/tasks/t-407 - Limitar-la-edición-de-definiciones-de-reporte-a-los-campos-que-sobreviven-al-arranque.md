---
id: T-407
title: >-
  Limitar la edición de definiciones de reporte a los campos que sobreviven al
  arranque
status: Done
assignee: []
created_date: '2026-11-15T15:31:00Z'
updated_date: '2026-11-15T16:56:00Z'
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
- blueprint/reporting/report.module.yaml
- backend/src/@app/reporting/report/
- backend/src/@api/reporting/report/
- frontend/src/app/domains/admin/apps/reporting/report/
- frontend/public/i18n/reporting/
- packages/cli/src/templates/backend/packages/reporting/src/@app/reporting/report/
- packages/cli/src/templates/backend/packages/reporting/src/@api/reporting/report/
- packages/cli/src/templates/frontend/packages/reporting/src/app/domains/admin/apps/reporting/report/
- packages/cli/src/templates/frontend/packages/reporting/public/i18n/reporting/
- blueprint/reporting/manual/
- packages/cli/src/templates/backend/manual/reporting/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 name, definitionKey e isSystem declarados createOnly en report.module.yaml: el formulario de edición los muestra desactivados y un update que los envía responde 400
- [x] #2 lastRunAt y lastRowCount no son editables desde el formulario, y el handler de la caché sigue escribiéndolos (test que lo prueba)
- [x] #3 Decisión del responsable sobre visibility y el botón «Nuevo» registrada en las notas y aplicada
- [x] #4 selection se muestra en solo lectura en el detalle de la definición
- [x] #5 El cargador de arranque sigue sembrando reportes de sistema (test del cargador en verde)
- [x] #6 Procesos y reglas de negocio de `reporting` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Manual de `reporting` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Decisiones del responsable (2026-11-15, sesión interactiva):
- lastRunAt y lastRowCount: readOnly: true. El handler de la caché escribe por el servicio, que no pasa por @ApplySchema; precedente BR-IAM-USER-003.
- visibility: readOnly: true. Ningún código decide con su valor (reporting-is-report-visible.function.ts:27-30); el cargador sigue escribiendo 'public'. No se elimina la columna.
- Botón «Nuevo»: excludedOperations { operation: create, layers: [ui] }. La API de alta se mantiene.
- selection: createOnly: true y un <pre> de solo lectura escrito a mano en el formulario (región AI customizations). Sin partial nuevo en el generador (artefacto arquitectónico, un solo consumidor).
- name, definitionKey, isSystem: createOnly: true (criterio #1).

Evidencia de cierre (PR #722):
- AC1: createOnly en report.module.yaml (definitionKey, name, isSystem); disabled() en report-form.component.ts:241-244; 400 probado en reporting-update-report-by-id.handler.spec.ts con el field schema real.
- AC2: lastRunAt/lastRowCount readOnly y fuera del formulario; reporting-update-report-execution-cache.handler.spec.ts prueba la escritura contra el servicio real.
- AC3: decisiones arriba; visibility readOnly; excludedOperations create/ui; sin botón Nuevo en report-list.component.ts; API de alta intacta.
- AC4: <pre> de solo lectura en report-form.component.ts (región AI customizations) y spec del formulario.
- AC5: spec del cargador en verde (121/121 en src/@app/reporting/).
- AC6: procesos sin cambios (reporting no tiene processes.yaml); reglas sin cambios (br:check: coincidencias solo por glob, ninguna regla trata la editabilidad del formulario).
- AC7: manual actualizado: blueprint/reporting/manual/{es,en}/report.md; manual:compile en verde.
- AC8: documentación técnica sin cambios: el cambio usa flags existentes del YAML y la documentación no describe los campos de reporting/report.
- DoD1: back 121/121, front 259/259. DoD2: Prettier en verde; hr:lint-barrels sin violaciones en los staged (38 avisos previos fuera de reporting). DoD4: PR #722.
- Verificación: judgment-day (1 juez, conformidad 6/6), 2 avisos verificados y corregidos, re-juicio limpio; /code-review medium sin bloqueantes. cli:test 5172, test:packager 513, br:validate en verde.

## Registro de ejecución

- **Modo:** supervisada — cuatro decisiones del responsable (caché, visibility, botón Nuevo, selection)
- **Resultado del intento 1:** PR abierto
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 5 — tipo: decisión
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #722
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-15T16:56:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
