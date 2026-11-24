---
id: T-313
title: La pantalla de transición muestra y filtra los estados de origen y destino
status: Done
assignee: []
created_date: '2026-10-22 21:01'
updated_date: '2026-10-22 21:54'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:automation'
milestone: m-17
dependencies: []
priority: medium
type: bug
ordinal: 188001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la pantalla automation/state-machine-transition/edit/:id no muestra de qué estado a qué estado va la transición, y la pantalla new no deja elegir máquina ni estados, así que no puede crear una transición válida.

Evidencia: blueprint/automation/state-machine-transition.aurora.yaml no declara widget en machineId, fromStateId ni toStateId; el formulario generado solo pinta isAutomatic.

Hecho cuando: el formulario muestra la máquina y los dos estados con search-select, y los selectores de estado solo ofrecen los estados de la máquina elegida.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/automation/state-machine-transition/**/*.spec.ts --watch=false

Files to touch:
- blueprint/automation/state-machine-transition.aurora.yaml
- frontend/src/app/domains/admin/apps/automation/state-machine-transition/
- frontend/src/assets/i18n/automation/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El YAML declara widget search-select en machineId, fromStateId y toStateId, y el módulo está regenerado
- [x] #2 En edit, el formulario muestra la máquina (bloqueada) y los estados de origen y destino
- [x] #3 Los selectores de origen y destino solo ofrecen los estados de la máquina elegida
- [x] #4 En new, al cambiar la máquina se vacían el origen y el destino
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
## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión interactiva con el usuario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #522
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-22 21:54
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
