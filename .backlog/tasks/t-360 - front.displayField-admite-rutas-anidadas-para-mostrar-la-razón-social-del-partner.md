---
id: T-360
title: >-
  front.displayField admite rutas anidadas para mostrar la razón social del
  partner
status: To Do
assignee: []
created_date: '2026-11-03T22:54:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-11
dependencies: []
references:
  - T-341
priority: medium
type: enhancement
ordinal: 231001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el selector de partner en el documento de proveedor (y en el método de pago del partner) muestra solo el NIF. El partner no tiene campo `name`: su razón social vive en el tenant de IAM (`tenant.name`, BR-BPP-001), y la plantilla de `front.displayField` solo acepta campos planos del agregado, así que no se puede declarar.

Evidencia: `blueprint/business-partner-portal/business-partner.aurora.yaml:12` declara `displayField: tin` desde c00471abf. El patrón `\{(\w+)\}` de `expand-display-field-template.ts:26` y `PLACEHOLDER_GLOBAL_RE` de `display-field.ts` ignoran `{tenant.name}`. Medido en IAG7 (T-341): el usuario no reconoce al proveedor por el NIF.

Hecho cuando: `front.displayField` acepta rutas con punto hacia una relación ya cargada, y el selector de partner muestra «Razón social (NIF)».

Test command: pnpm --dir packages/cli test src/generator/domain/display-field

Files to touch:
- packages/cli/src/generator/domain/display-field.ts
- packages/cli/src/templates/frontend/application/src/@aurora/lib/expand-display-field-template.ts
- packages/cli/src/templates/codegen/partials/relationships/
- frontend/src/@aurora/lib/expand-display-field-template.ts
- blueprint/business-partner-portal/business-partner.aurora.yaml
- frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-form.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/partner-payment-method/features/partner-payment-method-form.component.ts
- .claude/skills/catalyst-schema/front-presentation.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un placeholder con punto (p. ej. {tenant.name}) se sustituye por el valor anidado; un tramo nulo produce cadena vacía
- [ ] #2 Los placeholders planos existentes ({code} - {name}) siguen funcionando igual, con test que lo prueba
- [ ] #3 Los widgets select, multiple-select y la familia search-select generan la etiqueta con la ruta anidada
- [ ] #4 business-partner.aurora.yaml declara displayField '{tenant.name} ({tin})' y los dos formularios regenerados muestran la razón social
- [ ] #5 front-presentation.md documenta la sintaxis con punto y su requisito: la relación debe venir en la consulta de opciones
- [ ] #6 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
