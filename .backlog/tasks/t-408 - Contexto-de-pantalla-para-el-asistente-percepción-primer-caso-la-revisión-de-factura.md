---
id: T-408
title: >-
  Contexto de pantalla para el asistente: percepción, primer caso la revisión de
  factura
status: Done
assignee: []
created_date: '2026-11-16T08:29:00Z'
updated_date: '2026-11-16T12:41:00Z'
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
- blueprint/tools/business-rules/
- blueprint/business-partner-portal/manual/
- blueprint/tools/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Alcance solo percepción: el asistente lee el contexto de pantalla y no ejecuta operaciones con efectos (quedan para otro change)
- [x] #2 Registro de contexto de pantalla junto a AssistedFormService, por aportaciones: cada componente registra sus secciones con el id de la pantalla y las retira con DestroyRef; dos aportaciones de la misma sección fallan a la vista
- [x] #3 El registro de formulario no cambia; la petición al asistente lleva screen junto a form
- [x] #4 Vocabulario cerrado y tipado en GraphQL (status, issues, actions, facts, rows), validado y con límites por sección en el backend, y convertido a texto con un único código para todas las pantallas
- [x] #5 actions publica todas las acciones de la pantalla con sus condiciones con nombre que faltan; available significa que la pantalla muestra el botón, no que el backend lo acepte
- [x] #6 flowActionsOf devuelve todas las acciones con condiciones nombradas desde un Record<ReviewFlowAction, …>; los botones y el contexto leen la misma fuente
- [x] #7 Sin test de render: cada dato visible del contexto sale de una fuente compartida (invoice().state, invoice().issues, flowActionsOf, view())
- [x] #8 rows lleva el recuento y solo las filas con avisos; las etiquetas llegan traducidas desde el frontend; nada que la pantalla no muestre
- [x] #9 Artefactos nuevos (registro de pantalla en @aurora, input screen en tools) aprobados por el responsable con la Architectural Artifact Gate antes de apply
- [x] #10 /security-review ejecutado sobre el input nuevo hacia el modelo
- [x] #11 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #12 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #13 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #14 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #15 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
## Registro de ejecución

- **Modo:** supervisada — sesión interactiva con el responsable (modo OpenSpec interactivo)
- **Resultado del intento 1:** completado; PR #727 fusionada
- **Rondas de corrección:** 1 — revisor: judgment-day (dos jueces ciegos) + /code-review high; 4 hallazgos verificados y corregidos, re-juicio acotado APPROVED
- **Arreglos posteriores al merge:** PR #728 (archivo, BR-TOOLS-ASSISTANT-USAGE-006) falló en CI por el espejo del CLI y la línea base BR/HR del hook sin refrescar; corregido en db2adcc7a
- **Intervenciones humanas:** aprobación de A1/A2, login en el navegador para la prueba manual, decisión de la forma de las filas con varios impuestos — tipo: decisión y entorno
- **Fallos de entorno:** MCP de backlog con ENOENT (se usó el CLI); el packager necesitó `pnpm --dir packages/cli install`
- **Tiempo de ciclo:** 2026-11-16 (una sesión)
- **Fuente:** PR #727, PR #728, aurora-catalyst-docs#11

Architectural Artifact Gate (criterio #9): el responsable aprobó A1 (registro de contexto de pantalla en @aurora, frontend/src/@aurora/modules/screen-context/) y A2 (input screen del asistente en tools) tal como están en openspec/changes/add-assistant-screen-context/design.md «Architectural artifacts», el 2026-11-16, antes de cualquier cambio de código.

Prueba manual 7.5 (2026-11-16, pnpm dev del worktree, backend :9145, frontend :4265):
- Factura 2026/000006 (IN_REVIEW, DOUBTFUL_DOCUMENT, sin proveedor). Pregunta «¿Por qué no puedo aceptar la revisión?». Respuesta: «No puedes aceptar la revisión porque la factura no tiene proveedor asignado: el campo Proveedor está vacío. Para aceptarla, primero elige el proveedor en Modificar y guarda. Después el botón Aceptar revisión aparecerá.» Cita: «Aceptar la revisión de un documento dudoso». Evidencia del criterio #5: la acción no mostrada se explica por su condición que falta (SUPPLIER_ASSIGNED).
- Factura 2026/000004 (IN_REVIEW, WITHOUT_SUPPLIER + TAX_ERROR, 2 trazas TAX_AMBIGUOUS). Pregunta «¿Qué línea tiene el error?». Respuesta: «La línea con el error es la 1: «Curso de iniciación a la microcirugía (9 al 12 febrero 2026). Inscripcion: BAQUERO RODRÍGUEZ, JUAN DAVID». Tiene un impuesto leído del documento que no está en el catálogo de impuestos, por eso la factura tiene la incidencia Error de impuestos. […]» Sin cita de sección (respuesta solo de la pantalla). Evidencia del criterio #8: rows con la etiqueta «n. descripción» de la fila con aviso.

Revisiones del grupo 9 (2026-11-16):
- #11 tools — procesos y reglas: sin cambios. processes:validate pasa; br:check --branch task/T-408 casa BR-TOOLS-ASSISTANT-USAGE-001/003/004/005 y el diff no contradice ninguna. La regla nueva de tools/assistant-usage se cristaliza tras el archive con /business-rules:promote.
- #12 business-partner-portal — procesos y reglas: sin cambios. review-supplier-invoice no cambia de pasos; REVIEW_FLOW_CONDITIONS reproduce los casos anteriores de flowActionsOf (BR-BPP-PURCHASE-INVOICE-HEADER-042/054/056/075 se mantienen; -057 fuera del diff).
- #13 manual de tools: actualizado docs/manual/{es,en}/04-asistente.md (la respuesta usa también lo que muestra la pantalla; apartado nuevo «Preguntar sobre lo que muestra la pantalla»). Capítulos blueprint/tools/manual/*/assistant-*.md sin cambios.
- #14 manual de business-partner-portal: actualizado purchase-invoice-header (es, en): preguntar al asistente por la factura abierta y el aviso «Esperado …, leído …» en un impuesto de línea.
- pnpm manual:compile: 2 idiomas, 796 secciones.

Revisión de seguridad 10.2 (contexto nuevo, 2026-11-16): sin hallazgos altos ni medios. Un hallazgo bajo, verificado: quote() de screenText es JSON.stringify y no neutraliza < >, así que un texto de OCR puede contener '</screen>' dentro de un valor entrecomillado; los saltos de línea quedan escapados, así que no se puede falsificar la estructura del bloque. Impacto acotado: el asistente no tiene escritura que ese texto pueda dirigir (citas, acciones guiadas y formWrites se filtran en el servidor; esta pantalla no registra formulario asistido) y la respuesta se pinta con interpolación de Angular. Sin incidente detrás: no genera código (regla de oro 3). Comprobado también: autorización sin cambios (@Auth tools.assistant.ask), límites que rechazan y no recortan, validación antes de la cuota, screen ni se guarda ni se registra en el log, patrón de screenId anclado y lineal.

Verificación 10.1-10.4 (2026-11-16):
- 10.1 SPEC CONFORMITY: 52 implementados, 3 parciales, 0 ausentes. Parcial corregido: por REST se descartaban claves fuera del vocabulario; ahora se rechazan (commit f4913febc). Los otros dos parciales son estructurales o de extremo a extremo con el modelo, cubiertos por la prueba manual.
- 10.3 judgment-day (dos jueces ciegos) + /code-review high. Ronda 1, hallazgos graves verificados: 4. (1) etiqueta de fila 150 frente a descripción varchar(510); (2) avisos de varios impuestos en una fila con máximo 3; (3) descripciones del esquema de salida contrarias a la regla del prompt; (4) botones Modificar/Guardar/Cancelar con claves literales. Corrección 2 decidida por el responsable: una fila por línea, cada aviso con la etiqueta de su impuesto (lineTaxText compartida con la rejilla), maxWarnings 10, warningMaxLength 450, rowLabelMaxLength 600. Rechazados: 2; INFO: 4. Re-juicio acotado: 4/4 resueltos, 0 defectos nuevos. JUDGMENT: APPROVED.
- 10.4: tests acotados backend 201/201, frontend 477/477; Prettier por workspace limpio; hr:lint-barrels sin infracciones en ficheros del diff (la única coincidencia, business-partner-portal.routes.spec.ts, es previa y no la toca el change); packager 514/514.

Evidencia de los criterios #1-#8 (SPEC CONFORMITY 10.1 + judgment-day aprobado):
- #1 solo percepción: las acciones de pantalla no llevan id y el handler descarta toda acción no ofrecida (handler spec «drops chosen actions that were never offered»); prompt «never choose a screen action».
- #2 ScreenContextService (frontend/src/@aurora/modules/screen-context/) por aportaciones, retirada con DestroyRef, sección duplicada y otro id de pantalla lanzan error (screen-context.service.spec.ts).
- #3 AssistedFormService sin cambios; tools-assistant.service envía screen junto a form (spec «sends form and screen together»).
- #4 ToolsAssistantScreenInput en GraphQL y DTO REST; toolsAssistantReadScreen valida forma cerrada y límites, rechaza y no recorta; un único renderizador screenText.
- #5 reviewScreenActionsOf publica las 7 acciones de la barra con condiciones nombradas; prueba manual 2026-11-16 (2026/000006).
- #6 REVIEW_FLOW_CONDITIONS: Record<ReviewFlowAction, …>; detalle, celda del listado y contexto leen flowActionsOf.
- #7 constructores de purchase-invoice-review-context.derive.ts leen invoice().state/issues, flowActionsOf, view(), reviewWarningText, breakdownTaxText, lineTaxText y REVIEW_ACTION_LABEL_KEYS, compartidos con la pantalla.
- #8 rows: recuento + solo filas con avisos, etiquetas traducidas en el frontend; prueba manual (2026/000004).

PR abierta: #727 (avvale/aurora-catalyst), con la ronda de judgment-day en aff00b1dc.

Cierre del change (2026-11-16): PR #727 fusionada. Archivado como 2026-11-16-add-assistant-screen-context, con specs sincronizadas (+11 requisitos, ~4 modificados; specs nuevas screen-context y tools-assistant-screen-context). /business-rules:promote: 10 mantiene sin cambios; regla nueva BR-TOOLS-ASSISTANT-USAGE-006 (active, blocking) con cuerpo completo; br:validate 0 errores. Commit a29110c7f.

Documentación técnica con catalyst-docs-from-spec: concepto concepts/frontend/screen-context y guía guides/frontend/publish-screen-context-to-the-assistant (en/es), PR de docs #11 (aurora-catalyst-docs). PR del archivo: #728.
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

created: 2026-11-16T12:41:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
