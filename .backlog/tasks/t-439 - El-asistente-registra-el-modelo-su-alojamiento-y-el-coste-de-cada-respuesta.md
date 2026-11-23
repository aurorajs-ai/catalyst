---
id: T-439
title: El asistente registra el modelo, su alojamiento y el coste de cada respuesta
status: To Do
assignee: []
created_date: '2026-11-23T08:25:00Z'
updated_date: '2026-11-23T08:25:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
milestone: m-34
dependencies:
  - T-433
references:
  - T-433.2
priority: medium
type: feature
ordinal: 313001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cada respuesta del asistente se guarda en `tools_assistant_conversation` sin el modelo que la generó. El modelo sale de `tools.assistant.model`, que se cambia en caliente, así que las valoraciones (útil / no útil) y los tokens de Haiku, Gemma y Qwen quedan mezclados y no se pueden comparar ni convertir en coste.

Evidencia: T-433.2 (12.1/12.2, 2026-11-23) comparó tres modelos locales y Haiku en la misma base; las 73 filas de desarrollo (3 valoradas) no dicen qué modelo respondió. Solo las locales se reconstruyen a mano con los logs de LM Studio.

Hecho cuando: cada fila guarda el modelo, si se sirvió en local o por un proveedor (enum declarado por configuración, no deducido del adaptador: el adaptador compatible con OpenAI también apunta a servicios alojados) y el coste de la pregunta calculado con un precio por millón de tokens configurado en key-value (nulo sin precio). Los tokens por pregunta ya se guardan (`inputTokens`, `outputTokens`).

Test command: pnpm --filter aurora-back test src/@app/tools/

Files to touch:
- cliter/tools/assistant-conversation.module.yaml
- backend/src/@app/tools/assistant-conversation/
- backend/src/@app/tools/assistant-usage/application/ask-assistant/
- frontend/src/app/domains/admin/apps/tools/assistant-conversation/
- cliter/tools/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada fila de tools_assistant_conversation guarda el id del modelo que respondió
- [ ] #2 Cada fila guarda un enum de alojamiento (local / proveedor), declarado por configuración y nunca deducido del adaptador
- [ ] #3 Cada fila guarda el coste de la pregunta según un precio por millón de tokens de entrada y de salida configurado en key-value; sin precio configurado el coste queda nulo
- [ ] #4 La pantalla de conversaciones del asistente muestra modelo, alojamiento y coste
- [ ] #5 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #6 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #7 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
