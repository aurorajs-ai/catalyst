---
id: T-258
title: >-
  Hacer que excludedOperations retire los endpoints by-id y el DTO de create en
  el backend
status: To Do
assignee: []
created_date: '2026-10-11 19:15'
updated_date: '2026-10-17 23:57'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-12
dependencies:
  - T-154
references:
  - T-154
priority: medium
type: bug
ordinal: 128001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: excludedOperations con updateById o deleteById solo retira el frontend; el backend sigue generando su controlador y su resolver. La entrada create tampoco retira su DTO. El YAML declara una cosa y el código generado hace otra (regla de oro 1).
Evidencia: OPERATIONS_PATTERN_PATHS en packages/cli/src/generator/utils/path-allowed.ts no tiene entradas updateById ni deleteById (el comentario de la línea 132 lo admite). Medido 2026-10-11 en T-154: 21 YAML de blueprint/ declaran updateById/deleteById sin capas y 23 cubren el hueco a mano con excludedFiles (precedente blueprint/automation/rules-engine-rule.aurora.yaml:132-154).
Hecho cuando: una exclusión de updateById, deleteById o create retira del backend exactamente las capas que declara, sin excludedFiles de apoyo.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/utils/path-allowed.ts
- packages/cli/test/generator/utils/path-allowed.test.ts
- blueprint/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 OPERATIONS_PATTERN_PATHS tiene entradas updateById y deleteById con sus ficheros de @api y de @app, y excluirlas con capas retira solo las capas declaradas
- [ ] #2 La entrada create incluye su DTO de @api, que se retira con la capa api
- [ ] #3 Antes de cambiar el significado de una exclusión sin capas se mide quién consume los servicios de @app de los 21 YAML afectados, y los que los necesitan pasan a la forma con capas
- [ ] #4 Las entradas de excludedFiles que solo cubrían este hueco se retiran de los YAML y la regeneración no deja ficheros .origin sin reconciliar
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Integrada en T-287 (cambio OpenSpec retire-unconsumed-auth-api), decidido con el propietario el 2026-10-18: este cambio amplía la misma tabla OPERATIONS_PATTERN_PATHS y necesita las entradas updateById/deleteById. Se archiva cuando T-287 llegue a main.
<!-- SECTION:NOTES:END -->
