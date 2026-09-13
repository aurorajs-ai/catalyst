---
id: T-28
title: >-
  Ejecutar la seccion 12 del smoke test manual de
  extend-iam-account-form-with-user-and-tooltips
status: In Progress
assignee: []
created_date: '2026-09-09 13:18'
updated_date: '2026-09-13 14:36'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:iam'
  - 'kind:verification'
milestone: m-2
dependencies: []
references:
  - T-18
  - T-2
  - openspec/changes/extend-iam-account-form-with-user-and-tooltips/tasks.md
priority: medium
type: task
ordinal: 30750
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
VERIFICACION MANUAL. Requiere una persona con la aplicacion levantada. No es automatizable tal como
esta escrita.

## El hueco

El change `extend-iam-account-form-with-user-and-tooltips` tiene una seccion 12 de smoke test manual
en su `tasks.md`. Su codigo esta en `main` desde hace tiempo. Los SIETE items de esa seccion siguen
sin marcar.

## Por que importa, y no es papeleo

De ese hueco han salido ya DOS bugs, ambos encontrados por casualidad y ambos con severidad real:

- T-2 — el formulario de editar cuenta no cargaba los datos.
- T-18 — el selector Tipo se podia cambiar en modo edicion. El item 12.4 describia EXACTAMENTE ese
  defecto. Estaba escrito, nadie lo ejecuto, y el bug llego a main.

Dos de siete items sin ejecutar produjeron dos defectos. Los otros cinco siguen sin mirar.

## Que hacer

Ejecutar los siete items contra la aplicacion, marcar cada uno en el `tasks.md` del change con la
evidencia observada, y abrir tarea propia por cada defecto que aparezca — con `--ref` a esta tarea.
NO ampliar el alcance de esta tarea para arreglar lo que se encuentre: esta tarea VERIFICA, no
corrige.

Nota util: el item 12.4 ya esta cubierto por T-18 (PR #119, fusionada). Se puede marcar citando esa
PR en lugar de repetir la comprobacion a mano.

Test command: pnpm --filter aurora-front test

Files to touch:
- openspec/changes/extend-iam-account-form-with-user-and-tooltips/tasks.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los siete items de la seccion 12 estan marcados en el tasks.md del change, cada uno con la evidencia observada
- [ ] #2 El item 12.4 esta marcado citando la PR #119 en lugar de repetir la comprobacion
- [ ] #3 Cada defecto encontrado tiene su propia tarea creada con --ref a esta, y ninguno se arregla dentro de esta tarea
- [ ] #4 Si algun item resulta inejecutable o quedo obsoleto, esta escrito por que en lugar de marcarlo
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
