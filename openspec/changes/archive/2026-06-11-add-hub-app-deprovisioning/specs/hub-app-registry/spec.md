## MODIFIED Requirements

### Requirement: Soft-delete a registered application

Deleting a `HubApp` SHALL no longer be a metadata-only operation. It SHALL atomically deprovision the
app's `o-auth` identity in the same Sequelize transaction as the `HubApp` deletion: hard-delete the
linked `OAuthApplication`, its `OAuthClient`(s), the `OAuthApplicationClient` pivot row(s), and revoke
(hard-delete) the application's refresh tokens, while leaving access tokens to expire. The atomicity,
rollback, refresh-vs-access semantics, single-owner ownership, and the freed-`code` / dangling-
`applicationId` consequences are specified in the `hub-app-deprovisioning` capability. Deleting an app
SHALL free its unique `code` for re-registration. Cross-BC wiring stays in `@bridges/` per
HR-BRIDGES-001.

The `HubApp` row itself is deleted via the module's existing generated delete path; the `deletedAt`
column documents the intended catalog-history semantics. (Reality note: the catalyst-generated models
are not Sequelize-`paranoid` at runtime, so the `HubApp` delete is physically a hard delete today. The
deliberate asymmetry the deprovisioning capability documents is between the operator-facing catalog row
and the security-sensitive OAuth credentials — not a claim that the `HubApp` row is preserved as a
soft-deleted record.)

#### Scenario: Deletion triggers atomic deprovisioning

- **WHEN** a client deletes a `HubApp` by its `id`
- **THEN** the system removes the `HubApp` and hard-deletes its `OAuthApplication`, `OAuthClient`(s),
  and pivot row(s), and revokes its refresh tokens, all in one transaction (see
  `hub-app-deprovisioning`)
- **AND** a failure in any of those writes rolls the whole deletion back, leaving everything intact

#### Scenario: Deletion frees the code for re-registration

- **WHEN** a `HubApp` is deleted and afterwards a new `HubApp` is registered with the same `code`
- **THEN** the new registration succeeds because the deleted app's `OAuthApplication.code` was hard-
  deleted and no longer occupies the unique `code` namespace
