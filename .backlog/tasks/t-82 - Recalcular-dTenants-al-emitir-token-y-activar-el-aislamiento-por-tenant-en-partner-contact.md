---
id: T-82
title: >-
  Recalcular dTenants al emitir token y activar el aislamiento por tenant en
  partner-contact
status: In Progress
assignee: []
created_date: '2026-09-14 10:16'
updated_date: '2026-09-14 22:01'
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

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Vía SDD (path:sdd). El cambio referenciado (add-tenant-scope-decorators) está ARCHIVADO el 2026-09-14, así que no hay tasks.md que aplicar: T-82 abre una propuesta OpenSpec nueva que ejecuta el seguimiento que su D11 dejó escrito.

Fases previstas:
1. Investigación de base: forma del adaptador iam-account-loader (opción refreshPermissions), rutas de emisión de token por grant type, estado de dTenants/hasAddChildTenants en YAML y Drizzle, y recuperación del test de aislamiento y de la guarda de provisión del commit b2c6bc081.
2. /opsx:propose — cambio nuevo con proposal, design, delta spec y tasks.
3. /opsx:apply en modo Automático, con TDD activo (tier:complex).
   3.1 Persistir hasAddChildTenants en cliter/iam/account.aurora.yaml + migración Drizzle; create y update lo guardan (AC1).
   3.2 Recalcular dTenants al emitir token, junto a dPermissions: tenants directos + descendientes si hasAddChildTenants; persistir solo si cambia; tolerante a fallos (AC2) + test (AC3).
   3.3 Regenerar iam/account y partner-contact con el CLI ya compilado en este slot; reconciliar los .origin siguiendo D10, incluido re-apuntar las #region customizations de los tres handlers al parámetro posicional account (handlerMeta.currentAccount deja de poblarse).
   3.4 Volver partner-contact a hasTenant: true y restaurar partner-contact-tenant-scoping.e2e-spec.ts desde b2c6bc081 (AC4).
   3.5 Reincorporar assertPartnerTenantInCallerScope + test de partner creado tras el login previo (AC5).
   3.6 Rechazar el cambio de businessPartnerId a un partner fuera del alcance en update (AC6).
4. Puertas: /security-review (el diff toca iam/, o-auth/ y la frontera de autorización) y judgment-day (tier:complex), ambas en contexto fresco.

Reglas de harness aplicables: HR-CODEGEN-001 (reconciliar .origin, nunca módulo paralelo), HR-PERSISTENCE-001 (Obj.diffAtomic en el update), HR-BRIDGES-001/002 (el loader vive en @bridges), HR-BARRELS-004.
Reglas de negocio en juego: BR-BPP-003 (ciclo de vida de la cuenta; el tenantId se fuerza desde el partner padre — origen del defecto del AC6) y BR-BPP-004 (unicidad del principal).
<!-- SECTION:PLAN:END -->
