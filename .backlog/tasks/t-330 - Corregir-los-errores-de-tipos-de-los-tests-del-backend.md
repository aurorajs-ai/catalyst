---
id: T-330
title: Corregir los errores de tipos de los tests del backend
status: In Progress
assignee: []
created_date: '2026-10-29T07:55:00Z'
updated_date: '2026-10-29T08:25:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:backend
dependencies: []
references:
  - T-324
priority: low
type: chore
ordinal: 202001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `tsc --noEmit -p backend/tsconfig.json` da 55 errores, todos en ficheros de test. El build (`tsconfig.build.json`) da 0 y Vitest no comprueba tipos, así que los tests pasan, pero el editor marca esos ficheros en rojo y los tipos de sus fixtures y mocks ya no coinciden con el código real.
Evidencia: medido el 2026-10-29 en la rama task/T-324 (el mismo número que main, medido en T-328). 38 errores TS2307 `Cannot find module 'supertest/types'` en los e2e; 17 errores en 8 specs unitarios: fixtures sin `isTab` (tools/custom-field-group), `useFactory` sobre `Provider` sin estrechar, número de argumentos distinto de la firma, tipo de mock de `redirect` y la propiedad `address` que ya no existe en `TokenIdentity`.
Hecho cuando: `tsc --noEmit -p backend/tsconfig.json` termina sin errores y las suites unitaria y e2e siguen en verde.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/test/
- backend/src/@api/o-auth/flows/controllers/o-auth-authorize.controller.spec.ts
- backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.spec.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-sender-empty.service.spec.ts
- backend/src/@app/queue-manager/infrastructure/adapters/bull-board-queue-inspector.adapter.spec.ts
- backend/src/@app/tools/custom-field-group/application/create/tools-create-custom-field-group.handler.spec.ts
- backend/src/@app/tools/custom-field-group/application/create/tools-create-custom-field-groups.handler.spec.ts
- backend/src/@aurora/modules/authentication/infrastructure/factory/authentication-strategy.factory.spec.ts
- backend/src/@aurora/modules/mailbox/microsoft-365/microsoft-365-token-cache.spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 tsc --noEmit -p backend/tsconfig.json termina con 0 errores
- [ ] #2 Los e2e importan los tipos de supertest desde una ruta que existe en la versión instalada
- [ ] #3 Los fixtures y mocks de los 8 specs unitarios usan los tipos actuales, sin casts a any ni @ts-expect-error
- [ ] #4 pnpm --filter aurora-back test y la suite e2e siguen en verde
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
