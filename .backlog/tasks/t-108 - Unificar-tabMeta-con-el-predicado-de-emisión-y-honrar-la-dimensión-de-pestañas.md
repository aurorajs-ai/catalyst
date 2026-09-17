---
id: T-108
title: Unificar tabMeta con el predicado de emisión y honrar la dimensión de pestañas
status: In Progress
assignee: []
created_date: '2026-09-16 10:38'
updated_date: '2026-09-17 21:31'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
  - 'mode:supervised'
milestone: m-11
dependencies:
  - T-106
  - T-109
references:
  - T-102
priority: low
type: enhancement
ordinal: 92750
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en un formulario con pestañas, dos decisiones siguen sin usar el predicado único que T-102 introdujo. Una pestaña puede marcar error por un control que el usuario no ve, y un campo que no se pinta puede reactivar imports.

Evidencia: `tabMeta.fieldNames` mantiene su propia cadena de filtros en las dos plantillas — `__module_name__-form.component.ts.eta:41-47` y `__module_name__-form-embed.component.ts.eta:66-71`, que además omite el filtro de `grid-select-multiple-elements` que sí tiene la otra. Ninguna de las dos pregunta por una rama de renderizado, así que una propiedad `jsonb` con `widget.tab` alimenta `<tab>HasErrors()` y `findFirstTabWithErrors()`. Por otro lado, `emittedFormFields` se calcula sobre todos los campos, sin filtrar por pestaña, mientras que `form-body.eta` en el camino con pestañas solo emite los que declaran `widget.tab`: un campo sin pestaña no se pinta y sin embargo cuenta para las puertas de imports. Ambos son anteriores a T-102 y se dejaron fuera a propósito.

Hecho cuando: las dos decisiones consultan el mismo predicado que el cuerpo del formulario, y un test del generador cubre el camino con pestañas.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta
- packages/cli/src/generator/domain/property-filters.ts
- packages/cli/test/codegen/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 tabMeta.fieldNames solo nombra campos que el cuerpo del formulario emite, en las dos plantillas
- [ ] #2 La plantilla embed aplica los mismos filtros que la normal, sin omitir ninguno
- [ ] #3 En un formulario con pestanas, un campo sin widget.tab no activa ninguna puerta de imports
- [ ] #4 Un test del generador cubre el camino con pestanas y falla si cualquiera de las tres cosas se rompe
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
