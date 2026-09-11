---
id: T-36
title: >-
  El Test command declarado es código arbitrario que el cierre ejecuta en el
  slot
status: To Do
assignee: []
created_date: '2026-09-09 18:02'
updated_date: '2026-09-11 11:43'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-31
priority: medium
type: enhancement
ordinal: 42000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El allowlist de `resolveTestCommand` (`guards.ts`) acota la FORMA de la línea declarada (`pnpm [--filter <pkg> | --dir <ruta>] [run] <test|cli:test|test:*> [args…]`, sin metacaracteres de shell) pero no lo que el script nombrado HACE. Un `Test command:` comprometido o mal intencionado sigue siendo código arbitrario que el cierre ejecuta dentro del slot con los privilegios del despachador (design.md de split-dispatcher-forbidden-paths, Risks). Este agujero existe hoy en TODAS las tareas despachadas, en ambos lanes, y T-31 lo deja exactamente igual a propósito — es el mayor agujero restante en el aislamiento del slot.

Requiere explorar el diseño antes de implementar: qué acota razonablemente un script de test sin dejar de ser útil (¿allowlist de scripts nombrados en package.json? ¿un sandbox del proceso? ¿firmar los scripts permitidos?). El alcance exacto de ficheros y el Test command de esta propia tarea se definen en esa fase — no se fuerzan aquí.
<!-- SECTION:DESCRIPTION:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-09-11: DESCARTADA en la revision del bucle de tareas del harness. Riesgo teorico: el script que nombra Test command vive en el repo y pasa por PR; un atacante con control de package.json ya tiene el repo. Queda como riesgo aceptado en scripts/backlog/README.md. No re-proponer sin un incidente real.
<!-- SECTION:NOTES:END -->
