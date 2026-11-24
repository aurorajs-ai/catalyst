---
id: T-446
title: >-
  El asistente sabe en qué pantalla está el usuario cuando la pregunta la señala
  sin nombrarla
status: Done
assignee: []
created_date: '2026-11-24T08:55:00Z'
updated_date: '2026-11-24T12:08:00Z'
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
- [x] #1 La batería tiene 3 o 4 preguntas que señalan la pantalla sin nombrarla, cada una con su ruta y su sección esperada
- [x] #2 Una ejecución real con el modelo mide esas preguntas sin cambiar el asistente, y la medición queda en las notas
- [ ] #3 Si fallan por elegir otra pantalla: el mensaje del usuario lleva el camino de la pantalla actual, el prompt fijo no cambia de forma que rompa el prefijo cacheable, y esas preguntas pasan sin bajar la precisión de validación
- [x] #4 Si no fallan: la tarea se cierra sin código y el README registra la medición
- [x] #5 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Medición 2026-11-24 (claude-haiku-5-5, 5 candidatos, asistente sin cambios, results/assistant-contract-2026-11-24T11-58-51.465Z.json): 41/45 (91 %), tune 25/28, validate 16/17 (94 %), recuperación 96 %. Preguntas que señalan la pantalla: here-create-role y here-purpose-tenant pasan. here-delete-tenant falla en la capa retrieval: iam.tenant.editar-o-eliminar-un-tenant no se envía y el modelo cita iam.account.eliminar-una-cuenta (otra pantalla). here-what-country falla en la capa retrieval: common.country.intro no se envía y el modelo declara NOT_FOUND. Causa medida en ManualSearchHandler.openScreenFirst: la ruta solo reordena los aciertos léxicos; una sección de la pantalla sin coincidencia léxica («borro», «aquí») nunca llega al modelo. Una línea con el camino de la pantalla no lo corrige. Otros fallos (list-secret-search, delete-steps): citas incompletas, filas anteriores a T-446. Decisión del propietario: cerrar sin código y abrir una tarea para la recuperación.

Evidencia de los criterios: #1 here-create-role, here-delete-tenant (tune), here-purpose-tenant, here-what-country (validate) en questions.es.json, cada una con route y expectedSectionIds (commit e66ff3c12). #2 medición en la nota anterior. #3 no aplica: los fallos no son por elegir otra pantalla con la sección enviada, sino por recuperación; sigue en T-447. #4 README, «Weak signals», viñeta here-*. #5 sin cambios: el diff solo toca datos de prueba y el README de backend/test/assistant-contract, ningún comportamiento de tools. #6 sin cambios: ningún capítulo describe la batería. DoD: harness 61/61 tests, Prettier OK en los dos ficheros, lint de barrels sin avisos en el diff (el único aviso, HR-BARRELS-005 en assistant-usage-policy-list.component.ts, es anterior).

## Registro de ejecución

- **Modo:** supervisada — la ejecución real del modelo necesita la clave de API en una terminal aparte
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #773
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-24T12:08:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
