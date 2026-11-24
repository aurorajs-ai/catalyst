---
id: T-308
title: >-
  Los campos de contexto del diccionario y de los perfiles de extracción
  explican qué escribir en cada uno
status: Done
assignee: []
created_date: '2026-10-21 16:19'
updated_date: '2026-10-21 20:41'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
documentation:
  - blueprint/business-partner-portal/CONTEXT.md
priority: medium
type: enhancement
ordinal: 179001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El diccionario de extracción y los tres niveles del perfil (plantilla global, sociedad y proveedor) tienen un campo `context` de texto libre, y el paso 2 envía los dos textos al modelo por separado (`Dictionary context` y `Profile context`). Nada en el formulario dice qué va en cada uno, así que nada impide escribir instrucciones de extracción en el diccionario o repetir la definición en el perfil. El propietario fija la frontera: el diccionario define el contenido del campo, y el perfil da instrucciones adicionales para ayudar en la extracción. Se expresa con `widget.hint` en el YAML.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/**/*extraction*.spec.ts --watch=false

Files to touch:
- blueprint/business-partner-portal/extraction-field.aurora.yaml
- blueprint/business-partner-portal/extraction-template-field.aurora.yaml
- blueprint/business-partner-portal/legal-entity-extraction-field.aurora.yaml
- blueprint/business-partner-portal/partner-extraction-field.aurora.yaml
- frontend/src/app/domains/admin/apps/business-partner-portal/extraction-field/
- frontend/src/app/domains/admin/apps/business-partner-portal/extraction-template-field/
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity-extraction-field/
- frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/
- frontend/public/i18n/business-partner-portal/en.json
- frontend/public/i18n/business-partner-portal/es.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El campo context del formulario del diccionario muestra un hint con el texto «Definición del contenido del campo» en español
- [x] #2 El campo context de los formularios de la plantilla global, de la sociedad y del proveedor muestra un hint con el texto «Instrucciones adicionales para ayudar en la extracción» en español
- [x] #3 Los cuatro hints tienen su traducción en inglés en en.json
- [x] #4 El hint se declara con widget.hint en los cuatro YAML y el código del formulario sale de catalyst generate, sin edición a mano del hint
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
Evidencia de los criterios (commit 05c4fb6e6):
- #1: es.json, scope extraction-field, ContextHint = «Definición del contenido del campo.»; extraction-field-form.component.ts muestra el icono con [hlmTooltip] junto a la etiqueta Context.
- #2: ContextHint = «Instrucciones adicionales para ayudar en la extracción.» en extraction-template-field, legal-entity-extraction-field y partner-extraction-field; el hint aparece en los 4 formularios de esos niveles (form y form-embed de sociedad y proveedor).
- #3: en.json lleva los cuatro ContextHint con el texto del YAML.
- #4: widget.hint en los 4 YAML; los formularios salen de catalyst generate front module --force; los form-embed se conciliaron a mano conservando la región AI customizations (efecto de precarga).
- tsc -p tsconfig.app.json sin errores; pnpm --filter aurora-front test (extraction): 2 ficheros, 13 tests en verde.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #513
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-21 20:41
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
