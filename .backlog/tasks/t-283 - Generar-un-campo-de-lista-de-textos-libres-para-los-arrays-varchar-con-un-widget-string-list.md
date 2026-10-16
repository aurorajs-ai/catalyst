---
id: T-283
title: >-
  Generar un campo de lista de textos libres para los arrays varchar con un
  widget string-list
status: To Do
assignee: []
created_date: '2026-10-16 17:34'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-15
dependencies: []
references:
  - T-275
priority: high
type: feature
ordinal: 155001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el YAML declara arrays de varchar (16 propiedades en cliter/) pero el formulario generado no los pinta (`packages/cli/src/generator/domain/property-filters.ts:600` solo admite arrays de enum). T-275 necesita editar `admittedValues` en tres formularios generados.
Evidencia: el control ya existe en `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-string-list-input.component.ts` (160 líneas, con test), pero vive en automation, usa values/valuesChange y valida emails. Precedente de forma: `color-picker` (componente @aurora con model, parcial `color-picker-field.eta`, valor en `WidgetType`, enum del JSON Schema). Consentimiento del propietario a la puerta de artefactos arquitectónicos en la sesión de T-275 (2026-10-16).
Hecho cuando: un `widget.type: string-list` sobre un array varchar genera un campo editable con un componente `au-string-list-input` de @aurora, extraído del de automation, que pasa a usarlo.
Fuera del monorepo: añadir `string-list` al enum de `widget.type` en `aurora-json-schema/aurora-2.0.json` (commit propio en ese repositorio).

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/
- packages/cli/test/
- frontend/src/@aurora/components/
- frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/
- .claude/skills/catalyst-schema/front-presentation.md
- openspec/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe `au-string-list-input` en @aurora con `model<string[]>` (cumple FormValueControl), stories y test; su usabilidad sigue el diseño acordado con el propietario
- [ ] #2 El componente de automation desaparece y automation usa `au-string-list-input`, con la validación de email como validador opcional, sin cambio de comportamiento y con sus tests en verde
- [ ] #3 `widget.type: string-list` sobre `type: array` con `arrayOptions.type: varchar` genera el campo en el formulario; sobre cualquier otro tipo la generación falla antes de escribir ficheros, con tests del generador
- [ ] #4 La tabla de widgets de catalyst-schema documenta cuándo usar string-list (texto libre) frente a un select (opciones dadas), y la spec frontend-module-generator recoge el escenario
- [ ] #5 El enum de widget.type de aurora-json-schema incluye string-list
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
