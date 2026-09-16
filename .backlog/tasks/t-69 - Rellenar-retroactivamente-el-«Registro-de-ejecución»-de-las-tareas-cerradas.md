---
id: T-69
title: Rellenar retroactivamente el «Registro de ejecución» de las tareas cerradas
status: Done
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-14 11:14'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-7
dependencies:
  - T-67
  - T-68
documentation:
  - .backlog/docs/doc-6 - PRD-—-Agente-supervisor-aurora-supervisor.md
priority: medium
type: chore
ordinal: 24500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la fase 0 necesita registros reales, pero reconstruir los ocho campos de todas las tareas cerradas es caro y en su mayoría redundante. Cinco de los ocho campos ya son computables desde el disco; solo tres exigen leer el historial.

Evidencia (medido el 2026-09-14): 67 tareas en Done; 27 tienen `.backlog/.dispatch/<id>/intento-N`. De esas 27, 20 cerraron con un intento, 5 con dos y 2 con tres. Lo que NO está en ningún log es el coste humano: rondas de corrección, intervenciones y arreglos posteriores al merge. Las cifras son una foto: el tablero lo operan varios agentes a la vez, así que el alcance se define por regla, no por número.

Alcance: toda tarea en Done que tenga carpeta `.backlog/.dispatch/<id>/intento-N` y cuyas notas aún no lleven el bloque. Las supervisadas quedan fuera a propósito — no dejaron evidencia estructurada, así que reconstruir sus campos sería recordar, y la sección 12 de `catalyst-backlog` prohíbe estimar. La comparación headless/supervisada se apoya en las supervisadas NUEVAS, que ya escriben su registro al cerrar (T-67 es la primera).

Los ocho campos se escriben con dos orígenes distintos:

- Derivados del disco, sin juicio: resultado del intento 1, fallos de entorno, tiempo de ciclo, fuente y modo. Se obtienen con `buildExecutionRecordBlock` (`scripts/backlog/close.ts`, T-68), la misma función que usa el reconciliador al pasar a Done — alimentada desde la carpeta de intento, nunca reimplementada.
- Leídos del historial, con juicio: rondas de corrección y revisor, intervenciones humanas y tipo, arreglos posteriores al merge. Salen de los comentarios de la tarea, de la conversación de la PR y de las PRs posteriores que la referencian.

La detección de «ya tiene bloque» usa `hasExecutionRecordBlock` sobre la sección de notas, no un grep del fichero entero: el título o la descripción pueden mencionar el encabezado.

Hecho cuando: cada tarea del alcance lleva el bloque completo, con los cinco campos mecánicos derivados y los tres de juicio leídos o marcados como desconocido.

Modo: supervisada. Edita muchas tareas del tablero con backlog task edit, y el tablero vive solo en el checkout principal (`scripts/backlog/README.md`, «On-disk data layout»): ningún slot del despachador puede escribirlo. No se encola.

Test command: pnpm test:backlog
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Toda tarea en Done con carpeta de intento y sin bloque previo lleva el bloque de ocho campos; ninguna otra tarea se toca
- [x] #2 Los cinco campos mecánicos (resultado del intento 1, fallos de entorno, tiempo de ciclo, fuente, modo) salen de buildExecutionRecordBlock alimentada desde la carpeta de intento, no se escriben a mano tarea por tarea
- [x] #3 Los tres campos de juicio (rondas de corrección y revisor, intervenciones humanas y tipo, arreglos posteriores al merge) citan su fuente: comentario, conversación de la PR o PR posterior
- [x] #4 Ningún campo se estima: sin rastro se escribe desconocido, y sin carpeta ni PR la Fuente es sin evidencia
- [x] #5 El bloque no se duplica: una tarea cuyas notas ya lo lleven (hasExecutionRecordBlock) se deja intacta
- [x] #6 Los casos cuyo valor no encaje en la enumeración de un campo se listan aparte en las notas de esta tarea, con la tarea y el caso; no se amplía ninguna enumeración desde aquí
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
## Fuentes de los campos de juicio

Tabla de las 27 tareas: cada celda de juicio cita comentario de tarea / conversación de PR / PR
posterior, o `sin rastro`. Las tareas T-10, T-13, T-29, T-51, T-55, T-56, T-60, T-61, T-62, T-72,
T-75, T-79 no tienen evidencia de juicio: los tres campos quedan en el valor mecánico del
`buildExecutionRecordBlock` (`desconocido` / el recuento `attempts − 1` con `respuesta a Blocked` o
`ninguna` / `ninguno conocido al cierre`).

| Tarea | PR | Rondas (fuente) | Intervenciones (fuente) | Arreglos posteriores (fuente) |
| --- | --- | --- | --- | --- |
| T-4 | sin PR propia (cerrada a mano) | 1 — judgment-day: comentario #18 de T-4 cita el `tasks.md` del change que sus subtareas implementan: "12.1 judgment-day: APPROVED en la segunda ronda" | 2 — corrección de triaje: comentarios #1–#3 (triage incompleto, completado en sesión interactiva, descomposición en T-4.1–T-4.4) | T-4 no tiene PR propia que fusionar (Final Summary: "Rama task/T-4 obsoleta borrada; sin PR propia"), así que el campo no tiene un evento de merge del que ser posterior |
| T-4.1 | #117 | 0 — code-review: comentario #2 ("trabajo ya hecho y ya revisado en fresco") | 1 — rescate de rama: comentario #2 (creó y publicó `task/T-4` desde `origin/main`, borró un fichero de sonda, cerró a mano) | PR #165 (T-4.3) solo usa "como T-4.1" de analogía de forma; no corrige nada de T-4.1 |
| T-9 | #144 | 1 — code-review: Final Summary, sección "Puertas": "/code-review alto con lista de conformidad: 11 hallazgos, todos corregidos" | 1 — otra: comentario #2 ("Por eso va a To Do... se trabaja en sesión interactiva"; dos bloqueos de carril editados a mano: `backend/package.json` y una `SKILL.md`) | El único PR posterior con mención literal (#154) solo usa T-9 de precedente para una gramática de comando distinta |
| T-11 | ninguna (nunca se abrió PR) | desconocido — sin `review.md` (lane:frontier) y sin mención de revisor en comentarios | 2 — respuesta a Blocked (dominante): comentario #2 ("Creada y encolada... T-29... Rama task/T-11 borrada... con permiso de la persona") | T-11 nunca fusionó una PR propia (commit WIP con diff vacío; la evidencia real la produjo T-29) |
| T-15 | #123 (rama `fix/parent-branch-resolution`, no `task/T-15` — anterior a la convención T-52) | 1 — code-review: Final Summary ("revisión adversaria"; "Defecto grave cazado en revisión y corregido antes de fusionar") | 2 — rescate de rama (dominante): comentarios #2/#3/#4 (dos reversiones automáticas de un Done a mano, causadas por la rama huérfana `task/T-15`; una persona la borró la tercera vez) | PR #136 (T-52): PR #139 ("T-43 originalmente reportó dos defectos, ambos introducidos por T-15 (`eed864e31`). T-52 los cerró horas antes de que la tarea fuera elegida"); `eed864e31` es el commit de fusión propio de T-15. Confirmado cruzando `.backlog/tasks/t-52...md` (título "El tablero cierra sola una tarea interactiva...") con el título de PR #136 |
| T-30 | #149 | desconocido — sin mención de revisor con veredicto | 1 — respuesta a Blocked (coincide con el mecánico: intento 1 needs-guidance por una premisa caduca del enunciado, corregida y reencolada) | PR #152 (T-62): "T-30 hizo que `pnpm backlog:watch` siguiera `stream.jsonl` en vivo. Su test AC4 ... NO llama a `main()`... protege una COPIA del cableado, no el cableado" — defecto de calidad del test que T-30 entregó, corregido después |
| T-40 | #147 | desconocido | 2 — otra: comentario #2 (reescribió el AC #1 imposible, reencoló) + comentario #4 ("Cerrado a mano... Se abre la PR a mano", tras un segundo timeout del carril que el despachador leyó como crash) | Sin arreglo directo — PR #148 (T-60) usa los dos timeouts de T-40 como evidencia medida para subir el límite del carril local a 60 min; no corrige nada que T-40 haya entregado (ver Casos fuera de enumeración) |
| T-41 | #127 | 1 — code-review: Final Summary ("Una revisión en contexto fresco verificó cada afirmación... y cazó dos usos vivos de 'tier'... corregidos") | 1 — otra: comentario #2/Final Summary ("Esta tarea se ejecuta en sesión interactiva porque el carril frontier no puede editar rutas bajo .claude/") | Sin arreglo directo — PR #129 (T-44) usa el intento quemado de T-41 como evidencia para bloquear el despacho de tareas futuras con ruta `.claude/`; no corrige nada de T-41 (ver Casos fuera de enumeración) |
| T-42 | #143 | desconocido | 1 — otra: comentario #2 ("Trabajada en sesión interactiva; los dos bloqueos del intento despachado eran del carril, no de la tarea") | PR #182 (T-73) solo confirma que el hueco de T-42 sigue abierto y lo rodea a mano; no lo corrige |
| T-45 | #145 | desconocido | 3 — otra: comentario #2 (reescribió AC tras `ac-check-failed`), comentario #4 (bloqueo por ruta de lista dura, resuelto en sesión interactiva), comentario #5 (AC corregidos de nuevo con el usuario) | PR #146 (T-55) dice explícitamente "Split from T-45, which fixes a DIFFERENT problem in the same lint run"; no es un arreglo de T-45 |
| T-49 | #138 | desconocido | 0 — ninguna (coincide con el mecánico) | PR #181 (T-75): "Regresión introducida por T-49 (commit `e60c0ee31`, 2026-09-10), que añadió `IGNORED_SCAN_PATHS`... T-73 es la primera regeneración posterior [que la sufre]" |
| T-54 | #153 | desconocido | 3 — respuesta a Blocked (dominante, 2 coinciden con el mecánico `attempts−1`; la 3ª es el cierre manual tras agotar los 3 intentos): comentario #2 (AC contradictorios reescritos), comentario #4 (needs-guidance sin pregunta, error de protocolo, reencolado), comentario #6 ("su PR se abrirá a mano cuando main esté verde") | PR #169 (T-63): "Con la arista barrel-a-barrel eliminada, se retiran las 28 excepciones de deep path de T-54 en billing-run" — retira un workaround que T-54 dejó documentado, tras corregir la causa raíz en otro módulo (ver Casos fuera de enumeración) |
| T-73 | #182 | 0 — code-review: comentario #2 ("la revisión en contexto limpio salió APPROVED") | 1 — respuesta a Blocked (coincide con el mecánico) | Sin arreglo — PR #181 (T-75) es la causa que bloqueó a T-73 antes de fusionar (comentario #2: "Regresión introducida por T-49... Acción: se arregla la raíz en T-75"), no un arreglo posterior a la fusión de T-73 |
| T-74 | #183 | desconocido | 2 — otra: comentario #1/#2 (needs-guidance dos veces; el segundo bloqueo — borrar `service-detail.component.ts` — sin herramienta del carril) + Final Summary ("El borrado se aplicó a mano en la rama task/T-74") | Sin arreglo directo — PR #186 (T-78) solo cita la transición a Done de T-74 como incidente de otro defecto (el despachador commiteando ficheros ajenos), no corrige el trabajo de T-74 (ver Casos fuera de enumeración) |
| T-78 | #186 | desconocido | 2 — respuesta a Blocked (coincide con el mecánico; ambas intervenciones fueron sustantivas: comentario #2 limpió ficheros de sonda que el intento 1 no pudo borrar, comentario #4 aplicó un commit manual que revirtió el espejo del CLI a `main` para desbloquear el intento 3) | PR #187 (T-79): comentario #4 de T-78 declara el defecto y lo deriva: "Defecto del harness registrado como T-79... Este arreglo es un escape de un solo uso mientras T-79 no se mergee" |

Notas de método:

- Búsqueda de PR: `GITHUB_TOKEN= gh pr list --state all --search "head:task/<id>"` para la PR propia;
  `GITHUB_TOKEN= gh pr list --state merged --search "<id> in:title,body"` para candidatas
  posteriores, filtradas por `mergedAt` posterior a la PR propia y por coincidencia literal del id
  (con límite de palabra) en título o cuerpo — la búsqueda de GitHub no es de subcadena exacta y
  produce falsos positivos (medido: "T-55" devolvió el PR #181, que no menciona "T-55" en ningún
  lugar del cuerpo). Repo: `avvale/aurora-catalyst`.
- Un PR posterior cuenta como arreglo solo cuando corrige algo que la propia tarea entregó (un
  defecto en su código, un workaround que retira, un test tautológico que sustituye) — nunca cuando
  solo la usa de referencia, precedente o medición para un cambio de infraestructura no relacionado.
  Los casos límite de esa distinción están en «Casos fuera de enumeración».
- En este llenado retroactivo, `ninguno conocido al cierre` en «Arreglos posteriores al merge»
  significa "ninguno conocido el 2026-09-14, fecha del llenado", no la fecha de cierre original de
  cada tarea.

## Casos fuera de enumeración

Ninguna enumeración de campo se amplía. Esta lista registra dónde un campo de juicio tuvo más de un
valor real posible y se colapsó a una línea con un tipo dominante, o donde una mención real no
llegó al listón de "arreglo posterior al merge".

**Intervenciones humanas: varios tipos colapsados a una línea**

- T-4: dominante `corrección de triaje` (comentarios #1–#3). Una segunda intervención, de tipo
  `rescate de rama`/`otra`, cerró el padre a mano tras el intento de cierre automático con rama
  obsoleta (Final Summary: "Rama task/T-4 obsoleta borrada; sin PR propia").
- T-11: dominante `respuesta a Blocked` (crear y encolar T-29 como tarea candidata, comentario #2).
  Una segunda intervención, `rescate de rama`, borró la rama huérfana `task/T-11` con permiso de la
  persona, en el mismo comentario.
- T-15: dominante `rescate de rama` (borrar la rama huérfana `task/T-15` que revertía el Done a mano
  dos veces, comentario #4). Una segunda intervención, `otra`, hizo todo el trabajo de la tarea en
  sesión interactiva sobre una rama distinta (`fix/parent-branch-resolution`), porque el intento
  despachado nunca llegó a completarlo.
- T-40: dos intervenciones, ambas `otra` (no hay una "respuesta a Blocked" pura): comentario #2
  reescribió un criterio de aceptación imposible tras un crash con cero ediciones; comentario #4
  abrió la PR a mano porque el segundo intento completó el trabajo pero el carril lo cortó por
  timeout antes de emitir su informe final, y el despachador lo registró como crash.
- T-45: tres intervenciones, todas `otra`: reescritura de AC tras `ac-check-failed`; respuesta al
  bloqueo por ruta de la lista dura (`scripts/harness-rules/`), resuelta en sesión interactiva; y una
  segunda corrección de AC con el usuario. Ninguna es un reencolado simple.
- T-54: dominante `respuesta a Blocked` (dos de las tres intervenciones coinciden con el patrón
  mecánico `attempts − 1`). La tercera — abrir la PR a mano tras agotar los 3 intentos de despacho
  porque `main` estaba en rojo por una tarea ajena (T-64) — es más bien `otra`, pero se mantiene en
  la misma línea por ser la continuación directa del mismo bloqueo.
- T-74: dos intervenciones, ambas `otra`: dos rondas de `needs-guidance` (una por ficheros
  prohibidos dejados en el slot, otra por falta de herramienta de borrado) y, al final, un borrado de
  fichero hecho a mano en la rama (Final Summary: "El borrado se aplicó a mano en la rama
  task/T-74").
- T-78: la línea coincide con el valor mecánico (`2 — respuesta a Blocked`, `attempts − 1 = 2`), y
  ambas intervenciones fueron sustantivas: la primera limpió cuatro ficheros de sonda que el intento
  1 no pudo borrar por permisos; la segunda aplicó un commit manual que revirtió el espejo del CLI al
  estado de `main` para desbloquear el intento 3 (un defecto del propio despachador, derivado a
  T-79). El tipo ya encaja en el enum; el detalle es más rico de lo que la línea muestra.

**Arreglos posteriores al merge: menciones reales que no llegan al listón de "arreglo"**

- T-40 → PR #148 (T-60) usa los dos timeouts que sufrió T-40 como evidencia medida para subir el
  límite del carril local de 30 a 60 minutos. El límite estaba mal calibrado antes de T-40 y seguía
  mal calibrado para cualquier tarea futura; T-40 no fue arreglada, fue la vara de medir.
- T-41 → PR #129 (T-44) usa el intento quemado de T-41 ("T-41 fue la primera tarea que lo pagó")
  como evidencia para bloquear el despacho de tareas futuras que declaren una ruta `.claude/`. No
  reabre ni corrige el trabajo que T-41 ya entregó (ese trabajo se hizo a mano, en sesión
  interactiva, precisamente por este límite).
- T-49 (caso inverso, incluido por completitud): sí se contó como arreglo genuino (PR #181/T-75),
  porque el texto dice explícitamente "Regresión introducida por T-49", no solo "medido en T-49".
  Esa distinción es la única razón por la que T-49 lleva `PR #181` en su bloque y T-40/T-41 no.
- T-54 → PR #169 (T-63): caso límite, sí incluido como arreglo. T-63 retira las 28 excepciones de
  deep-path que T-54 dejó documentadas, una vez que la causa raíz del ciclo de barrels se corrigió
  en el generador. No es un defecto de T-54 (T-54 documentó el ciclo correctamente, no lo
  introdujo), pero sí es un workaround suyo que quedó obsoleto y se retiró después.
- T-73 → PR #181 (T-75) bloqueó a T-73 antes de que T-73 se fusionara (la regresión de T-49). No es
  posterior al merge de T-73: ocurrió antes, y T-73 esperó a que T-75 se fusionara para reencolarse.
  Queda en `ninguno conocido al cierre`.
- T-74 → PR #186 (T-78) solo cita la transición a Done de T-74 en una tabla de commits, como
  evidencia de un defecto distinto (el despachador commiteando ficheros ajenos al sincronizar el
  tablero). No corrige nada del trabajo de T-74.

**Rondas de corrección / revisor: un caso que no encaja en el enum de revisor**

- T-9: el Final Summary también documenta un hallazgo de `/security-review` en contexto fresco
  (ALTO: `aurora-user` era superusuario), corregido antes de cerrar. El enum de `revisor` es
  `code-review | judgment-day | supervisor | humano | ninguno` — `/security-review` no es ninguno de
  los cuatro literalmente, aunque es una puerta de calidad real del harness (sección "Security gate"
  del `CLAUDE.md` raíz). No se fuerza dentro de `code-review` en la línea del bloque; el bloque de
  T-9 cita solo la ronda de `/code-review` (11 hallazgos, evidencia inequívoca). La segunda ronda de
  `/security-review` queda documentada aquí, sin tocar el enum ni el recuento.

**Resultado del intento 1: causa sin nombre**

- T-13: el intento 1 terminó con el context autocompactándose en bucle — `run.log`: "Autocompact is
  thrashing: the context refilled to the limit within 3 turns of the previous compact, 3 times in a
  row." El evento `result` terminal lleva `is_error: true` junto con `subtype: 'success'`, y
  `classifyStreamOutcome` (`scripts/backlog/render.ts`) devuelve ese `subtype` en bruto como causa
  cuando `is_error` es `true`, así que el bloque lee `Resultado del intento 1: Blocked (success)`. El
  bloque conserva el valor que produce el builder; el nombre de causa engañoso es un defecto del
  clasificador, fuera del alcance de esta tarea.

## Registro de ejecución

- **Modo:** supervisada — edita el tablero, que solo vive en el checkout principal y ningún slot puede escribir
- **Resultado del intento 1:** Blocked (slot-executed-path)
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: corrección de triaje
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** 28m (2026-09-14 10:46 → 2026-09-14 11:14)
- **Fuente:** sin evidencia
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 10:47
---
Bloqueado: la tarea declara ".backlog/tasks/", que alcanza ficheros que se ejecutan dentro del slot durante el intento o el cierre (design.md — split-dispatcher-forbidden-paths, decisión 1: la lista no está en función de su severidad sino de si algo los ejecuta). Ese cambio necesita una sesión interactiva — quita la entrada de "Files to touch:" y haz esa parte del trabajo a mano.
---

created: 2026-09-14 10:51
---
Respuesta al bloqueo: la tarea nunca debió encolarse. Es supervisada por diseño — el tablero vive solo en el checkout principal y ningún slot puede escribirlo —, así que quitar la línea de Files to touch no la haría despachable. Corregido en la revisión del 2026-09-14: alcance por regla en lugar de cifras (ya eran 27, no 26), dependencia de T-68 y derivación con buildExecutionRecordBlock/hasExecutionRecordBlock. Se trabaja en sesión interactiva.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Las 27 tareas Done con carpeta de intento llevan su «Registro de ejecución» (commit de sincronización 276395158). Cinco campos salen de buildExecutionRecordBlock; los tres de juicio se leyeron de comentarios y PR, con sus fuentes y los casos fuera de enumeración en las notas. La tarea se encoló por error y se trabajó en sesión interactiva tras corregir su triaje. Sin cambios de código: los puntos de la DoD sobre tests, lint y PR no aplican. Pendiente fuera de alcance: classifyStreamOutcome devuelve el subtype 'success' como causa cuando el result trae is_error (caso T-13).
<!-- SECTION:FINAL_SUMMARY:END -->
