---
id: T-438
title: >-
  Voz del asistente: conversación natural con interrupción, respuestas para el
  oído y voz en streaming
status: Done
assignee: []
created_date: '2026-11-22T21:03:00Z'
updated_date: '2026-11-24T14:00:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
milestone: m-34
dependencies:
  - T-433.1
  - T-433.2
priority: medium
type: feature
ordinal: 312001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en manos libres el usuario no puede interrumpir al asistente mientras habla, las respuestas se escriben para leer (listas, citas) y la voz empieza solo cuando la respuesta entera está lista.
Evidencia: medido en T-433.1 (8.1): primer audio en 2,1–2,7 s, de los que el modelo ocupa 1,4–2,0 s; el owner pidió acercarse a la interacción por voz de Claude.
Hecho cuando: en manos libres la voz del usuario corta la respuesta, la respuesta hablada está escrita para el oído y el primer audio llega con la primera frase del modelo.

Test command: pnpm --filter aurora-back test src/@app/tools/

Files to touch:
- frontend/src/app/domains/admin/apps/tools/assistant/
- backend/src/@app/tools/assistant-voice/
- backend/src/@api/tools/assistant-voice/
- backend/src/@app/tools/anthropic/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un prototipo mide si la cancelación de eco de Chrome elimina la reproducción de Web Audio en manos libres; el resultado decide el diseño de la interrupción
- [x] #2 En manos libres, la voz del usuario mientras el asistente habla detiene la reproducción y abre una frase nueva
- [x] #3 Una pregunta hecha por voz recibe una respuesta escrita para el oído; la respuesta escrita del chat no cambia
- [x] #4 La respuesta del modelo llega en streaming y el TTS pronuncia frase a frase; el primer audio llega antes que con la respuesta completa (medido)
- [x] #5 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
### AC#1 — Prototipo de cancelación de eco (2026-11-24)

Página desechable fuera del repo, en Chrome con los altavoces del MacBook y sin cascos. Usa las mismas restricciones de `getUserMedia` que la app (`channelCount: 1`, `echoCancellation`, `noiseSuppression`) y el mismo VAD (`@ricky0123/vad-web` 0.0.31, Silero v5, umbrales por defecto). Reproduce 28 s de voz en español a 24 kHz por `AudioContext` + `BufferSource`.

| Prueba | echoCancellation aplicado | speechStart | p(voz) máx. | % frames > 0,5 | Eventos |
| --- | --- | --- | --- | --- | --- |
| Silencio, eco ON | true | 0 | 0,088 | 0 | — |
| Interrupción, eco ON (aviso a 8,00 s) | true | 1 | 0,999 | 4,7 | start 9,41 · realStart 9,99 · end 12,39 |
| Silencio, eco OFF (control) | false | 1 | 1 | 88,1 | start 0,17 · end 29,61 |

Conclusión: la cancelación de eco de Chrome elimina la reproducción de Web Audio, y el VAD sigue detectando la voz del usuario encima. Decisión D1: el VAD sigue activo mientras el asistente habla, y la reproducción se corta con `onSpeechRealStart`, unos 0,6 s después de `onSpeechStart`, para que una tos no la corte.
Límite: se midió en un solo Mac y con un solo volumen.

### Spikes 1.2 y 1.3 — streaming con salida estructurada estricta (2026-11-24): GO en los dos adaptadores

Scripts desechables en `backend/test/spike-t438/`, que no se suben al repo. Cada script usa la petición real del adaptador y las secciones reales del manual: Orama + `ManualSearchHandler` + expansión de enlaces, entre 13 y 21 secciones por pregunta. Las 5 preguntas reales tratan de key-value, procedure, migration, custom fields y mailbox.

**Anthropic `claude-haiku-5-5`** (`messages.stream` + `finalMessage()`, el mismo `output_config`):

| # | primer carácter de `answer` (ms) | fin de `answer` (ms) | respuesta completa (ms) | in/out tokens |
| --- | --- | --- | --- | --- |
| 1 | 1563 | 2010 | 2318 | 5000/285 |
| 2 | 656 | 1027 | 1180 | 4201/185 |
| 3 | 818 | 1145 | 1398 | 4060/216 |
| 4 | 762 | 1775 | 2125 | 6302/410 |
| 5 | 691 | 1480 | 1858 | 6488/391 |

Los 5 streams se aceptaron, los 5 JSON son válidos y en los 5 `answer` llega primero. El uso llega en el mensaje final, y el `stop_reason` es `end_turn`. Cada respuesta llega en 28 a 69 deltas.

**LM Studio `google/gemma-4-e4b`** (`stream: true`, `include_usage`, `response_format` json_schema strict):

| # | primer carácter de `answer` (ms) | fin de `answer` (ms) | respuesta completa (ms) | in/out tokens |
| --- | --- | --- | --- | --- |
| 1 (en frío) | 4176 | 6301 | 7978 | 2654/211 |
| 2 | 934 | 2158 | 2803 | 2070/105 |
| 3 | 911 | 1585 | 2339 | 2056/84 |
| 4 | 1524 | 3108 | 4788 | 3415/178 |
| 5 | 1556 | 7013 | 8271 | 3432/360 |

Los 5 streams se aceptaron, los 5 JSON son válidos y en los 5 `answer` llega primero. El uso llega en el último chunk, que no tiene `choices`, y el `finish_reason` es `stop`. Llega un delta por token.

Gate 1.4: GO en los dos perfiles. Lo registré en design.md D5.

### 3.3 — Batería de contrato con `channel: 'text'` (2026-11-24, claude-haiku-5-5, es)

| Candidatas | Total | Ajuste | Validación | Recuperación | Falsos rechazos | Falsas respuestas | Fallos de parseo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 5 | 85 % | 85 % | 86 % | 98 % | 0 | 0 | 0 |
| 3 | 85 % | 81 % | 93 % | 98 % | 0 | 0 | 0 |
| 10 | 80 % | 85 % | 71 % | 100 % | 0 | 0 | 0 |

Fallos con 5 candidatas: list-secret-search, type-json, delete-undo, process-grant-access, process-new-user (recuperación) y out-invoices.
La última cifra registrada es la de T-356, ronda 2: un 85 % en total y un 93 % en validación. Esta ejecución también da un 85 % en total.
No hay regresión atribuible al cambio, por dos motivos:

- Para `text`, el diff de `toolsAssistantBuildModelMessages` solo añade `VOICE_INSTRUCTION` cuando `channel === 'voice'`.
- `toolsAnthropicBuildAssistantRequest` no cambia, y una instantánea fija la salida `text`.

La petición que recibe el modelo con `text` es idéntica byte a byte a la de antes. La diferencia en validación con 5 candidatas viene de la variación entre ejecuciones del modelo.
El test de la batería falla por su aserción `failedIds == []`. Esa aserción ya fallaba antes de este cambio, porque la batería nunca llega al 100 %.

Evidencia de criterios (2026-11-24):
- #1: prototipo de cancelación de eco (tabla de arriba); decisión D1.
- #2: prueba 7.5 en el navegador (altavoces del MacBook, sin cascos): la voz del asistente no se corta sola; la voz del usuario corta el audio y la pregunta nueva recibe respuesta. Código: onSpeechRealStart + voice:cancel-speech (frontend tools-assistant-voice.service.ts); tests del servicio de voz del frontend y del gateway.
- #3: canal 'voice' con VOICE_INSTRUCTION fuera del prefijo cacheable; 'text' idéntico byte a byte (snapshot en el spec del builder; batería de contrato 85 %, igual que T-356). Prueba 7.5: respuesta hablada sin listas ni tablas; el chat muestra la respuesta completa. Defecto visto y corregido: «Los sections» (795370737).
- #4: askStream en los adaptadores Anthropic y OpenAI-compatible + TTS por frases. Primer audio, mediana de 4 turnos: 2905 ms (main) -> 1894 ms (rama), -35 %. Perfil local: datos del spike (decisión del propietario).
- #5: /processes:check -> tools: sin cambios. /business-rules:check -> rutas Implementa de BR-TOOLS-ASSISTANT-USAGE-005 y -006 actualizadas; derogaciones de -007/-008/-009 y 3 reglas nuevas declaradas en proposal.md para promote al archivar. br:validate 0 errores 0 avisos.
- #6: actualizado docs/manual/{es,en}/04-asistente.md («Hablar con el asistente»: interrumpir, respuestas habladas más cortas, el chat guarda la respuesta completa, la frase espera al turno anterior). manual:compile OK.
- #7: la skill catalyst-docs-from-spec no existe en el repo; revisión manual: actualizados blueprint/tools/CONTEXT.md, backend/.claude/skills/catalyst-tools/SKILL.md (Voice) y assistant-voice/README.md; registro de skills sin cambios. El paso del proyecto docs va tras el archivo (seguimiento del cambio).
- Verificación: conformidad con el spec en contexto nuevo (45/52, 3 huecos corregidos: retención en pulsar para hablar, uso de Anthropic al cortarse el stream, texto de voice:speak). /security-review: sin hallazgos. judgment-day: 2 rondas, APROBADO (VOICE_FAILED dentro de voice:turn, Stop cancela la voz del servidor, extractor dividido, espejo, test de voz cancelada). Fusión con main (44 commits) revisada en contexto nuevo; quitado un fallo por nombre de modelo ausente que main no tiene.
- DoD: backend tools+manual 1272 tests y frontend assistant 317 tests en verde; tsc limpio; Prettier OK en el diff; hr:lint-barrels sin violaciones en los ficheros de la rama (las 39 del repo ya estaban en main); espejo del packager limpio.

PR #774 abierta a main.

## Registro de ejecución

- **Modo:** supervisada — tier:complex con SDD en modo interactivo y medidas en el navegador con el propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** LM Studio
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #774

Cierre tras el merge del PR #774 (2026-11-24): cambio archivado como openspec/changes/archive/2026-11-24-add-assistant-voice-barge-in-and-streaming con specs sincronizadas (validate --specs 222/222). /business-rules:promote: derogadas BR-TOOLS-ASSISTANT-USAGE-007, -008, -009; nuevas activas BR-TOOLS-ASSISTANT-USAGE-010, -011, -012; citas @rule movidas. PR #776.

Proyecto docs (catalyst-docs-from-spec, 2026-11-24): actualizadas concepts/frontend/assistant-voice-channel.md y guides/frontend/enable-voice-in-the-assistant.md (en y es). aurora-catalyst-docs PR #18.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-24T12:53:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
