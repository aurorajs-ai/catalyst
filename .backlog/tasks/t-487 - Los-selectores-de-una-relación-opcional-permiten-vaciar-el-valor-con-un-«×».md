---
id: T-487
title: Los selectores de una relación opcional permiten vaciar el valor con un «×»
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-10T23:39:50Z'
updated_date: '2026-12-11T08:15:42Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:aurora
milestone: m-11
dependencies:
  - T-480
references:
  - T-480
  - >-
    frontend/src/@aurora/components/grid-select-element/grid-select-element.component.ts
  - frontend/libs/ui/combobox/src/lib/hlm-combobox-input.ts
priority: medium
type: enhancement
ordinal: 360001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en un formulario generado, una relación opcional (`nullable` distinto de `false`) con widget `select`, `search-select` o `async-search-select` no se puede vaciar cuando ya tiene valor.

Evidencia (medido en T-480, 2026-12-11): `select.eta` no tiene «×» ni opción vacía, y Spartan `hlm-select` no tiene botón de limpiar. `au-search-select` acepta `showClear`, pero ningún partial generado lo enlaza, salvo `grid-select-element.eta`. `au-async-search-select` no tiene `showClear`.

Hecho cuando: los tres widgets muestran el «×» en una relación opcional con valor, con el mismo hueco final, el mismo color y el mismo efecto al pasar el ratón que el combobox de Spartan y `grid-select-element` (T-480). El helm de Spartan (`frontend/libs/ui/`) no se modifica.

Test command: pnpm --filter aurora-front test --include=src/@aurora/components/**/*search-select*.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/components/search-select/
- frontend/src/@aurora/components/async-search-select/
- packages/cli/src/templates/codegen/partials/relationships/select.eta
- packages/cli/src/templates/codegen/partials/relationships/search-select.eta
- packages/cli/src/templates/codegen/partials/relationships/async-search-select.eta
- packages/cli/test/codegen/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una relación opcional con widget `select` muestra el «×» cuando tiene valor; al pulsarlo, el campo queda en `null` (con test)
- [ ] #2 Una relación opcional con widget `search-select` muestra el «×» (el partial enlaza `showClear`), y una obligatoria no (con test del partial)
- [ ] #3 `au-async-search-select` acepta `showClear` y vacía el valor a `null`; su partial lo enlaza solo en una relación opcional (con test)
- [ ] #4 El «×» de los tres widgets comparte el hueco final, el color y el efecto al pasar el ratón del combobox de Spartan; comprobado en el navegador
- [ ] #5 El helm de Spartan (`frontend/libs/ui/`) no cambia; si el «×» de `select` necesita un componente nuevo de Aurora, se aprueba antes como artefacto nuevo
- [ ] #6 Procesos y reglas de negocio de `aurora` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
