## ADDED Requirements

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
