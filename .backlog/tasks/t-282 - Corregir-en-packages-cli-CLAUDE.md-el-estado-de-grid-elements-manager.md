---
id: T-282
title: Corregir en packages/cli/CLAUDE.md el estado de grid-elements-manager
status: Done
assignee: []
created_date: '2026-10-16 16:22'
updated_date: '2026-10-16 17:02'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:cli'
dependencies: []
references:
  - T-275
priority: low
type: docs
ordinal: 154001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: packages/cli/CLAUDE.md:250 dice que `grid-elements-manager` está desactivado en codegen y que el dispatch salta el campo. Es falso: el generador lo emite (validación en `front.handler.ts:283`, parcial `grid-elements-manager.eta`, render en `__module_name__-detail.component.ts.eta:35` y `:463`). Una IA que lee ese fichero concluye que la rejilla hija hay que hacerla a mano.
Evidencia: el soporte existe desde `eed32678fd` (2026-04-30, SPEC-15); la línea entró en el monorepo ya desactualizada con `fbd501f826` (2026-07-29). En la sesión de T-275 (2026-10-16) la línea produjo una afirmación falsa al diseñar los perfiles de extracción.
Hecho cuando: la línea describe lo que hace hoy el generador con `grid-elements-manager`, medido contra el código.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/CLAUDE.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La entrada de grid-elements-manager en packages/cli/CLAUDE.md describe lo que el generador emite hoy (validación SPEC-15, requisito de front.embedSupport en el hijo, rejilla en el detalle en modo view, aviso en modo dialog), con file:line del generador como evidencia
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
PR #458. Evidencia: front.handler.ts:285/:624/:655/:663, cross-schema-resolver.ts:71, detail.component.ts.eta:35/:463, property-filters.ts:624. Tests CLI: 3662 passing. Prettier: la línea cambiada no tiene avisos (39 preexistentes).

## Registro de ejecución

- **Modo:** supervisada — tarea Minor de documentación con etiqueta mode:supervised
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #458
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-16 17:02
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
