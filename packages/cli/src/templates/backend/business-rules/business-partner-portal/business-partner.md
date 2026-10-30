---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/business-partner
last_updated: 2026-07-07
keywords:
  - business partner
  - socio de negocio
  - proveedor
  - IAM tenant provisioning
  - provisión de tenant IAM
  - child tenant
  - tenant hijo
  - atomic provisioning
  - provisión atómica
  - tenant deprovisioning
  - deprovisión de tenant
  - cascade delete
  - borrado en cascada
  - delete asymmetry
  - asimetría de borrado
  - nested tenant group
  - grupo tenant anidado
paths:
  - backend/src/@app/business-partner-portal/business-partner/**
  - backend/src/@api/business-partner-portal/business-partner/**
  - backend/src/@app/business-partner-portal/shared/**
  - backend/src/@bridges/iam/tenant/**
  - frontend/src/app/domains/admin/apps/business-partner-portal/business-partner/**
---

# Reglas de Business Partner

> **Glosario**:
>
> - **Business Partner**: la empresa (proveedor/cliente). Su nombre humano vive
>   en su `IamTenant` hijo (grupo `tenant` anidado del formulario), no en una
>   columna del propio agregado.
> - **IamTenant hijo**: tenant creado bajo
>   `businessPartnerPortal.iamProvisioning.parentTenantId` que aísla la identidad IAM del
>   partner. Su `id` lo genera el frontend en el grupo `tenant` anidado.

---

## BR-BPP-001 — Provisión atómica del IamTenant hijo al crear un business-partner

| Campo      | Valor                                                                      |
| ---------- | --------------------------------------------------------------------------- |
| Estado     | `active`                                                                    |
| Severidad  | `blocking`                                                                  |
| Origen     | `openspec/changes/archive/2026-07-07-add-bpp-iam-provisioning/proposal.md` |
| Trigger en | business-partner-portal/business-partner (create)                          |
| Efecto en  | iam/tenant (creación del `IamTenant` hijo)                                 |

### Enunciado

Al crear un business-partner se crea, en la misma transacción, su `IamTenant`
hijo (`parentId = businessPartnerPortal.iamProvisioning.parentTenantId`) desde el grupo
`tenant` anidado `{id, name, code, isActive}` del payload, y se fija `tenantId`
del partner al `id` del tenant antes de persistirlo. Si el aprovisionamiento
IAM falla, no se comitea ni el partner ni el tenant.

### Casos exhaustivos

| # | Caso                                 | Resultado                                              |
| - | ------------------------------------- | ------------------------------------------------------- |
| 1 | Create con grupo `tenant` válido      | Tenant hijo + partner persistidos; `tenantId = tenant.id` |
| 2 | El IAM falla durante la creación      | Rollback total (ni partner ni tenant)                   |

### Tests

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'creates the child IamTenant with the CLIENT-supplied id (group 3, D4) + resolved parent + tenant group fields, and sets payload.tenantId'`
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'defaults isActive to true and omits code when the tenant group does not supply them'`
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'throws (fail-fast) when the PARENT_TENANT_ID key-value is null/missing'`
- `backend/src/@bridges/iam/tenant/adapters/iam-tenant-writer.adapter.spec.ts:'forwards the input untouched to IamCreateTenantHandler.main'`
- `backend/test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts` — Scenario 1 `'Scenario 1 — creating a business-partner provisions its child IamTenant'` (caso 1, real DB); Scenario 5 `'Scenario 5 — a mid-transaction IAM failure rolls back the whole create'` (caso 2, rollback real vía colisión de PK).

### Reglas relacionadas

- **BR-BPP-002** — la contraparte simétrica al borrar (deprovisión + borrado del mismo tenant).

---

## BR-BPP-002 — Deprovisión atómica en cascada al borrar un business-partner

| Campo      | Valor                                                                      |
| ---------- | --------------------------------------------------------------------------- |
| Estado     | `active`                                                                    |
| Severidad  | `blocking`                                                                  |
| Origen     | `openspec/changes/archive/2026-07-07-add-bpp-iam-provisioning/proposal.md` |
| Trigger en | business-partner-portal/business-partner (delete)                          |
| Efecto en  | iam/tenant (borrado del hijo), iam/account + iam/user (deprovisión en cascada de las cuentas de los contactos) |

### Enunciado

Borrar un business-partner deprovisiona en cascada las cuentas de sus
contactos (usuario antes que cuenta) y borra su `IamTenant` hijo —solo si es
hijo real (`parentId === businessPartnerPortal.iamProvisioning.parentTenantId`)— todo en
una única transacción. Asimetría deliberada respecto al legacy, que dejaba el
tenant huérfano.

### Diagrama de cascada

```
delete(BusinessPartner)
  │
  ▼
para cada PartnerContact con accountId
  │
  ▼
deprovisionContactAccount(accountId)
  │
  ├─ account.clientId ≠ OAUTH_CLIENT_ID (o cuenta inexistente)? → skip (F1: no es de este BC)
  │
  ▼ sí es de este BC
IamUser.delete (leaf) → IamAccount.delete
  │
  ▼
tenantParentId === businessPartnerPortal.iamProvisioning.parentTenantId ?
  │
  ├─ no → skip, NO se borra el tenant (guard F2)
  │
  ▼ sí
IamTenant.deleteById (hijo)
  │
  ▼
BusinessPartner.deleteById
```

### Casos exhaustivos

| # | Caso                                                | Resultado                                                        |
| - | ----------------------------------------------------- | ------------------------------------------------------------------- |
| 1 | Delete de partner con contactos con cuenta             | Cuentas (user→account) + tenant hijo + partner borrados             |
| 2 | El tenant asociado NO es hijo (`parentId ≠ PARENT`)    | No se borra el tenant (guard); evita borrar un tenant compartido    |
| 3 | Fallo en la deprovisión                                | Rollback total; el partner permanece                                 |

### Tests

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'deprovisions every contact account BEFORE deleting the tenant (leaf-first)'`
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'deletes the tenant even when no contact has an account (no deprovision calls)'`
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(F2) refuses to delete the tenant when tenantParentId does NOT match the resolved BPP parent tenant id — would delete an unrelated/shared tenant otherwise'`
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(F2) refuses to delete the tenant when tenantParentId is null/undefined (never a BPP child)'`
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(F1) refuses to deprovision when the loaded account clientId does NOT match businessPartnerPortal.iamProvisioning.oAuthClientId — would delete a foreign account otherwise'`
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(F1) skips quietly when the account no longer exists (loadById returns null) — no throw, no deprovision'`
- `backend/test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts` — Scenario 4 `'Scenario 4 — deleting a business-partner cascades to its tenant and contact accounts'` (caso 1, real DB).
- Caso 3 (rollback en la deprovisión) no tiene un e2e dedicado por el lado de borrado; queda cubierto estructuralmente por el MISMO mecanismo de transacción única (`db.transaction`) cuya atomicidad valida Scenario 5 (en `BR-BPP-001`, lado de creación) — un throw dentro del callback revierte todas las escrituras, sea create o delete.

### Reglas relacionadas

- **BR-BPP-001** — la contraparte simétrica al crear (provisión atómica del mismo tenant).

