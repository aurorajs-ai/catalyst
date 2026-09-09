---
id: AU-20
title: >-
  Refuerzo del dispatcher, lote 2: senales compartidas, saneado del cuerpo de PR
  y defaults divergentes
status: To Do
assignee: []
created_date: '2026-09-08 22:02'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - AU-8
priority: medium
type: enhancement
ordinal: 28000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Cuatro hallazgos que las dos revisiones adversariales de AU-8 dejaron fuera a proposito, por no ser bloqueantes. Se aplazaron con la tarea abierta, no se olvidaron. Las referencias file:line son de la rama feat/backlog-dispatcher-hardening en el momento de cerrarla.

1. Una senal del sistema de ficheros significa dos cosas distintas. markCloseAttemptEnqueued (attempt.ts:80-83) hace mkdirSync de .backlog/.dispatch/<taskId>/ para escribir su marcador. Ese directorio es EXACTAMENTE lo que realMaintenanceFs.hasAttemptDir (dispatch.ts:305) lee como "esta tarea SI se despacho", que es la comprobacion 3 de la barrida de huerfanos (maintenance.ts:1001). Consecuencia: un padre Complex que la regla 4 encola y el guard 1 bloquea acto seguido se queda con un directorio de intento que nunca se gano, y ya no puede caer en la barrida de huerfanos nunca mas. Dos comprobaciones compartiendo una senal con dos significados; hay que separarlas.

2. sanitizeCommentBody importa una restriccion del CLI a un cuerpo de PR. close.ts:1201, alcanzado desde composePrBody (close.ts:679). La sustitucion de --- por ___ existe porque backlog task edit --comment rechaza una linea de regla horizontal suelta. Un cuerpo de PR de GitHub no tiene esa restriccion, y ___ es a su vez una regla horizontal en Markdown, asi que la prosa del worker se destroza por una limitacion que ahi no aplica. El tope de 4000 caracteres si se gana su sitio; la sustitucion no.

3. isParentCloseAttempt sigue llevando la segunda respuesta como default. prompt.ts:467-471, isChildDone = (child) => child.status === TASK_STATUS.DONE. El unico llamante de produccion inyecta effectiveStatus sobre toDerivationNode (dispatch.ts:2052-2055), asi que el flujo real tiene una sola respuesta. Pero el default divergente sigue en el modulo, cuatro de sus tests lo ejercitan, y el siguiente llamante se lleva el comportamiento viejo por omision. El precedente que su propio JSDoc cita, resolveTaskBase de AU-4.1, se resolvio BORRANDO la segunda respuesta, no poniendola de default.

4. isBranchConfirmedMerged falla abierto cuando mergedState no esta cableado. maintenance.ts:513-515 devuelve false si el colaborador falta, y eso apaga en silencio la puerta que impide empujar a una rama ya mergeada. Hoy esta cableado en produccion (dispatch.ts:417), asi que es latente y no vivo, pero un default que apaga una puerta de seguridad al faltar una capacidad es lo contrario de lo que debe hacer.

NO despachable: scripts/backlog/ esta en FORBIDDEN_PATHS para los workers de ambos carriles, y packages/cli/ tambien. Se trabaja en sesion interactiva, TDD, code-review en contexto fresco, espejo del CLI regenerado, PR a main.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- packages/cli/src/templates/monorepo/scripts/backlog/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El marcador de cierre encolado y el directorio de intento son senales distintas: un padre encolado y bloqueado por un guard sigue siendo visible para la barrida de huerfanos
- [ ] #2 El cuerpo de la PR conserva la prosa del worker sin sustituir --- por ___, y mantiene el tope de longitud
- [ ] #3 isParentCloseAttempt tiene una sola respuesta a si un hijo esta Done, sin default divergente en el modulo
- [ ] #4 Cuando mergedState no esta cableado, la puerta de rama mergeada se niega a empujar en vez de apagarse
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
