---
id: T-378
title: El asistente recuerda la conversación y convive con los formularios en diálogo
status: In Progress
assignee: []
created_date: '2026-11-08T18:10:00Z'
updated_date: '2026-11-10T15:17:00Z'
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
- [ ] #1 El modelo recibe los últimos N turnos (question y answer) de la misma conversación y de la misma cuenta; una conversación de otra cuenta nunca se lee
- [ ] #2 El chat tiene un botón «Nueva conversación» que vacía los mensajes y empieza otro conversationId
- [ ] #3 Con un formulario en diálogo abierto, el usuario puede escribir en el chat sin que el diálogo se cierre ni pierda lo escrito (medido en el navegador)
- [ ] #4 Los diálogos de formulario generados no se cierran con un clic fuera; sí con Cancelar, la X y Escape
- [ ] #5 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
