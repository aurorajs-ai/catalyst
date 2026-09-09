---
id: AU-10
title: >-
  guards.ts: reglas de ruta relativa del fichero de usuario y asimetria
  PATH_TOOLS/FILE_TOOLS
status: To Do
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
priority: low
type: bug
ordinal: 15000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Restos del judgment-day del dispatcher (2026-09-07, ESCALATED tras 12 rondas) en la composicion de permisos de guards.ts. Exposicion nula en esta maquina (el fichero de settings del usuario tiene 0 reglas allow), por eso quedo aplazado.

1. Una regla de ruta RELATIVA del fichero de usuario, por ejemplo Edit(Documents/**), se lee como cubierta por la concesion del carril Edit(./**) y no se deniega ni se bloquea, aunque apunta fuera del slot. Los globs de ancestro (../**, ~/**) caen en un deny que revocaria la propia Edit(./**) del slot. Arreglo: resolver la regla contra la ruta del slot; una regla de ruta del fichero de usuario solo se considera cubierta por una concesion desnuda.
2. Asimetria PATH_TOOLS frente a FILE_TOOLS entre la comprobacion de la fuente de usuario y la escalada; redaccion del comentario de conflicto (permissionConflictComment) para la rama de la fuente de usuario.
3. Tests: afirmar la clase de conflicto en el caso Edit desnudo del fichero de usuario; cubrir Read y Write en los bucles de FILE_TOOLS.

NO despachable: scripts/backlog/ esta en FORBIDDEN_PATHS. Sesion interactiva, TDD, code-review. Referencia: notas de AU-1, seccion Judgment Day.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/guards.ts
- scripts/backlog/guards.test.ts
- packages/cli/src/templates/monorepo/scripts/backlog/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una regla Edit(<ruta relativa>/**) del fichero de usuario ya no se lee como cubierta por Edit(./**): se deniega o bloquea el lanzamiento
- [ ] #2 Un glob de ancestro (../**, ~/**) no produce un deny que revoque Edit(./**) del slot
- [ ] #3 Tests cubren Read y Write en los bucles de FILE_TOOLS y la clase de conflicto del Edit desnudo
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
