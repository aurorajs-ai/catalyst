---
id: T-445
title: >-
  La batería de contrato del asistente pasa sin los 5 fallos de acciones, citas
  y búsqueda
status: To Do
assignee: []
created_date: '2026-11-24T08:19:00Z'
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
- [ ] #1 out-invoices, process-grant-access y process-new-user esperan las acciones que hoy declara actions.yaml para su pantalla (open-purchase-invoices, create-account)
- [ ] #2 El propietario decide si una respuesta NOT_FOUND puede ofrecer una acción; la spec user-manual-assistant o tools-assistant-guided-actions lo dice, y out-report-schedule espera lo decidido
- [ ] #3 type-json pasa en tres ejecuciones reales seguidas
- [ ] #4 process-grant-access cita las 4 secciones esperadas en una ejecución real
- [ ] #5 process-new-user recibe iam.account.dar-acceso-a-una-persona-a-la-aplicacion, o el README explica con medición por qué la expectativa cambia
- [ ] #6 El README de la batería describe las acciones declaradas hoy, no solo create-key-value
- [ ] #7 Una ejecución real de la batería no lista ninguno de los 5 ids en failedIds y la precisión de validación no baja de la línea base de T-356 (93 %)
- [ ] #8 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #9 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
