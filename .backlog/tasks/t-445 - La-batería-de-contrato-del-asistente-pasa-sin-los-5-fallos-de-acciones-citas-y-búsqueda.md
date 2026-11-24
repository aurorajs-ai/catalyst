---
id: T-445
title: >-
  La batería de contrato del asistente pasa sin los 5 fallos de acciones, citas
  y búsqueda
status: Done
assignee: []
created_date: '2026-11-24T08:19:00Z'
updated_date: '2026-11-24T11:53:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
milestone: m-30
dependencies:
  - T-441
references:
  - T-356
  - T-441
priority: medium
type: bug
ordinal: 319001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la batería de contrato del asistente (backend/test/assistant-contract/) contra claude-haiku-5-5 falla en 5 preguntas, con 4 causas distintas. Así, la batería no sirve para juzgar un cambio de prompt: falla siempre.

Evidencia: ejecución del 2026-11-24 en la rama task/T-441, con 5 candidatos: 85 % total, 85 % de ajuste y 87 % de validación (results/assistant-contract-2026-11-24T08-06-57.490Z.json, git-ignored). La línea base de T-356, ronda 2, fue 85 % / 81 % / 93 %.
- out-invoices, process-grant-access y process-new-user: las filas esperan una lista de acciones vacía. El modelo ofrece open-purchase-invoices y create-account, que son correctas. Las acciones existen desde el commit 5c1647fcf (2026-11-08), posterior a T-356.
- out-report-schedule: el modelo declara NOT_FOUND y ofrece open-reports. Ninguna spec dice si una respuesta NOT_FOUND puede llevar una acción.
- type-json: el modelo a veces ofrece create-key-value y a veces no (T-356 ya lo midió así).
- process-grant-access: el modelo cita 3 de las 4 secciones esperadas (falta iam.account.cambiar-los-roles-y-los-tenants-de-una-cuenta).
- process-new-user: la búsqueda no envía iam.account.dar-acceso-a-una-persona-a-la-aplicacion (señal débil del README).
- El README de la batería dice que solo existe create-key-value, y eso ya no es verdad.

Hecho cuando: una ejecución real de la batería no lista ninguno de los 5 ids en failedIds, sin bajar la precisión de validación de la línea base.

Test command: pnpm --filter aurora-back test test/assistant-contract/harness

Files to touch:
- backend/test/assistant-contract/questions.es.json
- backend/test/assistant-contract/README.md
- backend/src/@app/tools/anthropic/shared/functions/tools-anthropic-build-assistant-request.function.ts
- backend/src/@app/tools/assistant-usage/shared/functions/tools-assistant-build-model-messages.function.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 out-invoices, process-grant-access y process-new-user esperan las acciones que hoy declara actions.yaml para su pantalla (open-purchase-invoices, create-account)
- [x] #2 El propietario decide si una respuesta NOT_FOUND puede ofrecer una acción; la spec user-manual-assistant o tools-assistant-guided-actions lo dice, y out-report-schedule espera lo decidido
- [x] #3 type-json pasa en tres ejecuciones reales seguidas
- [x] #4 process-grant-access cita las 4 secciones esperadas en una ejecución real
- [x] #5 process-new-user recibe iam.account.dar-acceso-a-una-persona-a-la-aplicacion, o el README explica con medición por qué la expectativa cambia
- [x] #6 El README de la batería describe las acciones declaradas hoy, no solo create-key-value
- [x] #7 Una ejecución real de la batería no lista ninguno de los 5 ids en failedIds y la precisión de validación no baja de la línea base de T-356 (93 %)
- [x] #8 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #9 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Decisión del propietario (2026-11-24, criterio #2): una respuesta NOT_FOUND nunca ofrece una acción; su lista de acciones va siempre vacía. out-report-schedule sigue esperando []. Cambian el prompt y la spec.

Decisión del propietario (2026-11-24, criterio #4): process-grant-access espera 3 secciones. El proceso (blueprint/iam/manual/es/account.md:56) solo enlaza cambiar-los-roles-y-los-tenants-de-una-cuenta como paso posterior.

Decisión del propietario (2026-11-24, criterio #4, segunda ronda): process-grant-access espera solo la sección del proceso. En 6 ejecuciones reales, el modelo citó solo esa sección en 4; las secciones de rol y tenant solo las enlazan sus pasos. list-secret-search falla en 5 de 6, ya fallaba en T-438 y no está en el alcance.

Evidencia de los criterios (2026-11-24):
#1 questions.es.json: out-invoices espera open-purchase-invoices (blueprint/business-partner-portal/actions.yaml:19); process-grant-access y process-new-user esperan create-account (blueprint/iam/actions.yaml:1).
#2 Decisión: NOT_FOUND nunca ofrece acción. Prompt: tools-assistant-build-model-messages.function.ts:18; requisito en openspec/specs/tools-assistant-guided-actions/spec.md; out-report-schedule espera [].
#3 type-json pasa en 9 ejecuciones reales seguidas (expectativa [], la pregunta pide escribir un valor, no crear un registro).
#4 Decisión: process-grant-access espera solo la sección del proceso; pasa en las 3 últimas ejecuciones reales.
#5 README: process-new-user ya no espera dar-acceso; medición offline: puesto 10 con la ruta y fuera del top 12 sin ella.
#6 README describe las acciones de blueprint/<bc>/actions.yaml y qué filas las esperan.
#7 Ejecuciones reales 11:03, 11:04 y 11:06 UTC: ninguno de los 5 ids en failedIds; validación 100 %, 100 % y 93 %. list-secret-search y delete-undo fallan a veces, fuera de alcance (ya fallaban en T-438).
#8 Procesos de tools: sin cambios (processes:validate y manual:compile en verde). Reglas de negocio de tools: sin cambios (BR-TOOLS-ASSISTANT-USAGE-004 no cambia; la restricción NOT_FOUND es una instrucción del prompt y vive en la spec).
#9 Manual de tools: sin cambios (docs/manual/es/04-asistente.md:30 ya limita las acciones a preguntas que se resuelven yendo a una pantalla).
Revisión: judgment-day (un juez) y /code-review medium; 4 hallazgos de texto verificados y corregidos, 1 descartado por medición.
DoD: tests acotados 114/114; Prettier limpio; hr:lint-barrels sin hallazgos en ficheros del diff (39 previos en main).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #771
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-24T11:53:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
