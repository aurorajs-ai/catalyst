---
id: T-97
title: >-
  Acotar en el tiempo las llamadas externas del despachador para que un cuelgue
  de red no retenga el candado
status: Done
assignee: []
created_date: '2026-09-15 20:15'
updated_date: '2026-09-15 21:44'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies: []
priority: high
type: bug
ordinal: 97500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: dispatch.ts ejecuta git, gh y backlog con execFileSync sin timeout. Si una conexión de red no responde, la pasada espera para siempre, retiene dispatch.lock y todas las pasadas siguientes salen sin hacer nada. Ninguna tarea Queued se despacha y no hay ninguna señal visible.

Evidencia: el 2026-09-15 la pasada con pid 34171 quedó colgada 2 h 23 min en git ls-remote --exit-code --heads origin task/T-84, cuyo hijo ssh a github.com no respondía. En .backlog/.dispatch/reconciler.log hay decenas de líneas seguidas con el texto another reconciler pass is already running (pid 34171). T-92 pasó a Queued y no se movió. La pasada solo terminó al matar el ssh a mano. Hay 18 llamadas a execFileSync en scripts/backlog/dispatch.ts y 1 en worker-edit.ts, ninguna con timeout.

Hecho cuando: una llamada externa que no responde falla dentro de un límite de tiempo, la pasada sigue con el mismo tratamiento que ya da a ese fallo y el candado se libera.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/dispatch.ts
- scripts/backlog/dispatch.test.ts
- scripts/backlog/README.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una llamada git o gh que no responde falla al superar un límite de tiempo, en lugar de bloquear la pasada indefinidamente
- [x] #2 El fallo por límite de tiempo recibe el mismo tratamiento que ya tiene ese fallo en su punto de llamada, sin decisiones destructivas nuevas
- [x] #3 Un test demuestra que un comando que no termina deja de bloquear y libera el candado de la pasada
- [x] #4 El README del despachador documenta el límite de tiempo y dónde se configura
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Anadir un limite de tiempo a toda llamada externa sincrona de dispatch.ts (git, gh, backlog, node, osascript, npx tsx), reutilizando el campo timeout ya tipado en RunInSlot. EXTERNAL_CALL_TIMEOUT_MS (60s) para llamadas de metadatos; MECHANICAL_CHECK_TIMEOUT_MS (8 min, menor que el TTL de 10 min del candado) solo para el Test command del cierre. RealGitDeps.timeoutMs y makeGhRunner(timeoutMs) son los puntos de inyeccion para los tests. El test en rojo ya presente en la rama se corrige: el binario git falso pasa de sleep 999999 a sleep 8 para que el rojo falle en segundos, no cuelgue.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implementacion: EXTERNAL_CALL_TIMEOUT_MS (60s, exportado) bounda cada execFileSync de git/gh/backlog/osascript/npx tsx en dispatch.ts; el runIn por defecto de buildCloseRunners cae a ese mismo bound cuando el call site no pasa timeout propio (el reviewer sigue con su reviewerTimeoutMs explicito). MECHANICAL_CHECK_TIMEOUT_MS (8 min, privado) bounda solo spawnCapture, que ejecuta prettier, el lint de barrels y el Test command declarado del cierre, quedando por debajo del LOCK_TTL_MS de 10 min. RealGitDeps.timeoutMs y el nuevo makeGhRunner(timeoutMs) son los puntos de inyeccion que los tests usan para un bound corto. AC2: branchExists e isPrMerged ya devolvian false ante cualquier fallo; un timeout ahora entra por esa misma rama, sin decision destructiva nueva. Deliberadamente sin bound: provisionSlot/provisionCliDependencies (pnpm install), que corren antes de que exista el candado por tarea, bajo el candado single-flight (basado en PID vivo, no en TTL) — motivo documentado en el README.

Evidencia de test: pnpm test:backlog (comando declarado) en verde dos veces seguidas, 1441/1441, 0 fallos. Las dos suites nuevas 'realGit - a hanging git call is bounded, not blocked forever (T-97)' y 'realGh - a hanging gh call is bounded, not blocked forever (T-97)' pasan en ~400ms y ~200ms respectivamente contra un binario falso que hace sleep 8 en PATH, con timeoutMs=200 inyectado; y 'EXTERNAL_CALL_TIMEOUT_MS is a real, positive, well-under-the-lock-TTL bound' pasa. El binario falso del test se corrigio de 'sleep 999999' a 'sleep 8' (guia del bloqueo previo), para que el rojo (sin el fix) falle en segundos por el assert de elapsed<5000ms en vez de colgarse para siempre. AC4: seccion 'External call timeout (T-97)' anadida a scripts/backlog/README.md, junto al parrafo del TTL del candado, mas una nota en 'Process model' paso 4 explicando por que el heartbeat solo sigue latiendo durante el cierre si cada llamada esta acotada.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** reintento
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: respuesta a Blocked
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-97/intento-2
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 20:44
---
el worker murió sin cerrar (pid 34163); rama task/T-97; trabajo guardado: sí
---

created: 2026-09-15 20:59
---
format-lint-test-failed
Falló "test"; mira test.log.
Rama: task/T-97
Log: .backlog/.dispatch/T-97/intento-1/run.log
Rutas de la lista blanda tocadas por el intento (requieren lectura humana): scripts/backlog/dispatch.test.ts
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-15 20:59
---
Respuesta al bloqueo: el worker no murió. Su test en rojo pone en el PATH un git falso que ejecuta sleep 999999 y no termina nunca; el cierre volvió a ejecutar pnpm test:backlog con execFileSync, y durante una llamada síncrona el heartbeat del candado no late, así que a los 10 min el barrido dio el intento por muerto. Para el reintento, en la rama task/T-97 ya están los dos tests: (1) el binario falso debe terminar solo en pocos segundos (por ejemplo sleep 8) y la ventana del assert debe ser más corta que ese tiempo, de modo que en rojo el test falle en segundos y en verde pase en milisegundos; (2) regla de diseño para la implementación: todo subproceso síncrono del despachador debe fallar antes del TTL de 10 min del candado, el Test command del cierre incluido, porque el heartbeat no puede latir mientras dura una llamada síncrona.
---

created: 2026-09-15 21:17
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/219
---

created: 2026-09-15 21:44
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
