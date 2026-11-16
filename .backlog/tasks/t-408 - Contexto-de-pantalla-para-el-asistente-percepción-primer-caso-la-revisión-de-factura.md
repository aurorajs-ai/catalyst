---
id: T-408
title: >-
  Contexto de pantalla para el asistente: percepción, primer caso la revisión de
  factura
status: In Progress
assignee: []
created_date: '2026-11-16T08:29:00Z'
updated_date: '2026-11-16T12:34:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
  - bc:business-partner-portal
dependencies: []
priority: medium
type: feature
ordinal: 280001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el asistente entiende un formulario, no la pantalla. En la revisión de factura (/business-partner-portal/purchase-invoice-header/edit/:id) no puede contestar «¿por qué no puedo aceptar la revisión?» ni «¿qué línea tiene el error?»: solo recibe el bloque <form>, y esa pantalla ni siquiera lo registra.
Evidencia: explore del 16-11-2026 (enfoque B, solo percepción). AssistedFormService tiene una ranura y campos de primer nivel; los datos de la pantalla están repartidos entre el detalle (state, issues, flowActions) y el formulario hijo (view(): totales y avisos por línea y desglose); flowActionsOf (purchase-invoice-review.derive.ts:542) devuelve solo las acciones disponibles; ToolsAskAssistantInput no limita el tamaño del form.
Hecho cuando: la pantalla de factura publica su contexto por secciones y el asistente responde con los datos del registro abierto. Las decisiones del explore están en los criterios.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/modules/
- packages/cli/src/templates/frontend/application/src/@aurora/modules/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/src/app/domains/admin/apps/tools/assistant/
- backend/src/@api/tools/assistant-usage/
- backend/src/@app/tools/assistant-usage/
- backend/src/@app/tools/anthropic/
- cliter/tools/business-rules/
- cliter/business-partner-portal/manual/
- cliter/tools/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Alcance solo percepción: el asistente lee el contexto de pantalla y no ejecuta operaciones con efectos (quedan para otro change)
- [ ] #2 Registro de contexto de pantalla junto a AssistedFormService, por aportaciones: cada componente registra sus secciones con el id de la pantalla y las retira con DestroyRef; dos aportaciones de la misma sección fallan a la vista
- [ ] #3 El registro de formulario no cambia; la petición al asistente lleva screen junto a form
- [ ] #4 Vocabulario cerrado y tipado en GraphQL (status, issues, actions, facts, rows), validado y con límites por sección en el backend, y convertido a texto con un único código para todas las pantallas
- [ ] #5 actions publica todas las acciones de la pantalla con sus condiciones con nombre que faltan; available significa que la pantalla muestra el botón, no que el backend lo acepte
- [ ] #6 flowActionsOf devuelve todas las acciones con condiciones nombradas desde un Record<ReviewFlowAction, …>; los botones y el contexto leen la misma fuente
- [ ] #7 Sin test de render: cada dato visible del contexto sale de una fuente compartida (invoice().state, invoice().issues, flowActionsOf, view())
- [ ] #8 rows lleva el recuento y solo las filas con avisos; las etiquetas llegan traducidas desde el frontend; nada que la pantalla no muestre
- [ ] #9 Artefactos nuevos (registro de pantalla en @aurora, input screen en tools) aprobados por el responsable con la Architectural Artifact Gate antes de apply
- [ ] #10 /security-review ejecutado sobre el input nuevo hacia el modelo
- [ ] #11 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #12 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #13 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #14 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #15 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #727
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-16T12:11:00Z

---

PR mergeado: tarea completada.

---

created: 2026-11-16T12:34:00Z

---

Done escrito a mano revertido a In Progress: la rama task/T-408 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---
<!-- COMMENTS:END -->
