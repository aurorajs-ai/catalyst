---
id: T-43
title: >-
  Un comentario de guards.ts cita un tercer eslabon de resolucion que T-52
  retiro
status: To Do
assignee: []
created_date: '2026-09-09 22:57'
updated_date: '2026-09-10 20:45'
labels:
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
  - 'tier:minor'
milestone: m-0
dependencies: []
references:
  - T-15
  - T-31
priority: low
type: chore
ordinal: 49000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reescrita el 2026-09-10 tras verificar el estado real. Los dos defectos originales ya no existen:
los mató T-52 (`570e690fe`, "feat(backlog): name a task's branch task/T-nn so the board closes it
itself") unas horas antes de abrir esta tarea.

Qué se midió en `main` (`c7157faa2`):

1. El parámetro opcional desapareció. T-52 retiró la convención `Branch:` entera y con ella
   `DeclaredBranchLookup`. Hoy las firmas son `resolveBaseBranch(task: Task): string` y
   `resolveBaseRef(task: Task): string` (`scripts/backlog/close.ts:244` y `:255`), y ni
   `BuildPrCreateArgsInput` ni `PrepareSlotInput` ni `ResolveBranchInput` declaran `tasksById`.
   `grep -rn "tasksById?" scripts/backlog/*.ts` no devuelve nada: no queda ningún parámetro
   opcional que omitir. El único `tasksById` vivo (`dispatch.ts:888`) es OBLIGATORIO y sirve a la
   derivación del padre, no a la resolución de la rama base.
2. El README ya no miente. `scripts/backlog/README.md:22` describe la cadena real de dos eslabones:
   `taskBaseBranch` (deducción `task/<parentId>`, o `main`) más `resolveTaskBase` (comprobación
   contra el remoto). Escribir hoy la cadena de tres eslabones sería introducir el error, no
   corregirlo.

Qué sobrevive:

- Un resto documental. `scripts/backlog/guards.ts:527` sigue diciendo "step 3 of the resolution
  chain (see this file's header comment above)". La cabecera de ese mismo fichero (líneas 461-484)
  ya no numera pasos: describe dos, la deducción y la comprobación remota. El lector que siga la
  referencia no encuentra el paso que se le nombra. El espejo del packager arrastra la misma línea
  (`packages/cli/src/templates/monorepo/scripts/backlog/guards.ts:527`) y se REGENERA, nunca se
  edita a mano.
- Una decisión pendiente. Ningún workflow hace `tsc --noEmit` sobre `scripts/`: `tooling-tests.yml`
  solo corre `pnpm test:backlog`, y `scripts/` no pertenece a ningún tsconfig con puerta de CI. Eso
  seguiría siendo cierto aunque los dos defectos hayan muerto. Es un artefacto arquitectónico nuevo
  (nueva categoría de puerta de CI) y necesita consentimiento humano explícito: se evalúa y se
  propone, no se crea por iniciativa propia.

NO despachable: toca `scripts/backlog/`, refusado en el carril local y marcado para revisión humana
en el frontier. Sesión interactiva.

Artefactos nuevos permitidos: ninguno.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- packages/cli/src/templates/monorepo/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Ningun comentario de scripts/backlog/guards.ts cita un paso de resolucion que su cabecera no describe
- [ ] #2 El espejo packages/cli/src/templates/monorepo/ queda regenerado con el mismo texto, nunca editado a mano
- [ ] #3 La puerta tsc --noEmit sobre scripts/ queda registrada como decision pendiente de consentimiento, no creada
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
created: 2026-09-10 20:45
---
Verificado en main (c7157faa2) el 2026-09-10: los dos defectos originales murieron con T-52 (570e690fe), que retiro la convencion Branch: y con ella el parametro opcional tasksById. resolveBaseBranch/resolveBaseRef toman solo el task; grep -rn 'tasksById?' scripts/backlog/*.ts no devuelve nada; README.md:22 ya describe la cadena real de dos eslabones. Alcance reescrito a lo unico vivo: el comentario obsoleto de guards.ts:527 y la decision pendiente sobre la puerta tsc. Tier bajado de medium a minor.
---
<!-- COMMENTS:END -->
