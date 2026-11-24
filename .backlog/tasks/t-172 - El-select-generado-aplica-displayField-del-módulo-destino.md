---
id: T-172
title: El select generado aplica displayField del módulo destino
status: Done
assignee: []
created_date: '2026-09-18 22:45'
updated_date: '2026-09-19 08:32'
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
- blueprint/production-planning/product.aurora.yaml
- frontend/src/app/domains/admin/apps/production-planning/production-order-header/
- .claude/skills/catalyst-schema/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 select.eta y multiple-select.eta emiten la etiqueta de cada opción con la plantilla de front.displayField del módulo destino; sin declaración, el resultado sigue siendo name
- [x] #2 El valor elegido en el disparador muestra el mismo texto que la opción de la lista
- [x] #3 Un test del CLI falla si el parcial vuelve a emitir option.name con un displayField declarado
- [x] #4 product.aurora.yaml declara displayField '{name} ({reference})' y el desplegable de productos de production-order-header muestra nombre (referencia)
- [x] #5 La skill catalyst-schema documenta que select y multiple-select aplican displayField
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
Evidencia de los criterios (commit 3c8a5bffa):
- AC1: select.eta y multiple-select.eta resuelven la plantilla con getTargetDisplayFieldTemplate y emiten una interpolación estática; con el valor por defecto la salida es la misma que antes. Test select-display-field-template.test.ts, 7 casos en verde.
- AC2: el disparador usa itemLabelOf con la misma plantilla, en el formulario y en el formulario embed. Un test comprueba las dos salidas con el mismo fixture.
- AC3: el test falla al restaurar option.name; rojo observado con 4 casos antes de la corrección.
- AC4: product.aurora.yaml declara la plantilla de nombre y referencia; production-order-header-form.component.ts emite option.name y option.reference. No hay comprobación en navegador.
- AC5: front-presentation.md y SKILL.md de catalyst-schema documentan el comportamiento; espejo del packager regenerado.
Suite completa del CLI: 2972 en verde, 0 fallos. Lint del CLI: 0 errores. Specs del frontend del módulo: 38 en verde (medido por el sub-agente).
Riesgos aceptados sin incidente: la expresión regular del runtime no admite el signo de dólar en un identificador; un literal con dólar o acento grave en displayField rompería el fichero generado; un destino con displayField i18n embebido ya fallaba antes con select.

## Registro de ejecución

- **Modo:** supervisada — toca `.claude/skills/catalyst-schema/`, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #263
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-19 08:32
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
