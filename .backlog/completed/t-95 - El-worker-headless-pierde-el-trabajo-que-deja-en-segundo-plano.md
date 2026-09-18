---
id: T-95
title: El worker headless pierde el trabajo que deja en segundo plano
status: Done
assignee: []
created_date: '2026-09-15 20:05'
updated_date: '2026-09-15 20:44'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies: []
references:
  - T-86
priority: high
type: bug
ordinal: 96500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un worker headless lanza un agente o un comando en segundo plano y termina su turno para esperar el aviso. En modo headless el fin del turno cierra la sesión y mata ese trabajo, así que el intento se pierde entero.

Evidencia: cuatro intentos con `"status":"killed"` en `stream.jsonl` justo después de un turno que dice que espera: `.backlog/.dispatch/T-86/intento-1` (bloqueo ac-check-failed con la rama vacía), `T-88/intento-2`, `T-54/intento-3` y `T-6.1/intento-1`. Ni `launch.ts` ni `frontier-worker-addendum.md` lo impiden. Candidato sin medir: `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS` en el `env` del carril.

Hecho cuando: el trabajo que un worker delega en segundo plano llega a su fin antes de que la sesión headless termine, o el worker no puede delegarlo así.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/lanes/frontier.settings.json
- scripts/backlog/lanes/local.settings.json
- scripts/backlog/launch.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Queda escrita la medición de qué mecanismo mantiene vivo o impide el trabajo en segundo plano en una sesión headless
- [x] #2 Un worker que lanza un agente en segundo plano no pierde su resultado cuando termina el turno
- [x] #3 Un worker que lanza un comando Bash en segundo plano no pierde su resultado cuando termina el turno
- [x] #4 Un test de launch fija el mecanismo elegido en los dos carriles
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
Medición del segundo plano en una sesión headless (2026-09-15, Claude Code 2.1.272, modelo haiku, variable puesta en el env del proceso claude, el mismo camino que usa launch.ts).

Intentos reales: T-86/intento-1, T-88/intento-2, T-54/intento-3 y T-6.1/intento-1 terminan igual: background_tasks_changed con la lista vacía, luego task_updated con status killed y task_notification con status stopped. subagent_stats atribuye el kill a system. T-88 y T-54 tenían un Bash en segundo plano; T-86 y T-6.1 tenían un Agent. En todos, el último turno decía que esperaba el aviso.

Pruebas controladas sin la variable: un Bash con run_in_background muere al terminar el turno y no escribe su marcador; el proceso sale en 8 s, antes del sleep de 15 s. Un Agent en segundo plano recibe como mucho un turno extra de aviso y luego claude -p sale; el trabajo corto sobrevive, el largo muere, que es lo que pasó en los intentos reales.

Pruebas con CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1: la herramienta Bash deja de ofrecer run_in_background y el comando termina dentro del turno; el Agent corre síncrono, el evento task_started trae is_backgrounded false y el resultado vuelve en el mismo tool_result. Los dos marcadores se escriben.

Otros mecanismos: la variable no aparece en la referencia pública de variables de entorno; sí aparece la contraria, CLAUDE_AUTO_BACKGROUND_TASKS. No se encontró bandera de -p que espere a las tareas en segundo plano. launch.ts no pasa --settings a los workers, así que el env del spawn es el camino real.

Límite que queda: cada Bash corre síncrono, acotado por BASH_DEFAULT_TIMEOUT_MS (2 min sin timeout explícito) y BASH_MAX_TIMEOUT_MS (10 min). No se midió si dos Agent lanzados en el mismo mensaje corren en paralelo con la variable puesta.

Decisión: la variable vive en launch.ts (HEADLESS_FORCED_ENV), aplicada después del env del carril, porque es una propiedad del modo -p y no del carril; un fichero de carril podría olvidarla o anularla.

Evidencia de los criterios (commit 551318adf en task/T-95).
AC1: la medición completa está en la nota anterior; el resumen y la señal para volver a medir están en scripts/backlog/README.md (Load-bearing invariants y Known gotchas) y en el JSDoc de HEADLESS_FORCED_ENV en scripts/backlog/launch.ts.
AC2 y AC3: launch.ts aplica CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1 en los dos carriles, después del env del carril. Con la variable, la medición muestra un Agent síncrono (is_backgrounded false) y un Bash sin run_in_background; los dos escriben su marcador.
AC4: launch.test.ts compara el env exacto de los dos carriles y tiene un test por carril donde el env del carril pone la variable a 0 y el resultado sigue en 1. Mutaciones comprobadas: quitar la constante hace fallar 4 tests; aplicarla antes del env del carril hace fallar los 2 de precedencia.
Tests: pnpm test:backlog, 1440 pass, 0 fail. Revisión en contexto limpio: 4 hallazgos corregidos (afirmación no medida sobre agentes en paralelo, redacción del caso Agent, nombre del evento en el README, líneas de más de 100 caracteres).

## Registro de ejecución

- **Modo:** supervisada — el usuario la trabajó en sesión interactiva; nunca pasó por el despachador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #217
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 20:44
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
