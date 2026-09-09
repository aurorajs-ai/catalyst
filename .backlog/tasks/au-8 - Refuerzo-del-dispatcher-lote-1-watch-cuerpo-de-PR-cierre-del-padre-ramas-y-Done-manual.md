---
id: AU-8
title: >-
  Refuerzo del dispatcher, lote 1: watch, cuerpo de PR, cierre del padre, ramas
  y Done manual
status: Done
assignee: []
created_date: '2026-09-08 10:31'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - AU-1
  - openspec/changes/archive/2026-09-08-add-backlog-task-dispatch
priority: high
type: enhancement
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Lote 1 de refuerzo del dispatcher, con lo medido en los ciclos reales de AU-5, AU-3 y la cadena AU-6 (evidencia en las notas de AU-1). Todos los puntos estan acotados al cierre y al reconciliador, sin superficie nueva: del 1 al 7 aqui, el 8 y el 9 en las notas de implementacion, y el 10 anadido el 2026-09-08. No se renumera nada, para que las referencias existentes sigan valiendo.

1. backlog:watch <id> termina solo cuando desaparece el lock de la tarea, tras volcar el ultimo trozo de run.log (hoy followFile es un setInterval sin condicion de salida; dos watchers vivieron seis horas huerfanos).
2. El cierre compone el cuerpo de la PR desde la tarea: titulo, resumen de la descripcion, notas de implementacion, AC con evidencia y estadisticas del intento (hoy solo dice "Dispatched attempt N for <id>").
3. Intento de cierre del padre (decision del 2026-09-08, opcion B): cuando todos los hijos de un padre Complex estan Done, el reconciliador encola el padre UNA vez para un intento de cierre en el carril frontera (path:sdd) con un brief fijo: ejecutar las puertas 8.x del change sobre el diff acumulado de la rama del padre, marcar tasks.md con evidencia, sin implementacion nueva; el cierre abre la PR task/<padre> -> main. La derivacion del padre debe admitir ese estado. Un judgment-day con hallazgos termina en Blocked con el informe.
4. El cierre nunca empuja a una rama cuya PR ya consta como mergeada; en ese caso bloquea con el motivo (dos commits tardios de AU-6.3 no entraron en el padre).
5. Al pasar una tarea a Done, el reconciliador borra la referencia local task/<id> (git branch -D; el slot ya esta liberado y en detached) y la remota si aun existe. Nunca en Blocked. GitHub "Automatically delete head branches" esta activo desde el 2026-09-08 como primera capa.
6. Una rama de tarea no puede llevar ninguna version de un fichero de .backlog/, ni la de main: el cierre lo detecta y lo rechaza (una persona tuvo que resetear uno al merge-base a mano porque cada commit de tablero en main dejaba la PR en conflicto).
7. El paso 3 del reconciliador revierte a In Progress un Done escrito a mano cuya PR GitHub no reporta como mergeada, con un comentario que nombra la rama y el estado de la PR; un Done sin rama ni PR se deja tal cual.
10. Un In Progress sin huella de despacho es un huerfano: el mantenimiento lo detecta, escribe el motivo en la tarea y la pasa a Blocked. Hoy la barrida recorre los locks (maintenance.ts:350), no las tareas, asi que una tarea NO despachable puesta a mano en In Progress no la vigila nadie; medido con esta misma tarea el 2026-09-08, cuatro horas en In Progress sin rama, sin carpeta de intento, sin lock y sin slot. Condicion de huerfano, las cuatro a la vez: sin lock en .backlog/.dispatch/locks/, sin slot que la reclame en slots.json, sin carpeta .backlog/.dispatch/<id>/ y con updated_date mas viejo que un umbral nuevo en lanes.json (por defecto 4h). El umbral es la unica defensa contra matar una sesion interactiva viva, porque esa sesion no deja lock ni slot; si refresca updated_date al escribir notas o plan, sobrevive a la barrida. El comentario nombra las cuatro comprobaciones y su resultado, para que la persona pueda actuar sin investigar. Una tarea con lock o slot vivo no se toca: ese caso ya es la barrida de worker muerto.

NO despachable: scripts/backlog/ esta en FORBIDDEN_PATHS para los workers de ambos carriles. Se trabaja en sesion interactiva, TDD, code-review en contexto fresco, espejo del CLI regenerado, PR a main. Referencia: notas de AU-1, lista consolidada del 2026-09-08.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- .claude/skills/catalyst-backlog/
- packages/cli/src/templates/monorepo/scripts/backlog/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 pnpm backlog:watch <id> termina solo al desaparecer el lock, con el ultimo trozo del log volcado
- [x] #2 La PR abierta por el cierre lleva titulo, resumen, notas de implementacion, AC con evidencia y estadisticas del intento
- [x] #3 Con todos los hijos Done, el reconciliador encola el intento de cierre del padre y su cierre abre la PR a main; un judgment-day con hallazgos deja el padre en Blocked
- [x] #4 El cierre bloquea en lugar de empujar a una rama cuya PR ya esta mergeada
- [x] #5 Al pasar a Done desaparecen la referencia local y la remota de task/<id>; en Blocked no se toca ninguna
- [x] #6 Un diff de tarea que incluya un fichero de .backlog/ falla el cierre con motivo
- [x] #7 Un Done escrito a mano sin PR mergeada vuelve a In Progress con comentario
- [x] #8 Un In Progress sin lock, sin slot, sin carpeta de intento y con updated_date mas viejo que el umbral pasa a Blocked con un comentario que nombra las cuatro comprobaciones y su resultado; con lock o slot vivo, o por debajo del umbral, no se toca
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
Punto 8, medido al crear esta misma tarea (2026-09-08): Backlog.md REUTILIZA el id de una tarea archivada (la sonda de guard 4 fue AU-8, se archivo, y esta tarea recibio AU-8). El dispatcher indexa por id: .backlog/.dispatch/<id>/intento-N alimenta countAttempts (guard 5) y <id>.log acumula el log del callback, asi que una tarea nueva heredaria los intentos y el log de la archivada; con tres intentos previos quedaria bloqueada sin haber corrido. Aqui no ocurrio porque la sonda nunca llego a tener carpeta de intento, y su log se renombro a mano. Arreglo propuesto: al lanzar, si existe .backlog/.dispatch/<id>/ y su primer intento es anterior a la fecha de creacion de la tarea (campo Created de task view), archivar esa carpeta como <id>.archived-<timestamp>/ antes de contar intentos; lo mismo con <id>.log.

Punto 9, aprobado por la persona (2026-09-08): hook PreToolUse en .claude/hooks/ (mismo patron que inject-prompt-context) que intercepte 'backlog task edit <id>' y rechace la edicion cuando la tarea no este en To Do ni en Blocked y el comando lleve -d/--desc, --ac, --remove-ac, --dod, -l/--labels, --parent o --depends-on, con el mensaje: alcance congelado; crea una tarea nueva con --ref <id>. Notas, comentarios, --check-ac, --plan y -s siguen permitidos. Blocked queda exento porque liberar una tarea puede exigir corregir tier o descripcion. Capa 1 (regla en el skill catalyst-backlog) entra ya en una PR de docs.

Punto 6, precision decidida por la persona el 2026-09-08: la comprobacion va contra el DIFF de la rama respecto a su merge-base, no contra su arbol.

Motivo, medido en la rama feat/backlog-dispatcher-hardening: implementado contra el arbol (git ls-tree) el cierre rechaza TODAS las ramas, porque cada rama de tarea nace de origin/main y hereda el tablero entero. Y la salida aparente no vale: si el despachador borra .backlog/ de la rama al crearla, esa rama tiene menos ficheros que su merge-base y al mergearla borra el tablero de main.

Un fichero heredado sin tocar nunca da conflicto: git solo entra en conflicto si los dos lados cambiaron el mismo fichero. Comprobado ademas que hoy ninguna rama viva (task/AU-12, task/AU-4.1) modifica .backlog/.

El valor que aporta el punto 6 sobre el FORBIDDEN_PATHS que ya existe: mirar el diff de la rama ENTERA contra el merge-base, no solo los ficheros que cambio el worker en el intento, de modo que tambien caza un commit de tablero metido por el propio despachador en un intento anterior.

Evidencia de los ocho AC, verificada por una segunda revision adversarial en contexto fresco el 2026-09-08 (rama feat/backlog-dispatcher-hardening). Las referencias son file:line de esa rama.

AC1 - watch.ts:316-322 cablea lockExists y onExit en el main() real; el orden volcar-y-parar esta en watch.ts:161-164 (followTick) y watch.ts:236-243; el caso de run.log inexistente en watch.ts:213-223.
AC2 - dispatch.ts:1129-1136 pasa taskText y maxAttempts a buildPrCreateArgs; close.ts:666-698 (composePrBody) emite H1, Resumen, Notas de implementacion, Criterios de aceptacion con su estado, y Estadisticas del intento.
AC3 - encolado en maintenance.ts:481-490 (regla 4 + marcador), regla en parent.ts:159-162; brief fijo en prompt.ts:513-556, seleccionado en dispatch.ts:2052-2057; PR a main por close.ts:219-221 (taskBaseBranch responde main sin parentId); hallazgo de judgment-day a Blocked por entry.ts:699.
AC4 - entry.ts:676-682 ejecuta checkBranchNotMerged antes de construir el plan; close.ts:1170-1183 devuelve un plan solo de block-keep-slot; extremo a extremo en entry.test.ts:768.
AC5 - maintenance.ts:903-911 (paso 3) y maintenance.ts:1073-1082 (paso 5) llaman a cleanupBranchOnDone, que borra local y luego remota (maintenance.ts:617-618). Blocked no lo llama nunca: los dos unicos puntos de llamada son transiciones a Done.
AC6 - .backlog/ es FORBIDDEN_PATHS[7] (close.ts:88), aplicado en frontera (close.ts:196) y en local via LOCAL_FORBIDDEN_PATHS (close.ts:190); alcanzado desde el diff real por runScopeCheck/collectChangedFiles (close.ts:309-341), que recorre base...HEAD mas el arbol sucio. Test close.test.ts:363-371, parametrizado por carril.
AC7 - paso 3b en maintenance.ts:934-957, con los dos colaboradores cableados de verdad: realGit.branchExists (dispatch.ts:710-726) y realGh.mergedState (dispatch.ts:417), entregados a runMaintenance en dispatch.ts:1894-1896. Comentario en maintenance.ts:643-646.
AC8 - paso 3c en maintenance.ts:980-1014; comentario que nombra las cuatro comprobaciones y su resultado en maintenance.ts:653-664; lock (983), slot (999), directorio de intento (1001) y umbral (1005) cortan cada uno por separado. Umbral cableado en dispatch.ts:1885-1887 desde lanes.json.

Suites: pnpm test:backlog 1094/1094, pnpm test:packager 219/219, npx tsc --noEmit --strict scripts/backlog/*.ts limpio. El espejo del CLI es identico byte a byte al fuente.

Advertencia sobre el punto 6: el codigo que se escribio para el era inalcanzable y se borro. collectChangedFiles ya recorria el MISMO rango contra la MISMA base, y .backlog/ ya estaba en FORBIDDEN_PATHS, asi que todo lo que habria fallado la comprobacion nueva ya habia fallado checkScope una sentencia antes. El AC6 se cumple, pero por codigo anterior a esta tarea.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-09-08 15:59
---
Devuelta a To Do el 2026-09-08 tras auditarla: el In Progress era una etiqueta manual sin trabajo detras, puesta a las 14:33 en una sesion que termino sin escribir codigo.

Comprobado, las cinco huellas vacias: sin rama task/AU-8 (ni local ni remota), sin carpeta .backlog/.dispatch/AU-8/, sin lock en .backlog/.dispatch/locks/, los tres slots libres en slots.json y los siete AC sin marcar. El unico apunte de AU-8.log era `outcome=skipped-by-guard`, que viene del guard anti-bucle de un callback de cambio de estado (entry.ts:363), no de un guard de tarea.

Nada de lo anterior es trabajo perdido: la tarea nunca arranco. Al volver a To Do se reabre el alcance (seccion 11 del skill catalyst-backlog), y por eso el punto 10 se anade aqui en vez de en una tarea nueva: no hay contrato de intento que ensanchar.
---

author: orchestrator
created: 2026-09-08 16:06
---
Arranca en sesion interactiva el 2026-09-08, en el worktree feat/backlog-dispatcher-hardening sobre origin/main al dia (ba3732abf..38643ed75 empujado).

Descartado lane:local, comprobado en el codigo, tres barreras independientes:
1. guards.ts:592 bloquea `lane === local && tier === MEDIUM` con tier-lane-mismatch; el carril local solo acepta tier:minor.
2. lanes/local.settings.json deniega Edit/Write sobre scripts/** y .claude/**, dos de las tres rutas declaradas.
3. close.ts:76 FORBIDDEN_PATHS incluye scripts/backlog/ y packages/cli/, asi que el cierre rechaza el diff en CUALQUIER carril: lane:frontier tampoco vale.

El `security-path-on-local` que aparece en AU-8-probe-archived-2026-09-08.log era de la sonda de guard 4 que reutilizo este id, no de esta tarea.
---

author: orchestrator
created: 2026-09-08 22:04
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/115 — rama feat/backlog-dispatcher-hardening -> main, 34 commits.

Definicion de hecho:
1. Tests con el comando declarado: pnpm test:backlog 1094/1094 (linea base 968) y pnpm test:packager 219/219. Ademas npx tsc --noEmit --strict scripts/backlog/*.ts limpio.
2. Prettier y lint de barrels sobre el diff: prettier pasa en los cuatro ficheros tocados. pnpm hr:lint-barrels falla con 294 hallazgos, PERO ninguno cae en scripts/backlog/ ni en packages/cli/: son todos preexistentes, en ficheros [generado] del frontend, que este diff no toca.
3. Los ocho AC marcados con evidencia file:line en las notas.
4. PR abierta a main.

Dos revisiones adversariales en contexto fresco. La primera dio catorce hallazgos y declaro AUSENTE el AC7. La segunda verifico los arreglos, encontro un bloqueante superviviente (la derivacion del padre seguia leyendo el isPrMerged de dos estados, asi que un token de gh caducado revertia todos los padres Done del tablero en una pasada) y, resuelto, dio los ocho AC presentes.

Cuatro hallazgos menores aplazados a proposito en AU-20, con su escenario documentado.

Aviso para cuando se mergee: esta tarea se queda en In Progress hasta que alguien la pase a Done, y su rama no se llama task/AU-8, asi que el paso 3 del reconciliador no la va a mover. Cuando el punto 10 este en main, un In Progress sin lock, sin slot y sin carpeta de intento pasa a Blocked a las cuatro horas. Es el comportamiento correcto y es esta misma tarea la que lo pidio, pero conviene cerrarla a mano al mergear.
---

author: orchestrator
created: 2026-09-09 05:50
---
PR #115 mergeada el 2026-09-09 (commit de merge d1db88bf4). Tarea a Done a mano: su rama era feat/backlog-dispatcher-hardening, no task/AU-8, asi que el paso 3 del reconciliador no la habria movido.
---
<!-- COMMENTS:END -->
