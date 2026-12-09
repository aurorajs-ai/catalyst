---
id: T-378
title: El asistente recuerda la conversación y convive con los formularios en diálogo
status: Done
assignee: []
created_date: '2026-11-08T18:10:00Z'
updated_date: '2026-11-10T22:34:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-30
dependencies:
  - T-379
priority: medium
type: feature
ordinal: 250001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: (1) cada pregunta llega al modelo sola, sin los turnos anteriores, así que una respuesta como «quiero express» no tiene contexto; (2) con un formulario en diálogo abierto, pulsar en el chat del asistente cierra el diálogo y borra lo escrito.

Evidencia (medido en la exploración de T-371, 2026-11-08):
- La petición al modelo tiene un único mensaje (backend/src/@app/tools/anthropic/shared/functions/tools-anthropic-build-assistant-request.function.ts:26) y conversationId «carries no meaning for the model» (tools-ask-assistant-assistant-usage.handler.ts:43).
- En localhost, con el chat abierto y el alta de iam/tenant en diálogo: el clic en la caja del chat cae en cdk-overlay-backdrop, el diálogo se cierra (Spartan: hasBackdrop true, closeOnOutsidePointerEvents true) y al reabrirlo «Nombre» está vacío. Afecta a todos los módulos con detailMode: dialog.

Hecho cuando:
- El backend envía al modelo una ventana fija de los últimos turnos guardados (solo question y answer) de esa conversación y de esa cuenta (accountId del token). Sin resumen ni compaction.
- El chat tiene un botón «Nueva conversación» que vacía los mensajes y genera otro conversationId (reutiliza reset()).
- El panel del chat queda por encima de cualquier fondo de diálogo, y los diálogos de formulario generados usan closeOnOutsidePointerEvents="false" (plantilla de la lista). El diálogo sigue cerrándose con Cancelar, la X y Escape.
Change OpenSpec: assistant-conversation-memory (bloque 1 de 3; ver notas de T-371).

Test command: pnpm --filter aurora-back test src/@app/tools/assistant-usage/

Files to touch:
- openspec/changes/assistant-conversation-memory/
- backend/src/@app/tools/assistant-usage/
- backend/src/@app/tools/assistant-conversation/
- backend/src/@app/tools/anthropic/
- frontend/src/app/domains/admin/apps/tools/assistant/
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El modelo recibe los últimos N turnos (question y answer) de la misma conversación y de la misma cuenta; una conversación de otra cuenta nunca se lee
- [x] #2 El chat tiene un botón «Nueva conversación» que vacía los mensajes y empieza otro conversationId
- [x] #3 Con un formulario en diálogo abierto, el usuario puede escribir en el chat sin que el diálogo se cierre ni pierda lo escrito (medido en el navegador)
- [x] #4 Los diálogos de formulario generados no se cierran con un clic fuera; sí con Cancelar, la X y Escape
- [x] #5 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
## Evidencia de los criterios (2026-11-10)

- #1 Ventana de turnos: ToolsGetAssistantConversationWindowService filtra por accountId del token y conversationId, rowId desc, limit N=5 (MAX_ASSISTANT_PREVIOUS_TURNS), orden cronológico, solo question/answer. e2e assistant-ask (bloque conversation memory, REST y GraphQL): otra cuenta con el mismo conversationId recibe []; otra conversación de la misma cuenta, []; más de N turnos, solo los N últimos. 57/57.
- #2 Botón «Nueva conversación»: newConversation() vacía mensajes y rota el conversationId; el asistente sigue encendido. Specs del asistente 67/67; medido en el navegador.
- #3 Medido en el navegador (localhost:4264, alta de iam/tenant en diálogo con el chat abierto): clic real y escritura en el chat; el diálogo sigue abierto y Nombre conserva el valor. Mecanismo: el chat mueve su host al final de .cdk-overlay-container en Dialog.afterOpened (Spartan usa usePopover:false), salvo con la hoja de ayuda del manual abierta.
- #4 closeOnOutsidePointerEvents="false" en la plantilla .eta, test de emisión, goldens y las 27 listas generadas. Medido: clic en el fondo no cierra; Cancelar, la X y Escape sí.
- #5 /processes:check tools: sin cambios. /business-rules:check tools: sin contradicciones con BR-TOOLS-ASSISTANT-USAGE-001/002, BR-TOOLS-ASSISTANT-CONVERSATION-001 (se mantiene: gobierna la API de lectura) y BR-IAM-ACCOUNT-009. Regla nueva BR-TOOLS-ASSISTANT-USAGE-003: la crea /business-rules:promote tras el archivado (workflow A 5.a); la cita @rule ya está en el handler.

Gates: spec conformity (fresh), /security-review sin hallazgos, judgment-day dos jueces APPROVED tras 1 ronda de fix, /code-review high (2 hallazgos corregidos). hr:lint-barrels: 37 violaciones, las mismas que en main.

PR: https://github.com/avvale/aurora-catalyst/pull/679 (rama task/T-378, commit da64a7f52).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #679
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-10T22:34:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
