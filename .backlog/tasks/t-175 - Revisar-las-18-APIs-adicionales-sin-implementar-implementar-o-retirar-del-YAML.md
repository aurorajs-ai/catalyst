---
id: T-175
title: >-
  Revisar las 18 APIs adicionales sin implementar: implementar o retirar del
  YAML
status: In Progress
assignee: []
created_date: '2026-09-20 14:54'
updated_date: '2026-09-20 21:12'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:iam'
dependencies: []
references:
  - T-174
priority: medium
type: spike
ordinal: 52001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: 18 handlers de additionalApis declaradas en el YAML siguen como andamio, con el cuerpo "TODO: implement business logic" y una respuesta vacía. Entre ellas hay flujos de cuenta de iam: forgot-password, reset-password, check-password-me y update-me. El lint del backend falla por sus 59 parámetros sin usar (no-unused-vars es error), así que una variable muerta nueva queda enterrada entre ellos.
Evidencia: pnpm back:lint sale con código 1 y 59 errores, el 100 % dentro de esos 18 ficheros (medido en T-174, 2026-09-20). Reparto: 9 en business-partner-portal (partner-contact x5, supplier-document x4), 8 en iam (account x3, role x1, tenant x2, user x2), 1 en common (country/administrative-areas).
Hecho cuando: cada una de las 18 APIs está implementada o retirada de su YAML, y pnpm back:lint sale con código 0.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@app/business-partner-portal/partner-contact/application/
- backend/src/@app/business-partner-portal/supplier-document/application/
- backend/src/@app/iam/account/application/
- backend/src/@app/iam/role/application/
- backend/src/@app/iam/tenant/application/
- backend/src/@app/iam/user/application/
- backend/src/@app/common/country/application/
- cliter/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe una decisión escrita para cada una de las 18 APIs: implementar o retirar del YAML
- [ ] #2 Los cuatro flujos de cuenta de iam (forgot-password, reset-password, check-password-me, update-me) no devuelven una respuesta vacía a un cliente
- [ ] #3 Ningún handler del backend conserva el cuerpo TODO: implement business logic
- [ ] #4 pnpm back:lint sale con código 0
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
