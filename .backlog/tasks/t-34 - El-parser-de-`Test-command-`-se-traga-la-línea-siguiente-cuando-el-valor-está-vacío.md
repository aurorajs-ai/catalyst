---
id: T-34
title: >-
  El parser de `Test command:` se traga la línea siguiente cuando el valor está
  vacío
status: Done
assignee: []
created_date: '2026-09-09 17:28'
updated_date: '2026-09-11 13:20'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-15
  - 'https://github.com/avvale/aurora-catalyst/pull/123'
priority: medium
type: bug
ordinal: 40000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`TEST_COMMAND_LINE` (`scripts/backlog/task-view.ts`) es `/^(?:Scoped )?test command:\s*(.+)$/im`. `\s` incluye el salto de línea, así que una línea `Test command:` con el valor vacío no captura la cadena vacía: captura la SIGUIENTE línea no vacía de la descripción.

Medido el 2026-09-09 sobre el parser real, con el gemelo `Branch:` que tenía el mismo defecto:

    Description:
    --------------------------------------------------
    Branch:

    Test command: pnpm test:backlog

    -> parseDeclaredBranch(...) devolvía "Test command: pnpm test:backlog"

`Branch:` se arregló en T-15 acotando el valor a su propia línea (`/^branch:[^\S\n]*(.*)$/im`, la forma que `FILES_TO_TOUCH_LINE` ya usaba) y normalizando a `null` un valor vacío o de solo espacios. `TEST_COMMAND_LINE` quedó fuera de aquel diff A PROPOSITO: esa línea la ejecuta la tríada mecánica del cierre en TODAS las tareas despachadas, así que merece su propio diff y su propia revisión en vez de ir de polizón.

Impacto: una tarea con `Test command:` vacío no falla ruidosamente por no declarar comando. `resolveTestCommand` recibe el texto de la línea siguiente y lo juzga contra la allowlist. Si esa línea empieza por `pnpm` (por ejemplo un `Files to touch:` que liste un script, o una frase de la descripción), el cierre puede intentar ejecutar algo que nadie declaró; si no, la tarea se bloquea con un motivo que no nombra la causa real, que es una línea en blanco.

NO ES DESPACHABLE. `scripts/backlog/` está en `FORBIDDEN_PATHS` (`close.ts`) en los dos carriles: un worker no puede editar la maquinaria que lo juzga. Sesión interactiva.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/task-view.ts
- scripts/backlog/task-view.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una línea `Test command:` con el valor vacío o de solo espacios se lee como comando no declarado, nunca como la línea siguiente
- [x] #2 El guard 1 bloquea esa tarea nombrando la línea `Test command:` que falta, no un comando que nadie escribió
- [x] #3 Un `Test command:` normal sigue leyéndose igual: la suite existente pasa sin tocar ninguna expectativa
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
2026-09-11 lote task/T-34: AC1 task-view.ts headerValueLine -> [^\S\n]* y valor vacio = null (test 'reads an empty Test command value as undeclared'); AC2 guard 1 bloquea con missing-test-command y el aviso cubre 'o la deja vacia' (guards.ts ~897); AC3 task-view.test.ts 62/62, test:backlog 1349/1349. Mismo defecto corregido en los 5 parsers hermanos (Status/Priority/Labels/Created/Updated). Prettier/barrels: no aplica a scripts/.

PR: https://github.com/avvale/aurora-catalyst/pull/154 (lote, rama task/T-34)
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-11 13:20
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
