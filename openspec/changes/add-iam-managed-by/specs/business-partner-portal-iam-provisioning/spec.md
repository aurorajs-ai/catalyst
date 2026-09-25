## ADDED Requirements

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
