---
id: T-302
title: >-
  Añadir al motor de reglas el tipo de parámetro de texto largo y usarlo en el
  cuerpo del reenvío del PDF
status: Done
assignee: []
created_date: '2026-10-20 17:27'
updated_date: '2026-10-20 19:47'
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
- [x] #1 El motor declara un tipo de parámetro de texto de varias líneas, validado en el backend como texto, y el editor de reglas lo presenta con un textarea que conserva los saltos de línea
- [x] #2 El tipo TEXT y los valores de las condiciones de texto siguen con su control de una línea
- [x] #3 El parámetro body de FORWARD_PDF usa el tipo nuevo y el correo conserva los saltos de línea del texto de la regla, con tests que lo prueban
- [x] #4 backend/.claude/skills/catalyst-automation/SKILL.md documenta el tipo nuevo y el registro de skills queda regenerado
- [x] #5 El tipo nuevo pasa por la Architectural Artifact Gate y tiene el consentimiento explícito del propietario antes de crearlo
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
## Registro de ejecución

- **Modo:** supervisada — tier:complex con path:sdd y mode:supervised; tipo nuevo en un puerto público con consentimiento del propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #501
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 17:56
---
Architectural Artifact Gate: el propietario dio su consentimiento explícito (2026-10-20) para el tipo de parámetro MULTILINE_TEXT (forma A: valor nuevo de AutomationRulesEngineParameterType, no una marca sobre TEXT). Nombre elegido por la propiedad que lo separa de TEXT (saltos de línea), no por la longitud: TEXT ya no tiene límite.
---

created: 2026-10-20 18:18
---
Evidencia de los criterios (PR #501, commit 53d440256):
- #1: MULTILINE_TEXT en AutomationRulesEngineParameterType y PARAMETER_TYPES (validator.ts:22-29); el guardado lo valida como cadena (definition-validation.function.ts:353); el editor usa hlmTextarea (rules-engine-definition-cell.component.ts:137-148). Tests: validator.spec «accepts an optional MULTILINE_TEXT parameter…», definition-validation.spec «requires a MULTILINE_TEXT parameter to be a string», cell.component.spec «should edit a MULTILINE_TEXT parameter in a textarea that keeps the line breaks».
- #2: TEXT y las condiciones siguen con input; test cell.component.spec «should keep a TEXT parameter of the same action in a single-line input». Un campo MULTILINE_TEXT falla el arranque (validator.spec).
- #3: body de FORWARD_PDF = MULTILINE_TEXT (registration.ts:222); tests registration.spec «keeps the inner line breaks of the body and trims only its edges» y pdf-forwarder.spec «sends a body with line breaks as plain text, unchanged». Probado en el navegador: guardado y reabierto con los mismos saltos de línea.
- #4: catalyst-automation/SKILL.md documenta el tipo; el registro de skills no cambia porque el frontmatter no cambió (42 SKILL.md, 42 filas).
- #5: consentimiento del propietario registrado en el comentario anterior.
- DoD: tests acotados en verde; hr:lint-barrels sin violaciones en los ficheros del commit; Prettier sin cambios; judgment-day con dos jueces, cero hallazgos; PR #501 abierta a main.
---

created: 2026-10-20 19:47
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
