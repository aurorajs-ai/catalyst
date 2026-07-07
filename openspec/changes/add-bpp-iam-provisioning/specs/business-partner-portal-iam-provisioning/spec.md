# business-partner-portal-iam-provisioning Specification

## Purpose

Aprovisionamiento automático de identidad IAM para el BC `business-partner-portal`
(follow-up 1 de `add-business-partner-portal-bc`): al gestionar un
`business-partner` se gestiona en el mismo acto atómico su `IamTenant` hijo, y al
gestionar un `partner-contact` con acceso se gestiona su `IamAccount` + `IamUser`.
El cruce con el BC `iam` se realiza exclusivamente por ports/adapters en
`@bridges/iam/` (HR-BRIDGES-001). Replica el patrón del HUB
(`BR-HUB-APP-014/015/008`).

## ADDED Requirements

### Requirement: Provisión atómica del IamTenant hijo al crear un business-partner

Al crear un `business-partner`, el sistema SHALL crear en el mismo acto un
`IamTenant` hijo cuyo padre es el tenant identificado por el key-value
`BUSINESS_PARTNER_PORTAL_PARENT_TENANT_ID`, con `id`, `name`, `code` e `isActive`
tomados del **grupo `tenant` anidado** del payload de creación (el
`business-partner` no tiene columna `name`: el nombre de la empresa vive en su
tenant). La escritura del partner y la del tenant SHALL ocurrir dentro de una
única transacción: si el aprovisionamiento IAM falla, la creación del partner
NO se comitea (rollback total). El cruce hacia el BC `iam` SHALL realizarse por
un port en `@bridges/iam/tenant/` (per HR-BRIDGES-001). Implementa la nueva
regla de provisión atómica del agregado `business-partner`.

#### Scenario: Creación de partner crea su tenant hijo
- **WHEN** un usuario autorizado crea un `business-partner` con su grupo `tenant` anidado
- **THEN** existe un `IamTenant` cuyo padre es `BUSINESS_PARTNER_PORTAL_PARENT_TENANT_ID` y cuyo `name` coincide con el `tenant.name` enviado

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

### Requirement: El flag isUser gobierna el ciclo de vida de la cuenta del contacto

El ciclo de vida de `IamAccount` + `IamUser` de un `partner-contact` SHALL estar
gobernado por su flag `isUser`, dentro de la transacción de la operación sobre el
contacto y a través del port de aprovisionamiento de `@bridges/iam/account/`:

- Al crear/editar un contacto con `isUser = true` sin cuenta previa, el sistema
  SHALL aprovisionar `IamAccount` + `IamUser` bajo el tenant del partner, usando
  el rol `BUSINESS_PARTNER_PORTAL_CONTACT_ROLE_ID` y el cliente OAuth
  `BUSINESS_PARTNER_PORTAL_OAUTH_CLIENT_ID`.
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
tipos canónicos de `@api/graphql` sin doble cast (per HR-ACL-001).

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
