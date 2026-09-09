---
id: AU-15
title: >-
  La rama del padre se deduce del identificador, y un padre interactivo no la
  tiene
status: To Do
assignee: []
created_date: '2026-09-08 15:33'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - AU-14
priority: high
type: bug
ordinal: 23000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`taskBaseBranch` (`scripts/backlog/guards.ts`) DEDUCE el nombre de la rama del padre a partir de su identificador: `task/<parentId>`. Nadie lee cual es la rama real del padre.

Un padre trabajado en una sesion interactiva no vive en `task/AU-n`. Vive en una rama con nombre de conventional commit — `feat/...`, `fix/...`, `refactor/...` — porque asi lo manda la Worktree Gate del CLAUDE.md raiz. Por tanto `task/AU-n` no existira nunca, y desde AU-14 sus subtareas quedan bloqueadas de forma permanente por el guard 4b, pidiendo que una persona cree y empuje una rama que nadie va a crear.

Hallado por la revision adversaria de AU-14 (defecto D10). Es PREVIO a AU-14: `resolveBaseBranch` ya deducia el mismo nombre. AU-14 solo adelanta el sintoma, de una ejecucion de worker gastada a un bloqueo inmediato, que es una mejora pero no la causa.

La salida no esta decidida y por eso esta tarea no trae plan. Al menos tres caminos, todos con coste:
1. Registrar la rama real del padre en el tablero, en un campo propio, y leerla en lugar de deducirla.
2. Buscar en el remoto una rama que contenga el identificador del padre, y fallar ruidoso si hay cero o mas de una.
3. Declarar que un padre con subtareas despachables SIEMPRE tiene rama `task/<id>`, y hacer que la sesion interactiva la cree al descomponer.

El camino 3 es el mas barato y el que menos maquinaria toca, pero convierte una convencion implicita en obligacion, asi que necesita consentimiento explicito.

NO ES DESPACHABLE. `scripts/backlog/` esta en `FORBIDDEN_PATHS` (`close.ts`) en los dos carriles: un worker no puede editar la maquinaria que lo juzga. Sesion interactiva.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/guards.ts
- scripts/backlog/guards.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La rama base de una subtarea se resuelve a partir de la rama REAL del padre, no de una deduccion de su identificador
- [ ] #2 Un padre trabajado en sesion interactiva, en rama feat/ o fix/, no bloquea a sus subtareas
- [ ] #3 Si la rama del padre no se puede determinar sin ambiguedad, el fallo es ruidoso y nombra las candidatas
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
