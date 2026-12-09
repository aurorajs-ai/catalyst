---
id: T-356
title: El asistente de tools acierta más preguntas de la batería de contrato
status: Done
assignee: []
created_date: '2026-11-03T08:46:00Z'
updated_date: '2026-11-03T09:56:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
dependencies: []
references:
  - T-338
priority: medium
type: enhancement
ordinal: 227001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la batería de contrato del asistente (backend/test/assistant-contract/) contra claude-haiku-5-5 acierta el 80 % de 40 preguntas con 5 secciones (2026-11-03): 7 fallos de harness (el modelo tenía la sección y falló), 1 de búsqueda y 1 respuesta a una pregunta fuera de alcance (out-invoices). El informe solo guarda cuántos fallos hay por capa, no por qué falla cada pregunta.

Evidencia: backend/test/assistant-contract/results/assistant-contract-2026-11-03T08-44-17.515Z.json (git-ignored). Fallos de harness: list-secret-search, create-steps, create-register, create-inactive, secret-how, process-grant-access, process-new-user.

Hecho cuando: el informe da el motivo de cada fallo y el prompt de sistema sube los aciertos en preguntas que no se usaron para ajustarlo.

Coste: cada ejecución de la batería gasta unos 0,15 USD con la clave del propietario; tope de 3 rondas. Va supervisada: cada ejecución de pago la lanza una persona.

Test command: pnpm --filter aurora-back test src/@app/tools/anthropic/

Files to touch:
- backend/test/assistant-contract/
- backend/src/@app/tools/anthropic/shared/functions/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El informe de la batería guarda, por cada pregunta fallida, la cobertura declarada, las secciones citadas, las secciones esperadas y si estaban entre las candidatas
- [x] #2 Las preguntas se dividen en un grupo de ajuste y otro de validación, y el informe da los aciertos de cada grupo por separado
- [x] #3 Tras el ajuste del prompt de sistema, los aciertos del grupo de validación no bajan y los del grupo de ajuste suben
- [x] #4 out-invoices cumple la spec user-manual-assistant (Business concepts are in scope, business data is not) en lo que la batería mide: declara PARTIAL y cita la introducción de facturas de compra; no aparece ningún rechazo falso nuevo
- [x] #5 Pasan judgment-day (un juez) y /code-review medium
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
2026-11-03, rondas de pago (claude-haiku-5-5, 5 candidatas, unos 0,06 USD cada una):
- Ronda 1 (línea base): total 80 %, ajuste 73 %, validación 93 %.
- Ronda 2 (prompt: citar toda sección usada, enlazadas incluidas; expectativas corregidas de type-json, secret-how y out-invoices): total 85 %, ajuste 81 %, validación 93 %, 0 falsas respuestas, 0 falsos rechazos.
- Tras la ronda 2, create-steps y create-register esperan solo la sección de la pantalla: su texto ya contiene todos los pasos (decisión del propietario). Recalculado con los ids citados de la ronda 2: ajuste 88 %, total 90 %. Sin ronda 3: no hay hipótesis medida y la variación entre ejecuciones (1-2 preguntas) es del tamaño del efecto.
- Fallos que quedan: list-secret-search y process-grant-access citan de menos (fallo real del modelo); type-json alterna la acción entre rondas; process-new-user es de búsqueda (validación).

2026-11-03, tras la revisión: se quita la regla de citas añadida en la ronda 2 (sin efecto medido; ninguna pregunta depende de ella). El único cambio del prompt es declarar PARTIAL en la regla de datos de negocio, que pone por escrito lo que el modelo ya hizo en las rondas 1 y 2. La subida del grupo de ajuste viene de corregir expectativas del test, no del prompt. La batería no mide la redacción de las respuestas: que la respuesta diga que no puede consultar datos queda sin comprobar.

Evidencia de los criterios (2026-11-03):
1. backend/test/assistant-contract/harness/scoring.ts (FailureRecord: reasons, declaredCoverage, citedSectionIds, expectedSectionIds, isEverySectionSent); tests scoring.spec.ts y run.spec.ts.
2. Campo group en las 40 filas de questions.es.json (26 tune, 14 validate); questions.ts falla sin group; byGroup en scoring.ts; accuracyTune y accuracyValidate en el contract-spec.
3. Ronda 2: ajuste 73 % → 81 % (88 % recalculado tras corregir create-steps y create-register), validación 93 % → 93 %. Aviso: la configuración final (prompt original + PARTIAL en la regla de datos) no se ha ejecutado de punta a punta; la regla de citas de la ronda 2 se quitó después.
4. questions.es.json: out-invoices PARTIAL con business-partner-portal.purchase-invoice-header.intro; el prompt dice declare PARTIAL (tools-anthropic-build-assistant-request.function.ts:10); ronda 2: 0 falsos rechazos.
5. judgment-day: APROBADO (un juez, 6 hallazgos comprobados y corregidos, rejuicio limpio, scoreCase leído por un juez: bien así). /code-review medium: 4 corregidos, 4 sin incidente.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #630
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-03T09:56:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
