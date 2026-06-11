## MODIFIED Requirements

### Requirement: Atomic OAuth deprovisioning on app deletion

Deleting a `HubApp` SHALL deprovision its `o-auth` identity AND remove its per-app IAM permission and
bounded context in a single all-or-nothing Sequelize transaction that wraps: the `HubApp` deletion, the
HARD deletion of the linked `OAuthApplication`, the HARD deletion of its `OAuthClient`(s), the HARD
deletion of the `OAuthApplicationClient` pivot row(s), the revocation (HARD deletion) of every REFRESH
token belonging to those clients, the removal of the dynamic IAM permission `<code>.access` together
with all of its `permission_role` attachments, and the removal of the per-app `IamBoundedContext` row
(`name = code`). If ANY write fails, the entire deletion SHALL roll back, leaving the `HubApp`, all
`o-auth` records, the IAM permission and its attachments, and the per-app bounded context intact. There
SHALL be no partial / pending deprovisioning state. The transaction originates in the HUB delete handler
and travels into `o-auth` through the cross-BC provisioning port's `deprovision` method and into `iam`
through the cross-BC permission and bounded-context write ports (all ports accept the transaction
context; repositories honor `repositoryOptions.transaction`). Cross-BC wiring stays in `@bridges/` per
HR-BRIDGES-001. The removal SHALL delete the `permission_role` pivot rows FIRST, then the `permission`
row, then the `bounded_context` row (leaf → root, because the permission's `boundedContextId` references
the per-app bounded context), mirroring the deprovision adapter's existing leaf-first deletion
discipline. The per-app bounded-context and permission lifecycle is specified in full in the
`hub-per-app-access` capability.

#### Scenario: Deletion deprovisions the full OAuth identity and removes the per-app permission and bounded context

- **WHEN** an operator deletes a registered `HubApp` whose `applicationId` links a provisioned
  `OAuthApplication` with one `OAuthClient` and a pivot row, and which has a `<code>.access` permission
  tied to a per-app `IamBoundedContext`
- **THEN** the system commits one transaction that deletes the `HubApp`, hard-deletes the
  `OAuthApplication`, its `OAuthClient`, the `OAuthApplicationClient` pivot row, the per-app permission
  together with its `permission_role` attachments, and the per-app `IamBoundedContext` row
- **AND** the `OAuthApplication`, `OAuthClient`, pivot, IAM permission, its `permission_role` rows, and
  the per-app `IamBoundedContext` no longer exist physically in the database

#### Scenario: A deprovisioning write fails — full rollback

- **WHEN** any delete within the deprovisioning cascade (including the per-app permission or
  bounded-context removal) fails
- **THEN** the transaction rolls back and the `HubApp` is NOT deleted
- **AND** the `OAuthApplication`, `OAuthClient`, pivot, refresh-token, IAM permission, `permission_role`,
  and per-app `IamBoundedContext` rows all remain intact
- **AND** the operator receives an error, not a half-deprovisioned app

#### Scenario: No pending state on failure

- **WHEN** deprovisioning fails for any reason
- **THEN** the system does NOT leave the `HubApp` deleted with surviving OAuth records, IAM permission,
  or per-app bounded context, nor a "pending deprovision" / "retry" marker — deletion is atomic,
  all-or-nothing

#### Scenario: Deletion order is pivot then permission then bounded context

- **WHEN** the per-app permission and bounded context are removed during deprovisioning
- **THEN** the `permission_role` rows for that permission are deleted before the `permission` row
- **AND** the `permission` row is deleted before the per-app `bounded_context` row

#### Scenario: Deleting an app that never had clients

- **WHEN** an operator deletes a `HubApp` whose `OAuthApplication` has no `OAuthClient` and no pivot rows
- **THEN** the transaction deletes the `HubApp`, hard-deletes the `OAuthApplication`, removes the per-app
  permission with its attachments, and removes the per-app `IamBoundedContext` row
- **AND** the client, pivot, and refresh-token delete steps no-op without error
