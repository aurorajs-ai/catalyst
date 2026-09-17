---
id: T-78
title: >-
  El despachador commitea ficheros ajenos que encuentra en el directorio del
  tablero
status: Done
assignee: []
created_date: '2026-09-13 23:50'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
priority: medium
type: bug
ordinal: 19500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el despachador commitea el directorio del tablero entero, así que arrastra cualquier fichero sin versionar que encuentre bajo `.backlog`, lo haya producido el tablero o no. El commit resultante miente: su mensaje anuncia un cambio de estado y su contenido lleva ficheros que nadie relacionó con esa tarea.

Evidencia — incidente real del 2026-09-14. Durante una sesión interactiva se dejaron dos ficheros sin versionar en `.backlog/docs/biller-dataset/` mientras se preparaba su propia rama. La siguiente pasada del despachador los absorbió:

    4b836e4c5 chore(backlog): sync board state (T-74 -> Done)
     .backlog/docs/biller-dataset/Excel_datos_anonimizado_avvale.xlsx | Bin 0 -> 180389 bytes
     .backlog/docs/biller-dataset/README.md                           |  76 +++++++++
     ...-servicio-a-dialog-y-componer-su-maquetado.md                 |   9 ++-

Un binario de 180 KB entró en `main` dentro de un commit de sincronización del tablero. Quien audite el historial buscando cuándo se añadió ese fichero no lo encontrará jamás bajo ese mensaje. Esta vez el contenido era inocuo; el mecanismo no distingue.

Causa medida: `scripts/backlog/dispatch.ts:738` ejecuta `run('git', ['add', '.backlog'], mainCheckoutPath)`. `git add <directorio>` incorpora todo lo que cuelgue de él, incluido lo que ninguna operación del tablero escribió. `scripts/backlog/maintenance.ts:208` documenta el mismo patrón (`git add .backlog && git commit`), de modo que el arreglo debe cubrir los dos puntos o el siguiente barrido reproduce el fallo.

Restricción que el diseño debe respetar: NO basta con `git add -u`. El tablero crea ficheros legítimamente nuevos — una tarea nueva, un milestone nuevo — y dejar de commitearlos rompería el despachador de raíz. El criterio tiene que distinguir el fichero que el tablero produjo del que simplemente estaba ahí, no el fichero nuevo del ya rastreado.

Decisión de diseño que debes TOMAR y justificar en la PR: qué hace el despachador cuando encuentra un fichero ajeno. Ignorarlo y registrarlo en el log deja el tablero avanzando y al humano informado. Fallar la pasada protege más, pero un fichero suelto pararía el tablero entero. Lo que NO es aceptable es la tercera vía actual: tragárselo en silencio. Elige una de las dos primeras y di por qué.

Ojo con el alcance: `.backlog/` está en la lista DURA (`SLOT_EXECUTED_PATHS`), así que NO la declares en `Files to touch:` — guard 1c bloquearía la tarea en la cola. El trabajo vive en `scripts/backlog/`, que es lista blanda: la tarea se despacha con normalidad y su PR queda marcada `harness-review` para que una persona la lea antes de mergear. `lane:local` está descartado: el extra de `scripts/` lo rechaza en el cierre.

Hecho cuando: un fichero sin versionar ajeno al tablero ya no puede entrar en un commit de sincronización, y los ficheros legítimos del tablero siguen entrando como hasta ahora.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/dispatch.ts
- scripts/backlog/maintenance.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un fichero sin versionar bajo .backlog que ninguna operacion del tablero produjo no entra en el commit de sincronizacion
- [x] #2 No hay regresion: una tarea nueva, un milestone nuevo y un cambio de estado se siguen commiteando igual que hoy
- [x] #3 El comportamiento ante un fichero ajeno es explicito y queda registrado en el log; nunca se commitea en silencio, y la PR justifica si se ignora o se falla
- [x] #4 Existe un test que reproduce el incidente: con un fichero ajeno presente bajo .backlog, el commit generado no lo incluye
- [x] #5 maintenance.ts aplica el mismo criterio que dispatch.ts: no queda ningun 'git add .backlog' sin filtrar en scripts/backlog/
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Filtrar el commit de sincronizacion del tablero: capturar en dispatch.ts:runPass, ANTES de cualquier mutacion del pase, el listado de paths bajo .backlog ya sucios via 'git status --porcelain -- .backlog' (nueva funcion exportada parseBacklogStatusPorcelain + readBacklogStatusPorcelain, reutilizada tambien por hasPendingBacklogChanges). Ese listado se pasa como preExistingBacklogPaths a realGit(). commitBacklogChanges compara el estado ACTUAL (tras las mutaciones del pase) contra esa base: los paths nuevos se anaden con 'git add -- <paths>' y se commitean; los paths ya sucios antes del pase (ajenos) se EXCLUYEN, se loguean por consola (nunca en silencio) y si no queda ningun path propio no se ejecuta git add/commit. Decision de diseno: ignorar+loguear, no fallar el pase, porque un fichero suelto no debe parar el tablero completo. maintenance.ts no cambia codigo (su unico 'git add .backlog' es el mismo realGit compartido); solo se actualiza su JSDoc para reflejar el nuevo comportamiento filtrado. TDD: nuevo test en dispatch.test.ts que reproduce el incidente (fichero ajeno presente -> excluido del commit) y test de no-regresion (fichero nuevo del tablero -> se sigue commiteando). Gate: pnpm test:backlog + code-review con checklist de conformidad contra la peticion original.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reintento (intento 2), implementación heredada intacta del intento 1. pnpm test:backlog: 1390/1390 pass, 0 fail.

AC#1 (fichero ajeno excluido del commit): dispatch.ts commitBacklogChanges() (líneas 837-871) filtra current.filter(p => !isBoardManagedBacklogPath(p)) antes de construir addTargets; solo dirtyStructural + dirtyOwnDocs entran en git add/commit. Test: dispatch.test.ts:2138 'excludes a docs/ folder with no ID prefix, keeping only the board's own output' y :2197 (directorio no rastreado colapsado en una línea, D3) y :2222 'never calls run at all when every dirty path is foreign'.

AC#2 (sin regresión): dispatch.test.ts:2120 'still commits every structural entry that is dirty, with no foreign path involved' (tarea+milestone nuevos) y :2175 'adds ID-prefixed docs/ entries (doc-N and t-N) while excluding an unprefixed one'.

AC#3 (explícito, nunca silencioso): dispatch.ts:844-848 console.error con el conteo y la lista de paths excluidos, ANTES de decidir si hay algo propio que commitear. Test: dispatch.test.ts:2234 'logs the excluded foreign path(s) via console.error'. Decisión de diseño (ya en el plan y en el comentario del código): ignorar+loguear, nunca fallar el pase — un fichero suelto bajo .backlog no debe parar el tablero entero; fallar convertiría cualquier residuo ajeno en un incidente que bloquea todo despacho.

AC#4 (reproduce el incidente real): dispatch.test.ts:2138-2170 reconstruye el incidente del 2026-09-14 exacto — README.md + Excel_datos_anonimizado_avvale.xlsx bajo .backlog/docs/biller-dataset/ (sin prefijo de ID) junto a un M .backlog/tasks/t-74.md legítimo; el test comprueba que ningún argumento de ninguna llamada a git contiene los paths ajenos.

AC#5 (maintenance.ts sin duplicar el patrón): grep sobre scripts/backlog/ confirma que 'git add .backlog' sin filtrar solo aparece en un texto de error simulado (dispatch.test.ts:3027), nunca en código real. maintenance.ts no ejecuta git add propio: consume MaintenanceGit.commitBacklogChanges (interfaz en maintenance.ts:205-214, JSDoc actualizado con la referencia a T-78) implementada una sola vez en dispatch.ts:realGit(). El espejo del generador (packages/cli/src/templates/monorepo/scripts/backlog/{dispatch,maintenance}.ts) es idéntico byte a byte al original (diff vacío) — no requiere resync.

Decisión de diseño global: el filtro es ESTRUCTURAL (isBoardManagedBacklogPath juzga qué ES un path por su forma: tasks/milestones/archive/completed/config.yml o docs/ con prefijo doc-N|t-N|m-N), no TEMPORAL (nunca compara contra el estado sucio antes del pase). Un primer diseño temporal se descartó porque .backlog/config.yml tiene auto_commit:false, así que una escritura legítima interactiva/MCP queda sucia hasta un pase POSTERIOR del despachador, y un filtro temporal la habría excluido para siempre en silencio (ver comentario en dispatch.test.ts:2087-2092).

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** reintento
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** PR #187
- **Intervenciones humanas:** 2 — tipo: respuesta a Blocked
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-78/intento-3
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 00:32
---
ac-check-failed
Quedan criterios sin marcar con evidencia:
- AC #1: Un fichero sin versionar bajo .backlog que ninguna operacion del tablero produjo no entra en el commit de sincronizacion
- AC #2: No hay regresion: una tarea nueva, un milestone nuevo y un cambio de estado se siguen commiteando igual que hoy
- AC #3: El comportamiento ante un fichero ajeno es explicito y queda registrado en el log; nunca se commitea en silencio, y la PR justifica si se ignora o se falla
- AC #4: Existe un test que reproduce el incidente: con un fichero ajeno presente bajo .backlog, el commit generado no lo incluye
- AC #5: maintenance.ts aplica el mismo criterio que dispatch.ts: no queda ningun 'git add .backlog' sin filtrar en scripts/backlog/
Rama: task/T-78
Log: .backlog/.dispatch/T-78/intento-1/run.log
Rutas de la lista blanda tocadas por el intento (requieren lectura humana): scripts/backlog/dispatch.test.ts, scripts/backlog/dispatch.ts, scripts/backlog/maintenance.ts, scripts/backlog/tmp-café-scratch.md
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-14 07:12
---
Desbloqueada para reintento en la misma rama.

Causa del bloqueo: fallo de entorno, no defecto de diseño. El intento 1 agotó el límite de sesión en mitad de la re-verificación del revisor, así que no llegó a marcar ningún criterio de aceptación y `evaluateAcceptanceGate` rechazó abrir la PR.

Residuos eliminados de `task/T-78` (commit 5426008a8): el intento creó cuatro ficheros de prueba para verificar el formato `git status --porcelain -z` y no pudo borrarlos — el sandbox le denegó el `rm` justo antes de quedarse sin sesión. La rama los arrastraba y el reintento los habría restaurado en el slot:

- scripts/backlog/tmp-café-scratch.md
- packages/cli/src/templates/monorepo/scripts/backlog/tmp-café-scratch.md
- tmp-t78-porcelain-test/café.md
- tmp-t78-porcelain-test/newdir/inner.md

Verificado antes de borrar: ningún código los referencia (solo un comentario en dispatch.test.ts cita un nombre parecido). El espejo del packager queda consistente con `scripts/backlog/` en los tres ficheros reales.

Base del reintento: `task/T-78` a 5426008a8, con la implementación del intento 1 intacta (dispatch.ts, maintenance.ts, dispatch.test.ts; 848 líneas). El propio intento midió `pnpm test:backlog` en 1390/1390 tras el rediseño; no se ha vuelto a ejecutar la suite en esta limpieza, y el cierre la ejecuta de todos modos.

Pendiente para el reintento: marcar los 5 criterios de aceptación con evidencia y justificar en la PR la decisión de diseño (ignorar+loguear frente a fallar el pase).
---

created: 2026-09-14 07:21
---
scope-check-failed
Ficheros fuera del alcance declarado: packages/cli/src/templates/monorepo/scripts/backlog/dispatch.test.ts, packages/cli/src/templates/monorepo/scripts/backlog/dispatch.ts, packages/cli/src/templates/monorepo/scripts/backlog/maintenance.ts
Rama: task/T-78
Log: .backlog/.dispatch/T-78/intento-2/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-14 07:41
---
Desbloqueada para el intento 3. La causa NO fue del intento 2.

El intento 2 verificó la implementación, ejecutó la suite y marcó los 5 criterios de aceptación con evidencia en 109 segundos, sin escribir código: la implementación ya estaba completa desde el intento 1. Su cierre lo bloqueó en el primer paso, `scope-check`, por tres ficheros que nunca tocó, bajo `packages/cli/src/templates/monorepo/scripts/backlog/`.

Esos ficheros los commiteó el cierre del INTENTO 1, en su paso `mirror-regen` (commit 2b3cecddf). El paso `scope-check` lee la rama entera (`git diff --name-only <base>...HEAD`, close.ts:338) y rechaza el prefijo del espejo en cualquier carril (close.ts:118), así que el cierre de un intento bloquea al siguiente con su propia salida. Defecto del harness registrado como T-79.

Arreglo aplicado en la rama (commit 65d0381c1): el espejo vuelve al estado de `main`, con lo que desaparece del diff. NO se borraron los ficheros: una supresión también aparece en `git diff --name-only`, así que borrarlos no habría evitado el rechazo y además habría dejado el espejo desincronizado respecto a `main`. El paso `mirror-regen` los regenera solo, después de `scope-check`, y `scripts/backlog/**` está en el filtro de la comprobación de deriva, así que el paso dispara seguro.

Estado de la rama `task/T-78` a 65d0381c1: el diff contra `main` es exactamente `scripts/backlog/dispatch.ts`, `maintenance.ts` y `dispatch.test.ts`. Los dos primeros están declarados en `Files to touch:`; el tercero entra por la regla del test hermano.

Estado del trabajo: los 5 criterios de aceptación ya están marcados con evidencia. Solo faltan los dos ítems de la Definition of Done que marca el propio cierre.

Aviso para el intento 3: si el cierre vuelve a fallar en cualquier paso posterior a `mirror-regen`, su auto-save volverá a commitear el espejo y el intento 4 se bloqueará igual. Este arreglo es un escape de un solo uso mientras T-79 no se mergee.
---

created: 2026-09-14 08:12
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
