---
id: T-306
title: >-
  Los selectores múltiples no pierden lo seleccionado cuando cambian las
  opciones
status: In Progress
assignee: []
created_date: '2026-10-21 09:48'
updated_date: '2026-10-21 12:06'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:aurora'
milestone: m-11
dependencies: []
priority: high
type: bug
ordinal: 177001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los selectores múltiples de @aurora calculan lo seleccionado a partir de las opciones actuales y no recuerdan las etiquetas de lo ya elegido. Un valor que no está en las opciones no se pinta, y al añadir o quitar otro se borra del valor sin aviso. En el asíncrono pasa en cada búsqueda; en el síncrono, cuando hay más filas que el límite de opciones.

Evidencia: medido el 2026-10-21 con un test temporal sobre async-multiple-search-select: tras una búsqueda sin el valor elegido, selectedOptions queda [] y elegir otra opción deja el valor en ["c"] en vez de ["a","c"]. Caso real: formulario de cuentas con 4156 tenants y límite de 1000 opciones; una cuenta con 17 tenants directos muestra 1 (multiple-search-select.component.ts:104-107 y :126-128).

Hecho cuando: un valor seleccionado nunca desaparece del chip ni del valor por cambiar las opciones, y el contrato de generación (.eta) refleja cómo llegan las etiquetas de lo ya seleccionado. El diseño se decide en /opsx:explore; incluye un cambio del contrato de generación, que necesita consentimiento explícito.

Test command: pnpm --filter aurora-front test --include=src/@aurora/components/**/*multiple-search-select*.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/components/async-multiple-search-select/
- frontend/src/@aurora/components/multiple-search-select/
- packages/cli/src/templates/codegen/partials/relationships/async-multiple-search-select.eta
- packages/cli/src/templates/codegen/partials/relationships/multiple-search-select.eta
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un valor seleccionado sigue visible en el grupo «Opciones seleccionadas» y en el disparador aunque no esté en las opciones actuales (async y sync)
- [ ] #2 Añadir o quitar una opción conserva en el valor todos los ids ya seleccionados que no están en las opciones actuales
- [ ] #3 Las etiquetas de los valores iniciales llegan al componente por el mecanismo decidido en /opsx:explore
- [ ] #4 Las plantillas .eta de los dos selectores emiten ese mecanismo, con consentimiento explícito del cambio de contrato
- [ ] #5 Los tests del componente reproducen la medición del 2026-10-21 (búsqueda sin el valor elegido) y pasan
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
created: 2026-10-21 12:06
---
2026-10-21: CA #1 reformulado con el propietario en /opsx:explore. El diseño aprobado sigue al legacy (disparador con etiquetas separadas por comas y grupo «Opciones seleccionadas»), sin chips de Spartan. Change OpenSpec: multi-select-keeps-selected-options.
---
<!-- COMMENTS:END -->
