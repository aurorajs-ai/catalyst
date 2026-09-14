---
id: T-82
title: >-
  Recalcular dTenants al emitir token y activar el aislamiento por tenant en
  partner-contact
status: Queued
assignee: []
created_date: '2026-09-14 10:16'
updated_date: '2026-09-14 21:56'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:iam'
milestone: m-2
dependencies:
  - T-65
references:
  - openspec/changes/add-tenant-scope-decorators/design.md
priority: high
type: feature
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: dTenants es la frontera de autorización de @TenantConstraint/@TenantPolicy, pero solo se escribe al crear o actualizar la cuenta. Cada business-partner crea un tenant hijo que no entra en el dTenants de ninguna cuenta, así que activar hasTenant deja a los administradores sin acceso.
Evidencia: pnpm db:query en T-65: 0 de 3 cuentas con businessPartnerPortal.partnerContact.create tenían el tenant de alguno de los 2 partners. El recálculo al emitir token existe solo para dPermissions (backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts, opción refreshPermissions). hasAddChildTenants es un flag transitorio del payload y no se persiste. T-65 revirtió la activación; su test de aislamiento pasó 14/14 activado en task/T-65, commit b2c6bc081.
Hecho cuando: dTenants se recalcula al emitir token igual que dPermissions, hasAddChildTenants se persiste, y partner-contact corre con hasTenant: true con su test de aislamiento en verde.

Test command: pnpm --filter aurora-back test

Files to touch:
- cliter/iam/account.aurora.yaml
- backend/src/@app/iam/account/
- backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts
- backend/src/@app/o-auth/flows/application/create-token/
- cliter/business-partner-portal/partner-contact.aurora.yaml
- backend/src/@app/business-partner-portal/shared/services/
- backend/test/acceptance/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 hasAddChildTenants se persiste en IamAccount (YAML y migración) y create y update lo guardan
- [ ] #2 La emisión de token (password, refresh y authorization-code) recalcula dTenants desde los tenants directos de la cuenta más sus descendientes actuales si hasAddChildTenants; persiste solo si cambia y es tolerante a fallos, igual que dPermissions
- [ ] #3 Un test demuestra que una cuenta con hasAddChildTenants ve un tenant hijo creado después de su último guardado tras emitir un token nuevo, y que una cuenta sin el flag no lo ve
- [ ] #4 partner-contact vuelve a hasTenant: true y el test de aislamiento recuperado de task/T-65 (commit b2c6bc081) pasa, incluidos los casos de businessPartnerId ajeno en create y update
- [ ] #5 Se reincorpora la guarda de provisión que compara el tenant del partner con dTenants, y un test demuestra que un administrador crea un contacto en un partner creado después de su login previo tras renovar el token
- [ ] #6 Un update de partner-contact rechaza cambiar businessPartnerId a un partner fuera del alcance del llamante (hoy re-cuelga el contacto bajo otro tenant y el borrado de ese partner desaprovisiona la cuenta ajena)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
