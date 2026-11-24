---
id: T-439
title: >-
  El asistente registra el modelo, su alojamiento y el coste estimado de cada
  respuesta
status: Done
assignee: []
created_date: '2026-11-23T08:25:00Z'
updated_date: '2026-11-24T08:23:00Z'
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
- blueprint/tools/assistant-conversation.module.yaml
- backend/src/@app/tools/assistant-conversation/
- backend/src/@app/tools/assistant-usage/application/ask-assistant/
- backend/src/@app/tools/tools.seed.ts
- frontend/src/app/domains/admin/apps/tools/assistant-conversation/
- blueprint/tools/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada fila de tools_assistant_conversation guarda el id del modelo que respondió
- [x] #2 La pantalla de conversaciones del asistente muestra modelo, alojamiento y coste
- [x] #3 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #4 Manual de tools revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #5 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #6 Cada fila guarda el alojamiento del modelo (HOSTED / SELF_HOSTED) leído de la tabla key-value por id de modelo, nunca deducido del adaptador
- [x] #7 Cada fila guarda un coste estimado = tokens de entrada y de salida por el precio por millón de la tabla; un modelo ausente de la tabla deja alojamiento y coste vacíos, nunca 0
- [x] #8 La tabla de modelos es una única clave key-value JSON sembrada al arrancar con TOOLS_KEY_VALUE_SEEDER (Haiku 5.5 y los modelos locales a 0); sin módulo ni YAML nuevos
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
Hallazgo 2026-11-23 (T-433.2, 12.2): LM Studio respondió con google/gemma-4-e4b aunque la petición pedía claude-haiku-5-5 (único modelo cargado). El modelo a guardar es el que devuelve la respuesta (`response.model` en OpenAI y en Anthropic), no el valor de `tools.assistant.model`.

Evidencia de los criterios (commit c87b27191, rama task/T-439):
- #1: los adaptadores devuelven el modelo de la respuesta (tools-anthropic-assistant-model.service.ts:59 message.model; tools-openai-compatible-assistant-model.service.ts:76 completion.model); el handler lo guarda en model. Migración 20261123230742_add-assistant-conversation-model-hosting-cost (3 ADD COLUMN nullable).
- #2: columnas y campos de detalle Modelo, Alojamiento y Coste estimado (assistant-conversation.columns.ts, formulario, data-access graphql, i18n en/es). Solo comprobado con el build; no abierto en el navegador.
- #3: procesos con /processes:check — sin cambios; reglas con /business-rules:check — sin cambios (ninguna regla activa cubre modelo, alojamiento ni coste; BR-TOOLS-ASSISTANT-USAGE-001 sigue cumpliéndose).
- #4: actualizado tools.assistant-conversation (en, es): tres columnas nuevas y cómo comparar modelos; manual:compile OK.
- #5: actualizada https://github.com/avvale/aurora-catalyst-docs/pull/16 (concepto guided-actions «Access and cost» y guía de voz, perfil local).
- #6: el alojamiento sale solo de la tabla (tools-assistant-model-cost.function.ts); ningún adaptador lo fija.
- #7: coste = tokens × precio / 1e6; modelo ausente o entrada mal formada da alojamiento y coste NULL, nunca 0 (14 tests de la función + tests del handler).
- #8: una sola clave OBJECT tools.assistant.models sembrada en tools.seed.ts con TOOLS_KEY_VALUE_SEEDER: claude-haiku-5-5 HOSTED 0.10/0.50 y qwen/qwen3.8-27b, google/gemma-4-e4b, qwen/qwen3.6-35b-a3b, google/gemma-4-26b-a4b-qat SELF_HOSTED a 0. Sin módulo ni YAML nuevos.
Verificación: tests de tools 979/979; backend completo 8584 pass, 2 skipped; back build, br:validate, test:manual, test:contracts, test:esm-specifiers, test:boundary, test:packager (502), test:processes, test:catalog, cli:build, cli:test y db:check OK; hr:lint-barrels sin violaciones en los ficheros del cambio.
judgment-day: dos jueces (hay migración). Ronda 1: 1 WARNING verificado (la tabla se leía después de cobrar y un JSON roto perdía la respuesta), corregido leyéndola antes de llamar al modelo, sin try/catch; 1 WARNING refutado midiendo la base (Anthropic devuelve claude-haiku-5-5 sin fecha, 18 lecturas reales). Re-juicio: APPROVED. /code-review medium: 6 hallazgos, 0 aplicados (1 refutado por la misma medición, 5 sin incidente).

PR: https://github.com/avvale/aurora-catalyst/pull/768 (docs: https://github.com/avvale/aurora-catalyst-docs/pull/16).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #768
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-24T08:23:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
