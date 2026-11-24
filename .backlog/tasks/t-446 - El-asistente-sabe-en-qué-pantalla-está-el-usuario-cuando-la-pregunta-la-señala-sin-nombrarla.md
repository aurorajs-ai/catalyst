---
id: T-446
title: >-
  El asistente sabe en qué pantalla está el usuario cuando la pregunta la señala
  sin nombrarla
status: To Do
assignee: []
created_date: '2026-11-24T08:55:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
milestone: m-30
dependencies:
  - T-445
references:
  - T-441
  - T-445
priority: low
type: spike
ordinal: 320001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el modelo no sabe en qué pantalla está el usuario. La ruta actual llega al backend, pero solo ordena la búsqueda. El bloque <screen> solo lo publica la factura de compra, y no lleva el nombre ni el camino de la pantalla. Ante una pregunta que señala la pantalla sin nombrarla («¿cómo creo uno nuevo?», «¿qué hago aquí?»), el modelo puede responder sobre otra pantalla de las secciones enviadas.

Evidencia: ninguna medida todavía. La batería de contrato (backend/test/assistant-contract/questions.es.json) solo tiene preguntas que nombran su pantalla, así que mide el mejor caso (README, «Weak signals»). La revisión de T-441 (2026-11-24) lo detectó como posible hueco.

Hecho cuando: la batería mide 3 o 4 preguntas que señalan la pantalla sin nombrarla. Si fallan por elegir otra pantalla, el mensaje del usuario lleva una línea con el camino de la pantalla actual (no en el prompt fijo) y esas preguntas pasan. Si no fallan, la tarea se cierra sin código, con la medición como evidencia.

Test command: pnpm --filter aurora-back test test/assistant-contract/harness

Files to touch:
- backend/test/assistant-contract/questions.es.json
- backend/test/assistant-contract/README.md
- backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.ts
- backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La batería tiene 3 o 4 preguntas que señalan la pantalla sin nombrarla, cada una con su ruta y su sección esperada
- [ ] #2 Una ejecución real con el modelo mide esas preguntas sin cambiar el asistente, y la medición queda en las notas
- [ ] #3 Si fallan por elegir otra pantalla: el mensaje del usuario lleva el camino de la pantalla actual, el prompt fijo no cambia de forma que rompa el prefijo cacheable, y esas preguntas pasan sin bajar la precisión de validación
- [ ] #4 Si no fallan: la tarea se cierra sin código y el README registra la medición
- [ ] #5 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
