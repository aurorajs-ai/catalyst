---
id: T-82
title: >-
  Recalcular dTenants al emitir token y activar el aislamiento por tenant en
  partner-contact
status: In Progress
assignee: []
created_date: '2026-09-14 10:16'
updated_date: '2026-09-14 22:05'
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Investigación de base, medida y no supuesta.

Punto único de enganche. Los tres grant types PASSWORD, REFRESH_TOKEN y AUTHORIZATION_CODE llaman al mismo puerto con la misma opción refreshPermissions true. Call sites: o-auth-create-token-password.service.ts:61, o-auth-create-token-refresh.service.ts:90 y o-auth-create-token-authorization-code.service.ts:108. No existe grant CLIENT_CREDENTIALS en este repo. Por tanto el recálculo de dTenants dentro de IamAccountLoaderAdapter.loadById alcanza los tres sin tocar los servicios ni el composite handler.

Patrón a replicar en iam-account-loader.adapter.ts: detección de cambio con Obj.diff, que es detección y no payload de update, así que HR-PERSISTENCE-001 no aplica; escritura solo si cambia; fail-soft por defecto y fail-closed en la variante strict. mapToAuthenticatedAccount lee hoy dTenants del snapshot almacenado, sin recálculo alguno.

Confirmado con evidencia: hasAddChildTenants no existe en cliter/iam/account.aurora.yaml ni como columna en iam-drizzle-account.schema.ts. Vive solo como campo transitorio del DTO y del input GraphQL, leído una vez en los handlers de create y update y descartado.

La expansión de descendientes está duplicada literalmente en iam-create-account.handler.ts:133-150 y en iam-update-account-by-id.handler.ts:160-180. El recorrido real es Obj.getNestedObjectsFromParentId, en packages/core-back/src/domain/shared/obj.ts:276. No existe servicio dedicado.

Recuperables del historial: el commit de reversión es beffb8686. La guarda assertPartnerTenantInCallerScope vive en b2c6bc081, en business-partner-portal-iam-provisioning.service.ts líneas 623-645. El e2e de aislamiento vive en b2c6bc081, en partner-contact-tenant-scoping.e2e-spec.ts, 651 líneas y 4 grupos describe. Ninguno de los dos está hoy en el árbol.

Desviación detectada en el comando de test declarado. backend/package.json fija rootDir src y limita roots a src y scripts, así que pnpm --filter aurora-back test no descubre backend/test/acceptance. Los criterios 3, 4, 5 y 6 describen comportamiento que solo prueba un e2e, porque TenantConstraint y TenantPolicy son decoradores de método sobre el resolver generado y exigen arrancar el AppModule real. El comando declarado es contrato y no se toca. Resolución adoptada: llevar la mayor prueba posible a specs unitarios bajo backend/src, que sí corren con el comando declarado, y restaurar además el e2e, ejecutándolo aparte con test:e2e como evidencia adicional.
<!-- SECTION:NOTES:END -->
