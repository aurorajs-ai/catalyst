## ADDED Requirements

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
