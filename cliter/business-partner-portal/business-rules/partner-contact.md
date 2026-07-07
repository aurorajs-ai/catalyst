---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/partner-contact
last_updated: 2026-07-07
keywords:
  - partner contact
  - contacto de proveedor
  - isUser
  - account provisioning
  - provisión de cuenta
  - IamAccount
  - IamUser
  - account lifecycle
  - ciclo de vida de cuenta
  - isPrincipal
  - principal contact uniqueness
  - unicidad de contacto principal
  - credentials
  - credenciales
  - account deprovisioning
  - deprovisión de cuenta
paths:
  - backend/src/@app/business-partner-portal/partner-contact/**
  - backend/src/@api/business-partner-portal/partner-contact/**
  - backend/src/@app/business-partner-portal/shared/**
  - backend/src/@bridges/iam/account/**
  - frontend/src/app/domains/admin/bounded-contexts/business-partner-portal/partner-contact/**
---

# Reglas de Partner Contact

> **Glosario**:
>
> - **Partner Contact**: persona de contacto de un business-partner. Su nombre
>   humano (`firstName`/`lastName`) alimenta el `IamUser` cuando tiene acceso.
> - **isUser**: flag que gobierna el ciclo de vida de la cuenta de acceso
>   (`IamAccount` + `IamUser`) del contacto.
> - **isPrincipal**: marca al contacto principal del partner; único por partner.

---

## BR-BPP-003 — El flag isUser gobierna el ciclo de vida de la cuenta del contacto

| Campo      | Valor                                                                      |
| ---------- | --------------------------------------------------------------------------- |
| Estado     | `active`                                                                    |
| Severidad  | `blocking`                                                                  |
| Origen     | `openspec/changes/archive/2026-07-07-add-bpp-iam-provisioning/proposal.md` |
| Trigger en | business-partner-portal/partner-contact (create/update/delete)             |
| Efecto en  | iam/account + iam/user (ciclo de vida completo de la cuenta)               |

### Enunciado

`isUser` gobierna `IamAccount`+`IamUser` del contacto. `false→true` provisiona
bajo el tenant del partner (`roleIds=[CONTACT_ROLE_ID]`,
`clientId=OAUTH_CLIENT_ID`, `name/surname ← firstName/lastName`, password del
formulario); `true→false` y el borrado deprovisionan (usuario antes que
cuenta); `true→true` sincroniza `name/surname/email` + reset opcional de
password, sin duplicar. El servicio es dueño de `accountId` (ignora el del
cliente) y solo deprovisiona cuentas cuyo `clientId === OAUTH_CLIENT_ID`; el
`tenantId` de la cuenta se fuerza al del partner padre.

### Casos exhaustivos

| # | Transición isUser                | Resultado                                                          |
| - | ----------------------------------- | --------------------------------------------------------------------- |
| 1 | create `false` / `false→false`      | Sin cuenta; `accountId = null`                                        |
| 2 | create `true` / `false→true`        | Provisiona `IamAccount`+`IamUser`; fija `accountId`                    |
| 3 | `true→true` con cambios de identidad | Sincroniza name/surname/email (+ password si no vacía); no duplica    |
| 4 | `true→false` o delete del contacto   | Deprovisiona (usuario→cuenta)                                         |

### Implementa

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:296` — `provisionAccountForPartnerContactCreate`: fuerza `payload.tenantId` desde el partner padre (F2), fuerza `payload.accountId = null` si `isUser=false` (F1, caso 1), provisiona si `isUser=true` (caso 2).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:336` — `syncAccountForPartnerContactUpdate`: diff de `isUser` (`false→true` provisiona, `true→false` deprovisiona, `true→true` sincroniza — solo si hay al menos un campo de identidad presente, evitando un `iam.account.updated` espurio —, `false→false` no-op); fuerza `tenantId` y `accountId` en TODAS las ramas (F1/F2).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:423` — `deprovisionAccountForPartnerContactDelete` (caso 4, borrado del contacto).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:492` — `provisionContactAccount` (privado): construye el `IamCreateAccountInput` con `roleIds=[CONTACT_ROLE_ID]`, `clientId=OAUTH_CLIENT_ID`, `tenantIds=[partnerTenantId]`, `user.name/surname ← firstName/lastName`, `password` del formulario.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:556` — `deprovisionContactAccount` (privado): guard de provenance `account.clientId === OAUTH_CLIENT_ID` antes de deprovisionar (F1), orden usuario→cuenta.
- `backend/src/@app/business-partner-portal/partner-contact/application/create/business-partner-portal-create-partner-contact.handler.ts:98` — invoca `provisionAccountForPartnerContactCreate` SIEMPRE (no solo si `isUser`), dentro de la transacción; `:107` strip del `password` transitorio antes de persistir (F3).
- `backend/src/@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contact-by-id.handler.ts:104` — invoca `syncAccountForPartnerContactUpdate`; `:115` strip del `password` antes del `Obj.diff` (F3).
- `backend/src/@app/business-partner-portal/partner-contact/application/delete/business-partner-portal-delete-partner-contact-by-id.handler.ts:73` — invoca `deprovisionAccountForPartnerContactDelete`.
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.ts:50` — `provision()`.
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.ts:61` — `syncAccount()`: delega en `IamUpdateAccountByIdHandler` con `user` anidado; `email` fija también `username`; `password` solo si no vacía.
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.ts:104` — `deprovision()`.

### Tests

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(F1) sets payload.accountId to null when isUser is false — would allow arbitrary account linkage if a client-supplied accountId were kept'` (caso 1)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'provisions IamAccount+IamUser with roleIds/clientId/tenantIds resolved from the VERIFIED parent tenant (NOT a client-supplied value), and sets payload.accountId + payload.tenantId'` (caso 2)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'false→true: provisions a new account when isUser turns on and requires a password'` (caso 2)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'true→true: syncs name/surname/email to the linked IamAccount+IamUser — would fail if the branch reverted to a no-op'` (caso 3)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'true→true: resets the password when a NON-EMPTY password is supplied'` (caso 3)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'true→true: does NOT touch the password when it is empty/absent — would fail if an empty string reset the password'` (caso 3)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'true→true: does NOT call syncAccount when no identity field (firstName/lastName/email/password) is present — would fire a spurious iam.account.updated otherwise'` (caso 3, guard)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'true→false: deprovisions the existing account (user before account) and clears payload.accountId'` (caso 4)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(F1) refuses to deprovision when the loaded account clientId does NOT match BUSINESS_PARTNER_PORTAL_OAUTH_CLIENT_ID — would delete a foreign account otherwise'`
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.spec.ts:'forwards name/surname to IamUpdateAccountByIdHandler.main as a nested user update'`
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.spec.ts:'forwards email AND sets username to the SAME value — mirrors how provision() derives username from email'`
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.spec.ts:'includes password in the nested user update ONLY when a non-empty password is supplied'`
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.spec.ts:'omits password from the nested user update when NOT supplied — would fail if password leaked as undefined/empty'`
- `backend/test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts` — Scenario 2 `'Scenario 2 — creating a partner-contact with isUser=true provisions IamAccount+IamUser'` (caso 2, real DB); Scenario 3 `'Scenario 3 — updating a contact isUser true→false deprovisions its account'` (caso 4, real DB); Scenario 7 `'Scenario 7 — updating identity fields on an already-portal-enabled contact syncs its IamAccount+IamUser'` (caso 3, real DB).

### Reglas relacionadas

- **BR-BPP-001** / **BR-BPP-002** — el `tenantId` de la cuenta se fuerza al del partner, provisionado/borrado por esas reglas.

---

## BR-BPP-004 — Unicidad del contacto principal (isPrincipal) por business-partner

| Campo      | Valor                                                                      |
| ---------- | --------------------------------------------------------------------------- |
| Estado     | `active`                                                                    |
| Severidad  | `blocking`                                                                  |
| Origen     | `openspec/changes/archive/2026-07-07-add-bpp-iam-provisioning/proposal.md` |
| Efecto en  | business-partner-portal/partner-contact (invariante del propio agregado)   |

### Enunciado

Como máximo un `partner-contact` por business-partner puede tener
`isPrincipal = true`. Intentar marcar un segundo se rechaza con un error de
dominio traducible (determinista, sin desmarcar al anterior). El propio
contacto se excluye del chequeo al editarse.

### Casos exhaustivos

| # | Caso                                                    | Resultado                          |
| - | ---------------------------------------------------------- | -------------------------------------- |
| 1 | Primer contacto con `isPrincipal = true`                     | Aceptado                                |
| 2 | Segundo contacto con `isPrincipal = true` (mismo partner)    | Rechazado (error de dominio)            |
| 3 | Editar el contacto que ya es principal                       | Aceptado (self-exclusion)               |

### Implementa

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:455` — `assertPrincipalUniqueness`: consulta `and[{businessPartnerId}, {isPrincipal: true}]` (+ `{id: ne excludeContactId}` opcional) y lanza `ConflictException` si hay conflicto; no-op si `isPrincipal` no es `true`.
- `backend/src/@app/business-partner-portal/partner-contact/application/create/business-partner-portal-create-partner-contact.handler.ts:88` — invoca el guard SIN `excludeContactId` (contacto nuevo).
- `backend/src/@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contact-by-id.handler.ts:94` — invoca el guard CON `excludeContactId = payload.id` (self-exclusion, caso 3).

### Tests

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'does nothing when isPrincipal is falsy (no query at all)'`
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'throws ConflictException when another contact of the same partner is already principal'` (caso 2)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'excludes the current contact id from the conflict check (editing an existing principal is not a conflict with itself)'` (caso 3)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'does not throw when no conflicting principal exists'` (caso 1)
- `backend/test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts` — Scenario 6 `'Scenario 6 — a second isPrincipal=true contact on the same partner is rejected'` (casos 1 y 2, real DB).

