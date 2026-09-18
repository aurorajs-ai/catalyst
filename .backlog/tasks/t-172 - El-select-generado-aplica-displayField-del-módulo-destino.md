---
id: T-172
title: El select generado aplica displayField del módulo destino
status: In Progress
assignee: []
created_date: '2026-09-18 22:45'
updated_date: '2026-09-18 22:45'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-11
dependencies: []
priority: medium
type: bug
ordinal: 50001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el widget `select` del formulario generado muestra siempre `option.name` e ignora `front.displayField` del módulo destino. El desplegable de productos de production-order-header debe mostrar `nombre (referencia)` y no puede declararlo.

Evidencia: `packages/cli/src/templates/codegen/partials/relationships/select.eta` y `multiple-select.eta` tienen `option.name` fijo; `search-select.eta` sí aplica `getTargetDisplayFieldTemplate`. `itemLabelOf` solo admite un campo, no una plantilla.

Hecho cuando: `select` y `multiple-select` aplican la plantilla de `displayField` en la lista y en el valor elegido, y el desplegable de productos muestra `nombre (referencia)`.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/partials/relationships/select.eta
- packages/cli/src/templates/codegen/partials/relationships/multiple-select.eta
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta
- packages/cli/src/templates/frontend/application/src/@aurora/lib/item-label-of.ts
- packages/cli/test/
- frontend/src/@aurora/lib/item-label-of.ts
- cliter/production-planning/product.aurora.yaml
- frontend/src/app/domains/admin/apps/production-planning/production-order-header/
- .claude/skills/catalyst-schema/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 select.eta y multiple-select.eta emiten la etiqueta de cada opción con la plantilla de front.displayField del módulo destino; sin declaración, el resultado sigue siendo name
- [ ] #2 El valor elegido en el disparador muestra el mismo texto que la opción de la lista
- [ ] #3 Un test del CLI falla si el parcial vuelve a emitir option.name con un displayField declarado
- [ ] #4 product.aurora.yaml declara displayField '{name} ({reference})' y el desplegable de productos de production-order-header muestra nombre (referencia)
- [ ] #5 La skill catalyst-schema documenta que select y multiple-select aplican displayField
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
