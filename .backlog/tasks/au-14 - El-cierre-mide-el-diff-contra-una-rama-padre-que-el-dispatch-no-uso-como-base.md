---
id: AU-14
title: El cierre mide el diff contra una rama padre que el dispatch no uso como base
status: In Progress
assignee: []
created_date: '2026-09-08 14:37'
updated_date: '2026-09-08 14:38'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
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
- [ ] #1 La regla que decide la base de una subtarea vive en un solo sitio; dispatch, cierre y PR la consultan, no la reimplementan
- [ ] #2 Una subtarea cuyo padre no tiene rama en el remoto queda Blocked antes de que el dispatcher tome un slot, con un mensaje que nombra la rama ausente
- [ ] #3 Ninguna ejecucion de worker puede terminar en scope-check-failed por una rama padre ausente
- [ ] #4 Existe una prueba que falla si el cierre vuelve a medir el diff contra una rama distinta de la que el dispatch uso como base
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
