---
id: T-83
title: El clasificador del stream nombra «success» como causa de un intento fallido
status: Done
assignee: []
created_date: '2026-09-14 11:16'
updated_date: '2026-09-14 11:45'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-7
dependencies: []
references:
  - T-69
priority: medium
type: bug
ordinal: 17500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cuando el evento `result` terminal de un intento trae `is_error: true` con `subtype: 'success'`, `classifyStreamOutcome` (`scripts/backlog/render.ts`) lo trata como fallo —correcto— pero devuelve el propio subtype como causa. El cierre y el reconciliador escriben entonces «Blocked (success)»: una causa que dice lo contrario de lo que pasó. Eso contamina el campo «Resultado del intento 1» del «Registro de ejecución», que la fase 0 del supervisor agrega por causa.

Evidencia (medido el 2026-09-14, durante T-69): el intento 1 de T-13 terminó por autocompact thrashing (`.backlog/.dispatch/T-13/intento-1/run.log`: «Autocompact is thrashing…»). Su `stream.jsonl` cierra con `is_error: true` y `subtype: 'success'`, y su registro retroactivo lee `Blocked (success)`. El comportamiento no es accidental: `scripts/backlog/render.test.ts` («treats is_error:true as a failure even when the subtype says success») fija hoy el valor `'success'` como resultado esperado.

Qué cambia: un fallo que el CLI no nombra con un subtype de error sale con un nombre de fallo, nunca con `success`. El test existente se reescribe para exigir eso; la clasificación como fallo se mantiene. La elección del nombre (una constante existente de `STREAM_OUTCOME` o una nueva) se decide al implementar y se justifica en la PR.

Fuera de alcance: corregir el bloque ya escrito en T-13 (el tablero no se edita desde un slot) y distinguir el autocompact thrashing como fallo de entorno.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/render.ts
- scripts/backlog/close.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un result terminal con is_error: true y subtype 'success' se clasifica como fallo con un nombre que no es 'success'
- [x] #2 El test de render.test.ts que hoy fija 'success' exige el nuevo nombre y falla contra el código actual
- [x] #3 Los subtypes de error con nombre propio (error_max_turns, error_max_budget_usd) conservan su clasificación actual
- [x] #4 El bloque «Registro de ejecución» y el comentario de Blocked muestran el nuevo nombre como causa, cubierto por un test del cierre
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
Evidencia AC #1-#3: render.ts define STREAM_OUTCOME.UNNAMED_FAILURE ('unnamed-failure'); classifyStreamOutcome devuelve ese nombre cuando is_error:true y subtype:'success', y conserva error_max_turns/error_max_budget_usd sin cambios. render.test.ts ('unnamed-failure...') reescrito y en verde contra el código actual.
Evidencia AC #4: close.ts:2017 (firstAttemptResult) usa el outcome crudo -> «Blocked (unnamed-failure)», cubierto por close.test.ts:3714-3718 (Registro de ejecución). formatBlockComment (close.ts:1872) refleja el mismo details.reason en el comentario de Blocked; nuevo test close.test.ts 'shows the unnamed-failure name as the reason, never the success subtype it replaces' prueba que el comentario contiene 'unnamed-failure' y nunca la palabra 'success'.
pnpm test:backlog: 1430 tests, 0 fail.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (crash)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: respuesta a Blocked
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-83/intento-2
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 11:23
---
crash
Rama: task/T-83
Log: .backlog/.dispatch/T-83/intento-1/run.log
Rutas de la lista blanda tocadas por el intento (requieren lectura humana): scripts/backlog/close.test.ts, scripts/backlog/render.test.ts, scripts/backlog/render.ts
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-14 11:29
---
Crash sin causa identificable: el stream termina sin evento result a los 3 minutos; cuota al 88 % en estado allowed, sin timeout (90 min), sin cancelación manual ni evento del sistema. Diff de la lista blanda en task/T-83 leído y correcto (UNNAMED_FAILURE en render.ts, test de render.test.ts reescrito, test del Registro de ejecución en close.test.ts). Falta cubrir el comentario de Blocked (formatBlockComment) para completar el AC #4. Reintento en la misma rama.
---

created: 2026-09-14 11:36
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/193
---

created: 2026-09-14 11:45
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
