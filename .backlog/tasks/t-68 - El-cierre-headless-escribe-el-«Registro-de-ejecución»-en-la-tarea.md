---
id: T-68
title: El cierre headless escribe el «Registro de ejecución» en la tarea
status: Done
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-14 10:23'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-7
dependencies:
  - T-67
documentation:
  - .backlog/docs/doc-6 - PRD-—-Agente-supervisor-aurora-supervisor.md
priority: high
type: feature
ordinal: 90500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en el cierre headless toda la información del registro ya existe (intentos, hallazgos del revisor, causa de Blocked, fallos de salud de LM Studio o cuota), pero nadie la escribe en la tarea; se pierde en los logs.

Evidencia: PRD doc-6 §6; `.backlog/.dispatch/T-10/intento-1..2` y `T-11/intento-1` contienen `run.log` y `stream.jsonl` sin resumen en la tarea.

Hecho cuando: el cierre del despachador añade el bloque «Registro de ejecución» a las notas de la tarea al pasarla a Done, con los campos rellenos desde los datos del intento.

Modo: headless. Fichero del despachador con tests propios y contrato ya definido por la pieza anterior.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/close.ts
- scripts/backlog/close.test.ts
- scripts/backlog/README.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Al pasar a Done, el cierre añade el bloque con los campos de la skill, rellenos desde los intentos (número de intentos, causa de Blocked si la hubo, hallazgos del revisor, fallos de entorno detectados por el health check o la cuota)
- [x] #2 El bloque se escribe una sola vez por cierre; un segundo pase de mantenimiento no lo duplica
- [x] #3 Un campo sin dato en los intentos se escribe como desconocido
- [x] #4 close.test.ts cubre el bloque completo, la idempotencia y el campo desconocido; cada test falla si se rompe la lógica que cubre
- [x] #5 README.md del despachador documenta el bloque en la sección del cierre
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
Evidencia de los criterios (commit bdfb0ab0f, rama task/T-68):

- AC1: `close.ts:2004` `buildExecutionRecordBlock` compone los ocho campos; `maintenance.ts:1122` lo escribe en el paso 3 (hoja) y `maintenance.ts:601` en `recomputeParent` (padre), siempre antes de `setStatus(Done)`. Intentos: `task.attempts`; causa de Blocked: `stream.jsonl` vía `classifyStreamOutcome`; hallazgos del revisor: veredictos de `review.md` vía `parseReviewerVerdict` (`close.ts:1974`); cuota: `STREAM_OUTCOME.BUDGET`. El health check de LM Studio no deja rastro en `.backlog/.dispatch/` (solo un comentario de Blocked), así que ese fallo se escribe como `desconocido`, según la regla 3 de §12.2.
- AC2: centinela `hasExecutionRecordBlock` (`close.ts:1930`), el encabezado como línea completa y solo dentro de la sección de notas (`task-view.ts:92` `notesRegion`). Test: `maintenance.test.ts:457`.
- AC3: `close.test.ts:3721`, `:3731`, `:3782`; `maintenance.test.ts:550`.
- AC4: `close.test.ts:3656` (bloque completo en orden), `:3628`–`:3641` (centinela de idempotencia), `:3721` (campo desconocido). Dos revisores rompieron la lógica y cada test falló.
- AC5: `scripts/backlog/README.md`, sección «The «Registro de ejecución» block (T-68)».

DoD:
- Tests: `pnpm test:backlog` → 1424 pasan, 0 fallan (baseline 1393).
- Formato y lint: `pnpm hr:lint-barrels` → 0 hallazgos en ficheros del diff (los 46 existentes están en backend/frontend). Prettier no aplica: `scripts/` no pertenece a `PRETTIER_WORKSPACES` (`close.ts:1357`).

Desviación sobre «Files to touch»: el paso a Done no ocurre en `close.ts` sino en `maintenance.ts`; la lógica pura queda en `close.ts` y la llamada en `maintenance.ts`. También se tocaron `dispatch.ts` (cableado real de los puertos) y `task-view.ts` (`notesRegion`).

Decisión de diseño: un fallo al escribir el bloque nunca bloquea el paso a Done. Deja un único comentario en la tarea. Bloquear la transición dejaba la tarea `In Progress` para siempre y sin señal en el tablero.

PR: https://github.com/avvale/aurora-catalyst/pull/188 (commits bdfb0ab0f y 0d1600ca3, este último con el espejo del packager).

Incidente tras el merge: el mantenimiento de las 10:20 escribió en esta tarea un bloque falso (`Modo: headless`, `Intervenciones humanas: 0 — tipo: ninguna`, `Fuente: sin evidencia`), porque trata como headless toda tarea sin intentos. Se sustituyó a mano por el bloque de abajo. El arreglo está en la PR #189.

## Registro de ejecución

- **Modo:** supervisada — el usuario la trabajó en sesión interactiva («trabajamos la task 68»)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: code-review
- **Arreglos posteriores al merge:** PR #189
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** cuota
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #188
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 10:20
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
