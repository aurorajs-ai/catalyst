---
id: T-236
title: >-
  El e2e de la máquina de estados de facturas de compra obtiene su token con el
  fixture compartido
status: In Progress
assignee: []
created_date: '2026-10-02 12:01'
updated_date: '2026-10-02 12:01'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
dependencies: []
priority: medium
type: bug
ordinal: 107001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: backend/test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts falla en main en su beforeAll con '"jwtid" must be a string', así que sus 8 tests se omiten. El spec firma su token con jwtSigner.signAccess({ aci }) (línea ~187), el claim set anterior.

Evidencia: medido 2026-10-02. El spec nació en 5438cb507 (2026-10-01) en paralelo a e0090f0fd (mismo día), que cambió IJwtSigner.signAccess a { sub, jti, clientId } y exige una fila persistida del access token (el guard la lee en cada petición). Otros 15 e2e obtienen su token con backend/test/acceptance/authentication/authentication-access-token.fixture.ts, que crea la fila y firma el claim set completo.

Test command: pnpm --filter aurora-back test:e2e test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts

Files to touch:
- backend/test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El spec obtiene su token con el fixture compartido authentication-access-token.fixture.ts y ya no llama a signAccess directamente
- [ ] #2 Los 8 tests del spec se ejecutan y pasan contra la BD de desarrollo
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
