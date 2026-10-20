---
id: T-250
title: >-
  Declarar en el YAML una ayuda por campo y pintarla como tooltip en el
  formulario generado
status: In Progress
assignee: []
created_date: '2026-10-08 09:01'
updated_date: '2026-10-20 19:58'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-11
dependencies:
  - T-156
references:
  - T-156
  - packages/cli/src/templates/codegen/partials/form/field-label.eta
priority: medium
type: feature
ordinal: 120001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el YAML no puede declarar una ayuda para un campo. Un formulario con campos técnicos, como las fuentes de sap-pull-source (service, entitySet, expand, select), no explica qué es cada campo ni da un ejemplo. En T-156 los tooltips se escribieron a mano en el formulario generado, y la próxima regeneración obliga a conciliarlos en cada módulo.
Evidencia: ni el esquema del YAML ni las plantillas del generador tienen una propiedad de ayuda por campo (medido en T-156, 2026-10-08). Precedente manual: frontend/src/app/domains/admin/apps/sap-integration/sap-pull-source/.
Hecho cuando: un campo del YAML puede declarar una ayuda con texto y ejemplo, el formulario generado la muestra como un icono «i» con tooltip junto a la etiqueta, y un campo sin ayuda se genera igual que hoy.

Es un cambio del contrato del generador (Architectural Artifact Gate): la forma de la propiedad se decide en la sesión con el responsable.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/templates/codegen/partials/form/field-label.eta
- packages/cli/src/
- cliter/sap-integration/sap-pull-source.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un campo del YAML puede declarar una ayuda con un texto y un ejemplo, y el esquema del YAML la valida
- [ ] #2 El formulario generado muestra junto a la etiqueta un icono «i» con un tooltip de Spartan que contiene el texto y el ejemplo, traducibles por i18n
- [ ] #3 Un campo sin ayuda declarada se genera exactamente igual que hoy
- [ ] #4 Los tooltips escritos a mano en sap-pull-source pasan a declararse en su YAML y el formulario regenerado los conserva
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
