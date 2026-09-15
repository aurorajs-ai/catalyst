---
id: T-97
title: >-
  Acotar en el tiempo las llamadas externas del despachador para que un cuelgue
  de red no retenga el candado
status: In Progress
assignee: []
created_date: '2026-09-15 20:15'
updated_date: '2026-09-15 21:02'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies: []
priority: high
type: bug
ordinal: 87000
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
- [ ] #1 Una llamada git o gh que no responde falla al superar un límite de tiempo, en lugar de bloquear la pasada indefinidamente
- [ ] #2 El fallo por límite de tiempo recibe el mismo tratamiento que ya tiene ese fallo en su punto de llamada, sin decisiones destructivas nuevas
- [ ] #3 Un test demuestra que un comando que no termina deja de bloquear y libera el candado de la pasada
- [ ] #4 El README del despachador documenta el límite de tiempo y dónde se configura
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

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
<!-- COMMENTS:END -->
