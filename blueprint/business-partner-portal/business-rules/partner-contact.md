---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/partner-contact
last_updated: 2026-10-20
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
  - tenant scope
  - alcance de tenant
  - assertPartnerTenantInCallerScope
  - hasTenant
  - tenant-scope-decorators
  - businessPartnerId reparent
  - re-parentar businessPartnerId
  - iam.account.updated
  - sincronización de perfil
  - profile sync
paths:
  - backend/src/@app/business-partner-portal/partner-contact/**
  - backend/src/@api/business-partner-portal/partner-contact/**
  - backend/src/@app/business-partner-portal/shared/**
  - backend/src/@bridges/iam/account/**
  - frontend/src/app/domains/admin/apps/business-partner-portal/partner-contact/**
  - backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts
  - blueprint/business-partner-portal/partner-contact.module.yaml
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
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(F1) refuses to deprovision when the loaded account clientId does NOT match businessPartnerPortal.iamProvisioning.oAuthClientId — would delete a foreign account otherwise'`
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.spec.ts:'forwards name/surname to IamUpdateAccountByIdHandler.main as a nested user update'`
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.spec.ts:'forwards email AND sets username to the SAME value — mirrors how provision() derives username from email'`
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.spec.ts:'includes password in the nested user update ONLY when a non-empty password is supplied'`
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.spec.ts:'omits password from the nested user update when NOT supplied — would fail if password leaked as undefined/empty'`
- `backend/test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts` — Scenario 2 `'Scenario 2 — creating a partner-contact with isUser=true provisions IamAccount+IamUser'` (caso 2, real DB); Scenario 3 `'Scenario 3 — updating a contact isUser true→false deprovisions its account'` (caso 4, real DB); Scenario 7 `'Scenario 7 — updating identity fields on an already-portal-enabled contact syncs its IamAccount+IamUser'` (caso 3, real DB).

### Reglas relacionadas

- **BR-BPP-001** / **BR-BPP-002** — el `tenantId` de la cuenta se fuerza al del partner, provisionado/borrado por esas reglas.
- **BR-BPP-005** — extiende esta regla: añade el chequeo de autorización que corre ANTES del
  forzado de `tenantId` (`assertPartnerTenantInCallerScope`), verificando que el llamante posea el
  tenant del `business-partner` destino. La tabla de casos de esta regla es muda sobre quién puede
  nombrar `businessPartnerId`; BR-BPP-005 cierra ese vacío sin contradecir ninguno de los casos
  aquí descritos.
- **BR-BPP-006** — dirección inversa (cuenta → contacto) al editar el perfil; no vuelve a disparar
  esta regla.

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

---

## BR-BPP-005 — El tenant del business-partner destino se verifica contra el alcance del llamante antes de provisionar

| Campo      | Valor                                                                                |
| ---------- | -------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                               |
| Severidad  | `blocking`                                                                             |
| Origen     | `openspec/changes/archive/2026-09-16-refresh-dtenants-on-token-issuance/proposal.md`   |
| Trigger en | business-partner-portal/partner-contact (create, update-by-id, update masivo)         |
| Efecto en  | business-partner-portal/partner-contact — `tenantId` forzado (BR-BPP-003); iam/account — cuenta aprovisionada bajo ese tenant |

### Enunciado

Antes de crear o actualizar un `partner-contact`, el sistema SHALL verificar que el tenant
AUTORITATIVO del `business-partner` destino — resuelto desde la fila del propio partner, nunca
desde un valor suministrado por el cliente — está dentro del `dTenants` del llamante. Un
`business-partner` fuera de ese alcance se rechaza con el mismo error de autorización
(`TenantScopeViolationError`) que produciría un `tenantId` fuera de alcance en cualquier escritura
tenant-scoped (capability `tenant-scope-decorators`).

Este chequeo corre ANTES de la lógica de BR-BPP-003 que fuerza el `tenantId` de la cuenta desde el
partner padre: sin él, un `businessPartnerId` no verificado permitiría aprovisionar —o re-parentar—
la cuenta de un contacto bajo un tenant que el llamante no controla, con solo nombrar un
business-partner ajeno. El orden es normativo, no incidental.

En la actualización, la regla se extiende a un payload que cambia `businessPartnerId`: mover un
contacto a un business-partner fuera del alcance del llamante se rechaza por la misma razón que se
rechaza una creación contra ese partner. El chequeo se re-evalúa contra el tenant del partner
DESTINO (el nuevo, no el resuelto para el partner original), porque tras el traslado BR-BPP-003
fuerza el `tenantId` de la cuenta al del partner destino. El camino masivo no tiene una fila
"existente" por la que resolver el partner efectivo por fila, así que rechaza el campo de plano en
vez de verificarlo sin control — mismo patrón que el rechazo de `hasAddChildTenants` en el update
masivo de `IamAccount` (BR-IAM-ACCOUNT-004).

Per BR-BPP-003 (extendida por esta regla) y BR-BPP-004 (sin cambios — la unicidad de principal
corre después de este chequeo y no se ve afectada por él).

### Casos exhaustivos

| #  | Caso                                                                                         | Resultado                                                                 |
| -- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1  | Crear un contacto con `businessPartnerId` cuyo tenant está fuera del `dTenants` del llamante     | `TenantScopeViolationError`; no se persiste el `partner-contact`               |
| 2  | Mismo caso 1, con `isUser: true`                                                                 | Rechazado ANTES de la lógica de aprovisionamiento de BR-BPP-003; no se crea `IamAccount` ni `IamUser` |
| 3  | Crear un contacto con `businessPartnerId` cuyo tenant SÍ está en el `dTenants` del llamante       | Permitido; `tenantId` se fuerza al del partner (BR-BPP-003) tras pasar este chequeo |
| 4  | `currentAccount` ausente (nunca ocurre desde los transportes reales, pero la guarda debe fallar cerrado) | `TenantScopeViolationError`, nunca un `TypeError` sin controlar               |
| 5  | El `dTenants` del llamante se refrescó DESPUÉS de crearse el partner (token reemitido tras BR-IAM-ACCOUNT-004) y ahora incluye su tenant | Permitido — el chequeo lee el `dTenants` vigente del llamante, no uno cacheado |
| 6  | Actualizar un contacto SIN cambiar `businessPartnerId`                                            | Se re-verifica el tenant del partner actual (ya persistido) contra el alcance del llamante |
| 7  | Actualizar `businessPartnerId` hacia un partner cuyo tenant está fuera del alcance del llamante   | `TenantScopeViolationError`; el contacto permanece bajo su partner original, sin cambios |
| 8  | Actualizar `businessPartnerId` hacia un partner cuyo tenant SÍ está en el alcance del llamante    | Permitido; `tenantId` se fuerza al del partner DESTINO (no el original)         |
| 9  | Update masivo (`update-partner-contacts`) que incluye `businessPartnerId`, `accountId`, `isUser`, `isPrincipal` o `tenantId` | Rechazado de plano por la mera presencia de la clave: `businessPartnerIdBulkNotAllowed` para `businessPartnerId`, `provisioningOwnedPropertyBulkNotAllowed` (nombra la propiedad) para las otras cuatro; no se actualiza ninguna fila; actualizar el contacto individualmente |
| 10 | `true→true` con el contacto ya bajo un partner cuyo tenant es ahora ajeno al llamante (revocación posterior a la creación) | El chequeo re-verificado en el update bloquea la sincronización de identidad/password, aunque la cuenta ya existiera |

### Implementa

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:314-337` — `provisionAccountForPartnerContactCreate`: resuelve `partnerTenantId` (línea 320) y llama a `assertPartnerTenantInCallerScope` (línea 321) ANTES de forzar `payload.tenantId` (línea 322) y de aprovisionar la cuenta (casos 1-3).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:355-386` — `syncAccountForPartnerContactUpdate`: re-verifica contra el partner actual (línea 366) y, si `businessPartnerId` cambia respecto al persistido, resuelve y verifica el tenant del partner DESTINO por separado (líneas 376-384) antes de fijar `effectiveTenantId` (casos 6-8).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:627-647` — `resolvePartnerTenantId`: lee el tenant AUTORITATIVO desde la fila del `business-partner` (repositorio, no el input del cliente); `NotFoundException` si el partner no existe.
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:660-669` — `assertPartnerTenantInCallerScope`: falla cerrado si `currentAccount?.dTenants` es `undefined`/vacío o no incluye el tenant destino (caso 4); reutiliza `TenantScopeViolationError` de `@TenantPolicy`.
- `backend/src/@app/business-partner-portal/partner-contact/application/create/business-partner-portal-create-partner-contact.handler.ts:96` — invoca `provisionAccountForPartnerContactCreate` dentro de la transacción.
- `backend/src/@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contact-by-id.handler.ts:111` — invoca `syncAccountForPartnerContactUpdate` dentro de la transacción.
- `backend/src/@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.handler.ts:34-73` — rechaza en el update masivo `businessPartnerId` (líneas 34-47) y las propiedades que gobierna el aprovisionamiento, `accountId`, `isUser`, `isPrincipal` y `tenantId` (líneas 49-73) (caso 9).
- `blueprint/business-partner-portal/partner-contact.module.yaml` — `hasTenant: true` reactivado sobre este agregado (capability `tenant-scope-decorators`), lo que hace vivo el chequeo transporte-level que esta regla complementa (ver `tenant-scope-decorators` spec).

### Tests

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(a) rejects a create naming a businessPartnerId whose partner belongs to a tenant OUTSIDE the caller scope, and provisions NEITHER IamAccount NOR IamUser'` (casos 1-2).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(b) proceeds exactly as today when businessPartnerId names a partner INSIDE the caller scope'` (caso 3).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(f) rejects with TenantScopeViolationError (never a bare TypeError) when currentAccount is undefined — a caller the transports never actually produce, but the guard must still fail closed'` (caso 4).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(e) an administrator whose dTenants were refreshed AFTER the partner was created CAN create a contact under it'` (caso 5).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(f2) true→true with a FOREIGN-tenant previous partner: the guard is the ONLY thing preventing the password-reset account sync'` (caso 10).
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.spec.ts:'(f3) true→false with a FOREIGN-tenant previous partner: the guard is the ONLY thing preventing deprovisioning'`.
- `backend/src/@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.handler.spec.ts:'rejects a bulk payload carrying businessPartnerId, and never calls the update service'` y `'rejects a bulk payload carrying %s, names it, and never calls the update service'` (caso 9).
- `backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts` — grupo `'a payload resolving (via businessPartnerId) to a foreign tenant is rejected, even when its own tenantId is in scope'`, `'updateById: the resolved (already-persisted) parent business-partner is foreign — rejected, and the row is byte-unchanged'` (real DB, casos 1 y 7).

### Reglas relacionadas

- **BR-BPP-003** — el ciclo `isUser` que esta regla precede; el `tenantId` forzado por BR-BPP-003 solo se alcanza si esta regla no rechaza antes.
- **BR-BPP-004** — corre después de este chequeo; ninguna de las dos condiciona a la otra.
- **BR-IAM-ACCOUNT-004** — mismo principio de contención de alcance ("el llamante no puede conceder lo que no posee"), aplicado del lado de IAM a la asignación/re-parentado de tenants y a la ampliación de `hasAddChildTenants`.


---

## BR-BPP-006 — El perfil de la cuenta sincroniza email, nombre y apellidos del contacto vinculado

| Campo      | Valor                                                                         |
| ---------- | ----------------------------------------------------------------------------- |
| Estado     | `active`                                                                      |
| Severidad  | `blocking`                                                                    |
| Origen     | T-238 (vía directa)                                                           |
| Trigger en | iam/account (`iam.account.updated`, típicamente desde la pantalla de perfil)  |
| Efecto en  | business-partner-portal/partner-contact (`email`, `firstName`, `lastName`)    |

### Enunciado

Cuando IAM emite `iam.account.updated`, el contacto cuyo `accountId` coincide con
la cuenta adopta `email ← account.email`, `firstName ← account.user.name` y
`lastName ← account.user.surname`. Los valores salen solo del payload del
evento; un valor ausente o en blanco deja intacto ese campo del contacto. Solo
se escribe si el delta (`Obj.diffAtomic`) contra el contacto guardado no está
vacío, y la escritura va por el servicio de actualización, que no sincroniza de
vuelta con IAM ni emite eventos: así no hay bucle con BR-BPP-003, la dirección
inversa (contacto → cuenta). Solo el perfil (`iamUpdateMeAccount`) emite la
cuenta con su `user`; los demás emisores solo permiten sincronizar el email.

### Casos exhaustivos

| # | Situación                                                        | Resultado                                                     |
| - | ---------------------------------------------------------------- | ------------------------------------------------------------- |
| 1 | Cambio de email en la cuenta                                     | El contacto vinculado actualiza `email`                       |
| 2 | Cambio de nombre o apellidos desde el perfil (payload con `user`) | El contacto vinculado actualiza `firstName`/`lastName`        |
| 3 | Payload igual al contacto guardado                               | Sin escritura                                                 |
| 4 | El evento lo causó BR-BPP-003 (dentro de su transacción abierta)  | Reescribe los valores que esa transacción va a escribir; sin bucle |
| 5 | Ninguna cuenta vinculada a un contacto                           | Sin cambios en el portal                                      |
| 6 | Payload sin `user`, o nombre/apellido `null` o en blanco         | Ese campo del contacto no se toca; el resto sí se sincroniza  |

### Implementa

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-partner-contact-account-updated.listener.ts` — `BusinessPartnerPortalPartnerContactAccountUpdatedListener.main` (`@OnEvent('iam.account.updated')`): busca el contacto por `accountId`, construye el candidato desde el payload, `Obj.diffAtomic` y escribe con `BusinessPartnerPortalUpdatePartnerContactByIdService`.

### Tests

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-partner-contact-account-updated.listener.spec.ts:'writes the new email to the contact'` (caso 1)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-partner-contact-account-updated.listener.spec.ts:'writes the new first name and last name to the contact'` (caso 2)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-partner-contact-account-updated.listener.spec.ts:'does not write when the payload equals the stored contact'` (caso 3)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-partner-contact-account-updated.listener.spec.ts:'does not write when no contact is linked to the account'` (caso 5)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-partner-contact-account-updated.listener.spec.ts:'leaves names untouched when the payload has no user'` (caso 6)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-partner-contact-account-updated.listener.spec.ts:'does not overwrite lastName with %j'` (caso 6)
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-partner-contact-account-updated.listener.spec.ts:'subscribes to the exact \`iam.account.updated\` event name'` (suscripción real al bus)

### Reglas relacionadas

- **BR-BPP-003** — dirección inversa (contacto → cuenta); esta regla no la dispara de vuelta.
