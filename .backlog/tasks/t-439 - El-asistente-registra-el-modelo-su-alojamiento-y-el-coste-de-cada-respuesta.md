---
id: T-439
title: >-
  El asistente registra el modelo, su alojamiento y el coste estimado de cada
  respuesta
status: In Progress
assignee: []
created_date: '2026-11-23T08:25:00Z'
updated_date: '2026-11-23T23:01:00Z'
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

Evidencia: T-433.2 (12.1/12.2, 2026-11-23) comparó tres modelos locales y Haiku en la misma base; las 73 filas de desarrollo (3 valoradas) no dicen qué modelo respondió. Ningún proveedor devuelve el precio en la respuesta (solo tokens), y la Cost API de Anthropic es agregada y exige clave de administrador.

Hecho cuando: cada fila guarda el modelo, su alojamiento y un coste estimado. Alojamiento y precio salen de UNA clave key-value JSON por id de modelo (p. ej. `tools.assistant.models`: `{"claude-haiku-5-5": {"hosting": "HOSTED", "inputPricePerMTok": 0.10, "outputPricePerMTok": 0.50}}`), sembrada al arrancar con `TOOLS_KEY_VALUE_SEEDER` y editada a mano. Sin módulo ni YAML nuevos. Modelo ausente de la tabla: alojamiento y coste vacíos, nunca 0. Los tokens por pregunta ya se guardan (`inputTokens`, `outputTokens`).

Test command: pnpm --filter aurora-back test src/@app/tools/

Files to touch:
- cliter/tools/assistant-conversation.module.yaml
- backend/src/@app/tools/assistant-conversation/
- backend/src/@app/tools/assistant-usage/application/ask-assistant/
- backend/src/@app/tools/tools.seed.ts
- frontend/src/app/domains/admin/apps/tools/assistant-conversation/
- cliter/tools/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada fila de tools_assistant_conversation guarda el id del modelo que respondió
- [ ] #2 La pantalla de conversaciones del asistente muestra modelo, alojamiento y coste
- [ ] #3 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #4 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #5 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #6 Cada fila guarda el alojamiento del modelo (HOSTED / SELF_HOSTED) leído de la tabla key-value por id de modelo, nunca deducido del adaptador
- [ ] #7 Cada fila guarda un coste estimado = tokens de entrada y de salida por el precio por millón de la tabla; un modelo ausente de la tabla deja alojamiento y coste vacíos, nunca 0
- [ ] #8 La tabla de modelos es una única clave key-value JSON sembrada al arrancar con TOOLS_KEY_VALUE_SEEDER (Haiku 5.5 y los modelos locales a 0); sin módulo ni YAML nuevos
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
Hallazgo 2026-11-23 (T-433.2, 12.2): LM Studio respondió con google/gemma-4-e4b aunque la petición pedía claude-haiku-5-5 (único modelo cargado). El modelo a guardar es el que devuelve la respuesta (`response.model` en OpenAI y en Anthropic), no el valor de `tools.assistant.model`.
<!-- SECTION:NOTES:END -->
