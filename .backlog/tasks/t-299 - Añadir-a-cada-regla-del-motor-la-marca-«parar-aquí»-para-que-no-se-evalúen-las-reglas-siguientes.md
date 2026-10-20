---
id: T-299
title: >-
  Añadir a cada regla del motor la marca «parar aquí» para que no se evalúen las
  reglas siguientes
status: In Progress
assignee: []
created_date: '2026-10-20 09:43'
updated_date: '2026-10-20 13:24'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:automation'
milestone: m-17
dependencies:
  - T-298
references:
  - T-277
priority: medium
type: feature
ordinal: 170001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el motor evalúa todas las reglas que se cumplen y no se para nunca. Si una regla manda la factura a revisión, las reglas siguientes (por ejemplo, el envío de correos) actúan igual, salvo que cada una repita una condición sobre STATE. Esa condición repartida es fácil de olvidar y el fallo es silencioso.
Evidencia: BR-AUTOMATION-RULES-ENGINE-001 (evaluación acumulativa); backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts. Decidido con el propietario el 2026-10-20 (exploración de T-277): marca por regla como la acción «Stop processing more rules» de Outlook. DecisionRules solo ofrece First Match por tabla, que cortaría también los correos de una factura válida.
Hecho cuando: una regla puede declarar «parar aquí»; si se cumple y sus acciones se ejecutan, el motor no evalúa ninguna regla posterior en esa evaluación, y el panel lo muestra.

Test command: pnpm --filter aurora-back test src/@app/automation/

Files to touch:
- cliter/automation/
- backend/src/@app/automation/
- backend/src/@bridges/automation/rules-engine/
- frontend/src/app/domains/admin/apps/automation/
- frontend/public/i18n/automation/en.json
- frontend/public/i18n/automation/es.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una regla declara la marca «parar aquí» (por defecto desactivada), guardada en su definición, con tests
- [ ] #2 Si una regla con la marca se cumple, el motor ejecuta sus acciones y no evalúa ninguna regla de prioridad posterior en esa evaluación; el resultado registra que la evaluación se paró y en qué regla, con tests
- [ ] #3 Una regla con la marca que no se cumple no detiene nada, con tests
- [ ] #4 El editor de la tabla de decisión permite activar la marca en cada regla y muestra qué reglas cortan la evaluación
- [ ] #5 Las reglas existentes dan el mismo resultado que antes, con tests
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
