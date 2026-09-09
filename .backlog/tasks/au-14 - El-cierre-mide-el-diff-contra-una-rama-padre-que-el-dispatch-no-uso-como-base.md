---
id: AU-14
title: El cierre mide el diff contra una rama padre que el dispatch no uso como base
status: Done
assignee: []
created_date: '2026-09-08 14:37'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - AU-4.1
priority: high
type: bug
ordinal: 22000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El dispatch y el cierre no coinciden en cual es la base de una subtarea, y la discrepancia bloquea trabajo ya terminado.

- `resolveBranch` (`scripts/backlog/slots.ts:416`) cae a `origin/main` cuando `origin/task/<padre>` no esta en el remoto, y escribe un aviso.
- `resolveBaseRef` (`scripts/backlog/close.ts:211`) devuelve `origin/task/<padre>` sin alternativa. `resolveBaseBranch` hace lo mismo para el `--base` del PR.

Medido en AU-4.1: el worker termino bien (17/17 en su comando declarado, revision en fresco superada), y el cierre lo bloqueo con `scope-check-failed` porque `git diff --name-only origin/task/AU-4...HEAD` fallo contra una rama que no existia. Coste: una ejecucion completa de worker de la frontera perdida, y trabajo terminado parado a la espera de una persona.

No es un caso aislado. AU-4 tiene cuatro subtareas y `path:sdd`: su rama puede no existir nunca. AU-4.2, AU-4.3 y AU-4.4 chocarian igual, y cualquier subtarea futura tambien.

Diseno propuesto: la regla de la base vive en UN solo sitio, y el guard previo al lanzamiento bloquea la subtarea cuyo padre no tiene rama publicada, ANTES de tomar un slot. Fallar pronto y ruidoso, en lugar de dos `fallback` silenciosos que se contradicen. El aviso debe nombrar la rama que falta y como crearla.

NO ES DESPACHABLE. `scripts/backlog/` esta en `FORBIDDEN_PATHS` (`scripts/backlog/close.ts:87`) en los dos carriles: un worker no puede editar la maquinaria que lo juzga. Sesion interactiva.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/close.ts
- scripts/backlog/close.test.ts
- scripts/backlog/slots.ts
- scripts/backlog/slots.test.ts
- scripts/backlog/guards.ts
- scripts/backlog/guards.test.ts
- scripts/backlog/dispatch.ts
- scripts/backlog/entry.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La regla que decide la base de una subtarea vive en un solo sitio; dispatch, cierre y PR la consultan, no la reimplementan
- [x] #2 Una subtarea cuyo padre no tiene rama en el remoto queda Blocked antes de que el dispatcher tome un slot, con un mensaje que nombra la rama ausente
- [x] #3 Ninguna ejecucion de worker puede terminar en scope-check-failed por una rama padre ausente
- [x] #4 Existe una prueba que falla si el cierre vuelve a medir el diff contra una rama distinta de la que el dispatch uso como base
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
Arreglado en la rama fix/backlog-subtask-base-ref, PR #114 contra main. Dos commits a proposito: ec47f990e es SOLO formato (los ficheros de scripts/backlog nunca habian pasado por el .prettierrc del raiz, porque la triada del cierre solo formatea lo que cae bajo PRETTIER_WORKSPACES y scripts/ no tiene espacio ahi; 1364/338 lineas, verificado neutro con 952 pass / 0 fail antes y despues), y 68cc7fb40 es el arreglo (556/97 lineas). Separados porque mezclados el reformateo enterraba el cambio real.

AC1: la regla vive en guards.ts — taskBaseBranch (solo el nombre, task/<parentId> o main) y resolveTaskBase (ese nombre mas la pregunta de si la rama esta en el remoto). La consultan, sin reimplementarla: el guard 4b, slots.ts:462 (resolveBranch) y close.ts:220/231 (resolveBaseBranch/resolveBaseRef, y por tanto el --base del PR en buildPrCreateArgs). Ningun modulo calcula su propia respuesta.

AC2: checkParentBranchOnRemote (guard 4b) bloquea antes de tomar slot — se alcanza desde entry.ts:417, y acquireSlot esta en entry.ts:468. El mensaje interpola la rama ausente y da el comando para crearla.

AC3: verificado estrictamente por el revisor en fresco, que busco un contraejemplo y no lo encontro. Todo cierre esta aguas abajo del guard en la misma pasada (solo entry.ts llama a executeClose); el guard y prepareSlot leen el MISMO array ctx.remoteBranches, asi que no pueden discrepar; un padre que aparece o desaparece a mitad de ejecucion falla checkBoardIntegrity primero, no el scope check; y una rama borrada del remoto despues de prepareSlot sigue resolviendo en el slot porque nada vuelve a hacer fetch alli.

AC4: close.test.ts:835. Verificado en vivo: forzar resolveBaseBranch a 'main' lo pone rojo (3 tests). El comentario del test se reescribio para decir exactamente que fija (que las dos respuestas coinciden en el camino feliz) y que NO demuestra (que la implementacion sea compartida) — la version anterior afirmaba lo segundo y era falso, probado duplicando la regla y viendo la suite en verde.

Puerta de verificacion: revision adversaria en contexto fresco, con lista de conformidad. 10 defectos, TRES probados por mutacion en lugar de por lectura. Siete arreglados en una segunda ronda (F1-F8). El mas grave era el valor por omision remoteBranches = [] en evaluateGuards: borrar el argumento dejaba la suite entera en verde, y en produccion habria bloqueado TODAS las subtareas con un mensaje que pide empujar una rama que ya esta en el remoto. Ahora los tres ultimos parametros de evaluateGuards son obligatorios. Lo verifique yo mismo borrando el argumento otra vez: la suite falla desde entry.test.ts:646, asi que el arreglo protege en tiempo de ejecucion y no solo en tipos (importante, porque tsx borra los tipos sin comprobarlos y scripts/ no tiene tsconfig).

Calidad de los tests juzgada, no supuesta: el revisor rompio la logica de cada uno de los 11 tests nuevos para comprobar que falla. Ninguno tautologico, ninguno afirma sobre un mock.

DoD 2: prettier --check limpio sobre los nueve ficheros .ts tocados. El linter de barrels NO aplica: scripts/backlog/ no esta entre BARRELS_GOVERNED_PREFIXES (solo backend/src/@api|@app|@bridges|@aurora y frontend/src/app/domains/admin/apps).

Fuera del alcance declarado, a proposito: el commit incluye .claude/skills/catalyst-backlog/SKILL.md (secciones 6 y 10) y scripts/backlog/README.md. El primero documenta la precondicion que crea este arreglo — la rama del padre tiene que estar en el remoto antes de encolar una subtarea — sin la cual AU-4.2, AU-4.3 y AU-4.4 chocarian con un bloqueo que nadie ha escrito. El segundo es el mapa de modulos que este cambio altera. Ninguno de los dos estaba en Files to touch, y la descripcion estaba ya congelada por estar la tarea In Progress, asi que quedan registrados aqui en lugar de ampliar el contrato. No regenere REGISTRY.md: solo cambio el cuerpo de la skill, no su nombre, disparador ni ruta.

Puerta de seguridad NO ejecutada, con motivo: el diff toca guards.ts, pero no la superficie que define el CLAUDE.md (autenticacion, secretos, endpoints, subidas, consultas crudas, cripto). Lo que cambia alrededor de checkSecurityPathOnLocal solo endurece — el guard nuevo ya no la enmascara (defecto D5 del revisor, arreglado moviendo 4b detras de ella), y permissions pasa de tener valor por omision a obligatorio, lo que elimina el camino por el que un call site omitido saltaba esa comprobacion.
<!-- SECTION:NOTES:END -->
