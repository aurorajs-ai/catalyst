---
id: T-310
title: >-
  El diálogo de formulario generado pone el foco inicial en el primer campo
  editable
status: Done
assignee: []
created_date: '2026-10-22 11:01'
updated_date: '2026-10-22 11:52'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:aurora'
milestone: m-11
dependencies: []
priority: medium
type: bug
ordinal: 181001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Al abrir en modo edición el diálogo de un elemento del diccionario de extracción, el tooltip de ayuda del campo context aparece sin pasar el ratón. El diálogo de Spartan usa autoFocus 'first-tabbable': en edición, scope, origin y code están desactivados (createOnly), así que el primer elemento enfocable es el icono del widget.hint (tabindex 0), y el tooltip de Spartan se abre también con el foco. El icono debe seguir aceptando foco para el teclado; lo que se corrige es el foco inicial del diálogo, en la plantilla que lo genera (__module_name__-list.component.ts.eta), con un selector CSS de los controles activos y, si no hay ninguno, el foco en el contenedor del diálogo. Los 27 list components generados se actualizan editando el atributo, sin regenerar.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta
- packages/cli/test/codegen/frontend/
- frontend/src/app/domains/admin/apps/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La plantilla del list component emite en el hlm-dialog un autoFocus con un selector de los controles activos (input, textarea y triggers de select no desactivados), y un test del generador lo comprueba
- [x] #2 Los 27 list components generados con hlm-dialog llevan el mismo autoFocus
- [x] #3 Al abrir en edición el diálogo del diccionario de extracción, el foco cae en el textarea de context y el tooltip no se abre
- [x] #4 Al abrir un diálogo en modo alta, el foco cae en el primer campo editable del formulario
- [x] #5 El icono de ayuda sigue aceptando foco con el tabulador y abre su tooltip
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
Evidencia (commit 4e21e0b17):
- #1: __module_name__-list.component.ts.eta emite autoFocus="form :is(input:not([type=hidden]), textarea, select, button:not([role=tab])):enabled:not([tabindex='-1']), hlm-dialog-footer button:enabled"; test packages/cli/test/codegen/frontend/dialog-autofocus-emission.test.ts (rojo con la plantilla anterior, verde después). pnpm cli:test 4922 en verde; test:packager 363 en verde.
- #2: los 27 list components generados con hlm-dialog llevan la misma línea (47 apariciones contando espejo y goldens).
- #3: medido en localhost:4200, edición de originalSupplierInvoiceNumber: hoy el foco cae en span[role=button] y el tooltip se abre; el selector nuevo devuelve textarea#context.
- #4: medido en /iam/tag, alta: el selector devuelve input#name, el mismo campo que enfoca hoy first-tabbable.
- #5: field-hint.eta no cambia: el disparador conserva tabindex 0 y el tooltip se abre con foco de teclado.
- Sin coincidencia en el formulario, el selector cae en los botones del pie (Cancelar primero): CDK _focusByCssSelector no tiene vuelta al contenedor.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #516
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-22 11:52
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
