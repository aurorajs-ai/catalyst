# business-partner-portal-iam-provisioning Specification

## Purpose
TBD - created by archiving change add-bpp-iam-provisioning. Update Purpose after archive.
## Requirements
### Requirement: Provisión atómica del IamTenant hijo al crear un business-partner

Al crear un `business-partner`, el sistema SHALL crear en el mismo acto un
`IamTenant` hijo cuyo padre es el tenant identificado por el key-value
`businessPartnerPortal.iamProvisioning.parentTenantId`, con `id`, `name`, `code` e `isActive`
tomados del **grupo `tenant` anidado** del payload de creación (el
`business-partner` no tiene columna `name`: el nombre de la empresa vive en su
tenant). La escritura del partner y la del tenant SHALL ocurrir dentro de una
única transacción: si el aprovisionamiento IAM falla, la creación del partner
NO se comitea (rollback total). El cruce hacia el BC `iam` SHALL realizarse por
un port en `@bridges/iam/tenant/` (per HR-BRIDGES-001). Implementa la nueva
regla de provisión atómica del agregado `business-partner`.

#### Scenario: Creación de partner crea su tenant hijo
- **WHEN** un usuario autorizado crea un `business-partner` con su grupo `tenant` anidado
- **THEN** existe un `IamTenant` cuyo padre es `businessPartnerPortal.iamProvisioning.parentTenantId` y cuyo `name` coincide con el `tenant.name` enviado

#### Scenario: Fallo del IAM revierte la creación del partner
- **WHEN** la creación del `IamTenant` falla durante la creación de un `business-partner`
- **THEN** la transacción hace rollback y no queda persistido ni el partner ni el tenant

### Requirement: Sincronización del tenant al editar el business-partner

El sistema SHALL sincronizar el `IamTenant` asociado cuando se edita el grupo
`tenant` de un `business-partner` (`name`/`code`/`isActive`), dentro de la misma
transacción y a través del port writer de `@bridges/iam/tenant/`.

#### Scenario: Renombrar el partner renombra su tenant
- **WHEN** un usuario autorizado cambia el `tenant.name` de un `business-partner`
- **THEN** el `IamTenant` asociado queda con el mismo nombre nuevo

### Requirement: Deprovisión en cascada al borrar el business-partner

Al borrar un `business-partner`, el sistema SHALL borrar su `IamTenant` hijo y,
en cascada, las cuentas (`IamAccount` + `IamUser`) de sus contactos, dentro de
una única transacción. Esta asimetría es deliberada y diverge del legacy (que
dejaba el tenant huérfano). Implementa la nueva regla de deprovisión atómica del
agregado `business-partner`; análoga a `BR-HUB-APP-008/015` del BC `hub`.

#### Scenario: Borrar el partner borra su tenant y las cuentas de sus contactos
- **WHEN** un usuario autorizado borra un `business-partner` que tiene contactos con acceso
- **THEN** desaparecen el `IamTenant` hijo y los `IamAccount`/`IamUser` de esos contactos

#### Scenario: Fallo de la deprovisión revierte el borrado
- **WHEN** el borrado del `IamTenant` o de una cuenta falla durante el borrado del partner
- **THEN** la transacción hace rollback y el partner permanece intacto

### Requirement: Provisioning verifies the target business partner's tenant is within the caller's tenant scope before any row is written

Before any `partner-contact` row is created or updated, the provisioning path SHALL verify that the AUTHORITATIVE tenant of the target business partner — resolved from the parent business-partner row, never from a client-supplied value — is inside the calling account's tenant scope. A target business partner outside that scope SHALL be rejected with the same authorization outcome an out-of-scope tenant value produces on a tenant-scoped write (capability `tenant-scope-decorators`).

This check SHALL run BEFORE BR-BPP-003's logic that forces the account's `tenantId` from the parent partner: an unchecked `businessPartnerId` would otherwise let a caller provision — or re-parent — a contact's account under a tenant it does not control, simply by naming a foreign business partner. The ordering is normative, not incidental.

On update, this requirement extends to a payload that changes `businessPartnerId`: moving a contact to a business partner outside the caller's scope SHALL be rejected for the same reason a create targeting that partner is rejected. Without this check, an update could re-parent the contact under a foreign tenant, and a later deletion of that foreign business partner would deprovision an account the caller never owned.

Per BR-BPP-003 (extended by this requirement) and BR-BPP-004 (unchanged — the principal-uniqueness guard runs downstream of this check and is unaffected by it).

#### Scenario: Creating a contact for a business partner outside the caller's scope is rejected

- **GIVEN** a caller whose tenant scope does not include the tenant of business partner `P2`
- **WHEN** the caller creates a `partner-contact` naming `businessPartnerId: P2`
- **THEN** the request SHALL be rejected with an authorization outcome
- **AND** no `partner-contact` row SHALL be persisted

#### Scenario: A rejected create with isUser true provisions neither IamAccount nor IamUser

- **GIVEN** the same out-of-scope business partner `P2`
- **WHEN** the caller creates a `partner-contact` naming `businessPartnerId: P2` and `isUser: true`
- **THEN** the request SHALL be rejected before BR-BPP-003's provisioning logic runs
- **AND** no `IamAccount` and no `IamUser` SHALL be provisioned

#### Scenario: The tenant scope check runs before the tenantId forcing logic

- **WHEN** a `partner-contact` create or update is processed
- **THEN** the caller's tenant scope against the target business partner's authoritative tenant SHALL be evaluated BEFORE the account's `tenantId` is forced from the parent partner

#### Scenario: Changing businessPartnerId on update to a partner outside the caller's scope is rejected

- **GIVEN** a caller whose tenant scope includes the tenant of business partner `P1` (the contact's current parent) but not the tenant of business partner `P2`
- **WHEN** the caller updates the contact's `businessPartnerId` to `P2`
- **THEN** the request SHALL be rejected with an authorization outcome
- **AND** the contact SHALL remain parented under `P1`, unchanged

### Requirement: El flag isUser gobierna el ciclo de vida de la cuenta del contacto

El ciclo de vida de `IamAccount` + `IamUser` de un `partner-contact` SHALL estar
gobernado por su flag `isUser`, dentro de la transacción de la operación sobre el
contacto y a través del port de aprovisionamiento de `@bridges/iam/account/`:

- Al crear/editar un contacto con `isUser = true` sin cuenta previa, el sistema
  SHALL aprovisionar `IamAccount` + `IamUser` bajo el tenant del partner, usando
  el rol `businessPartnerPortal.iamProvisioning.contactRoleId` y el cliente OAuth
  `businessPartnerPortal.iamProvisioning.oAuthClientId`.
- Al editar un contacto con `isUser = true` que ya tiene cuenta, el sistema SHALL
  sincronizar la cuenta (no duplicar).
- Al pasar `isUser` de `true` a `false`, o al borrar el contacto, el sistema
  SHALL eliminar la cuenta asociada.

Implementa la nueva regla de ciclo de vida de cuenta del agregado
`partner-contact`.

#### Scenario: Contacto con isUser=true aprovisiona cuenta
- **WHEN** se crea un `partner-contact` con `isUser = true`
- **THEN** existe un `IamAccount` + `IamUser` bajo el tenant del partner asociado al contacto

#### Scenario: Contacto con isUser=false no tiene cuenta
- **WHEN** se crea un `partner-contact` con `isUser = false`
- **THEN** no se crea ninguna cuenta para ese contacto

#### Scenario: Desactivar isUser elimina la cuenta
- **WHEN** un `partner-contact` con cuenta pasa a `isUser = false`
- **THEN** su `IamAccount`/`IamUser` deja de existir

#### Scenario: Reaprovisionar no duplica la cuenta
- **WHEN** se edita un `partner-contact` con `isUser = true` que ya tiene cuenta
- **THEN** sigue existiendo una sola cuenta para ese contacto

### Requirement: Unicidad del contacto principal por business-partner

Como máximo un `partner-contact` por `business-partner` SHALL tener
`isPrincipal = true`. El aprovisionamiento SHALL respetar esa unicidad. Implementa
la nueva regla de unicidad de contacto principal del agregado `partner-contact`.

#### Scenario: Marcar un segundo contacto como principal es rechazado o desmarca al anterior
- **WHEN** se intenta marcar un segundo `partner-contact` de un mismo partner como `isPrincipal = true`
- **THEN** el sistema garantiza que solo uno queda como principal (rechazo o reemplazo, según la regla)

### Requirement: Ports cross-BC de IAM en @bridges con tipos canónicos

El cruce entre `business-partner-portal` y `iam` SHALL realizarse por ports y
adapters ubicados en `@bridges/iam/tenant/` y `@bridges/iam/account/`
(per HR-BRIDGES-001), exponiendo interfaces + tokens por el barrel del módulo y
los adapters por su sub-barrel (per HR-BARRELS-002). Los adapters SHALL usar los
tipos canónicos de `@api/graphql` sin doble cast (per HR-ACL-002).

#### Scenario: El BC proveedor no importa código de @app/iam directamente
- **WHEN** se compila el backend
- **THEN** el aprovisionamiento del BC `business-partner-portal` depende de los tokens de `@bridges/iam/*` y no de `@app/iam/*`

### Requirement: UI de partner-contact con toggle de acceso y credenciales

El formulario de `partner-contact` del frontend SHALL exponer el control
`isUser` y, cuando esté activo, el grupo de credenciales necesarias para
aprovisionar la cuenta; cuando esté inactivo, ese grupo SHALL ocultarse.

#### Scenario: Activar el acceso muestra las credenciales
- **WHEN** el usuario activa el toggle `isUser` en el formulario de `partner-contact`
- **THEN** aparece el grupo de credenciales de la cuenta

#### Scenario: Desactivar el acceso oculta las credenciales
- **WHEN** el usuario desactiva el toggle `isUser`
- **THEN** el grupo de credenciales deja de mostrarse


### Requirement: A bulk write of partner contacts rejects every provisioning-owned property

A BULK write of `partner-contact` SHALL be rejected when its payload carries `accountId`, `isUser`, `isPrincipal` or `tenantId`. The rejection SHALL name the offending property and SHALL be a domain error carrying a translatable message, never a silent drop and never a silent rewrite.

The reason is that the bulk path resolves no single previous contact, so it can run neither the `isUser` account lifecycle (BR-BPP-003) nor the principal-uniqueness guard (BR-BPP-004). A bulk write that accepted these properties would persist them with no provisioning behind them, which is exactly how a caller repoints a contact at an account this portal did not create for it. `tenantId` is the anchor the provenance check compares the stored account against, so it SHALL move only through the provisioning path as well.

This extends, to these properties, the treatment the bulk path already gives `businessPartnerId` (see BR-BPP-005's case table). A caller that needs to change any of these properties SHALL use the individual update, which runs the full provisioning path.

A bulk payload is ONE set of properties applied to every row the caller's query matches. It SHALL be rejected as a whole when it carries any of these properties, however many ordinary properties it also carries; no row SHALL be updated with the ordinary subset while the offending property is dropped.

`accountId` remains server-owned on every path, per BR-BPP-003. This requirement makes that ownership true on the bulk path, where it was previously stated but not enforced.

#### Scenario: A bulk update carrying accountId is refused
- **GIVEN** a caller authorised to update partner contacts
- **WHEN** the caller issues a bulk update whose payload carries `accountId`
- **THEN** the request SHALL be rejected with a domain error naming `accountId`
- **AND** no contact row SHALL be modified

#### Scenario: A bulk update carrying isUser is refused
- **WHEN** a caller issues a bulk update whose payload carries `isUser`
- **THEN** the request SHALL be rejected with a domain error naming `isUser`
- **AND** no IAM account SHALL be created, modified or deleted

#### Scenario: A bulk update carrying isPrincipal is refused
- **WHEN** a caller issues a bulk update whose payload carries `isPrincipal`
- **THEN** the request SHALL be rejected with a domain error naming `isPrincipal`
- **AND** no contact row SHALL be modified

#### Scenario: A bulk update carrying tenantId is refused
- **WHEN** a caller issues a bulk update whose payload carries `tenantId`
- **THEN** the request SHALL be rejected with a domain error naming `tenantId`
- **AND** no contact row SHALL be modified

#### Scenario: A bulk write with none of these properties still succeeds
- **GIVEN** a caller authorised to update partner contacts
- **WHEN** the caller issues a bulk update carrying only ordinary properties, such as `position` or `notes`
- **THEN** the request SHALL succeed
- **AND** the matched contacts SHALL be updated

#### Scenario: One offending property rejects the whole bulk payload
- **GIVEN** a bulk payload carrying several ordinary properties and one provisioning-owned property
- **WHEN** the caller submits the payload
- **THEN** the request SHALL be rejected
- **AND** no row matched by the caller's query SHALL be updated with the ordinary properties

#### Scenario: The individual update remains the supported path
- **WHEN** a caller changes `isUser` through the individual update
- **THEN** the request SHALL be accepted
- **AND** the account lifecycle of BR-BPP-003 SHALL run as it does today

### Requirement: Account synchronisation verifies the target account's provenance before writing to it

Before synchronising an existing IAM account for a partner contact, the provisioning path SHALL verify that the target account was provisioned by THIS portal and belongs to the contact's tenant. Both conditions SHALL hold:

- the account's OAuth client SHALL be the portal's own OAuth client;
- the account's tenant SHALL be the tenant of the contact being synchronised.

A target account that fails either condition SHALL be rejected with a domain error, and NOTHING SHALL be written to it — no e-mail, no name, and above all no password.

The verification SHALL read the account's provenance from the STORED account, never from the request payload, because the request payload is exactly what an attacker controls. It SHALL also run when the `accountId` came from the stored contact rather than from the payload, because a poisoned `accountId` reaches this path from the database, not from the request.

This closes an asymmetry: the deprovision path already loads the account and compares its OAuth client before acting. The synchronise path did not. Unlike the deprovision path, which SKIPS a foreign account because there is nothing of the portal's to remove, this path SHALL REJECT, because a foreign account here means the stored `accountId` is not trustworthy.

Implements BR-BPP-003's statement that the service owns `accountId` and ignores the client's value.

#### Scenario: Synchronising an account of another OAuth client is refused
- **GIVEN** a contact whose stored `accountId` names an IAM account created by a different OAuth client
- **WHEN** a caller updates that contact in a way that would synchronise the account
- **THEN** the request SHALL be rejected with a domain error
- **AND** the target account's password, e-mail and name SHALL be unchanged

#### Scenario: Synchronising an account of another tenant is refused
- **GIVEN** a contact in tenant `T1` whose stored `accountId` names an account belonging to tenant `T2`
- **WHEN** a caller updates that contact in a way that would synchronise the account
- **THEN** the request SHALL be rejected with a domain error
- **AND** nothing SHALL be written to the account in `T2`

#### Scenario: The full takeover chain fails at the second step
- **GIVEN** a caller whose tenant scope is `{T1}` and a victim account of an administrator
- **WHEN** the caller points a contact of its own at the victim account by any means, and then issues an individual update carrying a new password
- **THEN** the second request SHALL be rejected
- **AND** the victim account's password SHALL be unchanged
- **AND** the victim SHALL still authenticate with the original password

#### Scenario: A legitimate synchronisation still succeeds
- **GIVEN** a contact whose account this portal provisioned, in the contact's own tenant
- **WHEN** the caller updates the contact's e-mail or password through the individual update
- **THEN** the request SHALL succeed
- **AND** the account SHALL be synchronised as it is today

#### Scenario: Provisioning a brand-new account is unaffected
- **GIVEN** a contact with no account yet
- **WHEN** the caller sets `isUser` to true through the individual update
- **THEN** a new account SHALL be provisioned under the contact's tenant
- **AND** no provenance rejection SHALL occur, because no pre-existing account is being written to

### Requirement: The portal declares itself as the manager of the IAM rows it provisions
Every write the portal makes to IAM through its cross-BC write ports (tenant create, update and delete; contact account provision, sync and deprovision) SHALL declare the portal's own managing-module identity, `business-partner-portal`. The identity SHALL be owned by the portal and passed explicitly through the port on each call; the IAM side SHALL NOT hardcode it. As a result, the child tenant of a business partner (BR-BPP-001) and the account of a portal-enabled contact (BR-BPP-003) SHALL be persisted with `managedBy = "business-partner-portal"`, and the portal's later synchronisation and cascade deprovisioning (BR-BPP-002) SHALL keep succeeding on those rows while the IAM API is refused on them. The wiring SHALL stay in `@bridges/` per HR-BRIDGES-002.

#### Scenario: Creating a business partner provisions a managed tenant
- **WHEN** a business partner is created with a valid nested `tenant` group
- **THEN** its child `IamTenant` is persisted with `managedBy = "business-partner-portal"`

#### Scenario: Enabling portal access provisions a managed account
- **WHEN** a partner contact is created, or updated `false → true`, with `isUser = true`
- **THEN** its `IamAccount` is persisted with `managedBy = "business-partner-portal"`

#### Scenario: The portal still synchronises its own tenant and account
- **WHEN** a business partner is renamed, or a portal-enabled contact changes name, surname or email
- **THEN** the managed `IamTenant` / `IamAccount` is updated without a managed-record rejection

#### Scenario: The portal still deprovisions its own rows
- **WHEN** a business partner with portal-enabled contacts is deleted, or a contact is updated `true → false` or deleted
- **THEN** the managed accounts and the managed child tenant are deleted without a managed-record rejection, in the same transaction as today

#### Scenario: The IAM API cannot touch what the portal provisioned
- **WHEN** an IAM admin updates or deletes, through the IAM API, the tenant or an account the portal provisioned
- **THEN** the request fails with `409` and the row is unchanged
