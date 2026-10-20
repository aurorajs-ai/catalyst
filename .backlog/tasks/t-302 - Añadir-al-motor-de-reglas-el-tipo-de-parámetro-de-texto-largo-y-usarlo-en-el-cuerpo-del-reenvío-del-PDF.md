---
id: T-302
title: >-
  Añadir al motor de reglas el tipo de parámetro de texto largo y usarlo en el
  cuerpo del reenvío del PDF
status: In Progress
assignee: []
created_date: '2026-10-20 17:27'
updated_date: '2026-10-20 17:56'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:automation'
milestone: m-17
dependencies:
  - T-257
priority: medium
type: feature
ordinal: 173001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el editor de reglas presenta todo parámetro TEXT con un input de una línea, así que el cuerpo del correo de FORWARD_PDF (T-257) no puede tener saltos de línea: saludo, párrafo y firma llegan en una sola línea.
Evidencia: rules-engine-definition-cell.component.ts:123-124 (@case TEXT → <input hlmInput>); body es el único parámetro de acción que necesita varias líneas (medido 2026-10-20). Cambiar TEXT a textarea alteraría también los valores de las condiciones de texto.
Hecho cuando: una regla FORWARD_PDF guarda un cuerpo de varias líneas desde el editor y el correo sale con esos saltos de línea.

Test command: pnpm --filter aurora-back test automation-rules-engine

Files to touch:
- backend/src/@app/automation/shared/functions/
- backend/src/@bridges/automation/rules-engine/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-pdf-forwarder.service.ts
- frontend/src/app/domains/admin/apps/automation/rules-engine-definition/
- backend/.claude/skills/catalyst-automation/SKILL.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El motor declara un tipo de parámetro de texto de varias líneas, validado en el backend como texto, y el editor de reglas lo presenta con un textarea que conserva los saltos de línea
- [ ] #2 El tipo TEXT y los valores de las condiciones de texto siguen con su control de una línea
- [ ] #3 El parámetro body de FORWARD_PDF usa el tipo nuevo y el correo conserva los saltos de línea del texto de la regla, con tests que lo prueban
- [ ] #4 backend/.claude/skills/catalyst-automation/SKILL.md documenta el tipo nuevo y el registro de skills queda regenerado
- [ ] #5 El tipo nuevo pasa por la Architectural Artifact Gate y tiene el consentimiento explícito del propietario antes de crearlo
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
created: 2026-10-20 17:56
---
Architectural Artifact Gate: el propietario dio su consentimiento explícito (2026-10-20) para el tipo de parámetro MULTILINE_TEXT (forma A: valor nuevo de AutomationRulesEngineParameterType, no una marca sobre TEXT). Nombre elegido por la propiedad que lo separa de TEXT (saltos de línea), no por la longitud: TEXT ya no tiene límite.
---
<!-- COMMENTS:END -->
