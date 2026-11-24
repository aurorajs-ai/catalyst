---
id: T-438
title: >-
  Voz del asistente: conversación natural con interrupción, respuestas para el
  oído y voz en streaming
status: In Progress
assignee: []
created_date: '2026-11-22T21:03:00Z'
updated_date: '2026-11-23T22:57:00Z'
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
- [ ] #1 Un prototipo mide si la cancelación de eco de Chrome elimina la reproducción de Web Audio en manos libres; el resultado decide el diseño de la interrupción
- [ ] #2 En manos libres, la voz del usuario mientras el asistente habla detiene la reproducción y abre una frase nueva
- [ ] #3 Una pregunta hecha por voz recibe una respuesta escrita para el oído; la respuesta escrita del chat no cambia
- [ ] #4 La respuesta del modelo llega en streaming y el TTS pronuncia frase a frase; el primer audio llega antes que con la respuesta completa (medido)
- [ ] #5 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
