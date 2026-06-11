## MODIFIED Requirements

### Requirement: Atomic OAuth provisioning on app registration

Registering a `HubApp` SHALL provision its `o-auth` identity AND its per-app IAM bounded context and
permission in a single all-or-nothing Sequelize transaction that wraps SEVEN writes: the `HubApp`
record, an `OAuthApplication`, an `OAuthClient` with grant type `AUTHORIZATION_CODE`, the
`OAuthApplicationClient` pivot linking the two, the per-app `IamBoundedContext` (`name = code`), the
dynamic IAM permission `<code>.access` tied to that bounded context, and the `permission_role`
attaching that permission to the bootstrap `Administrator` role. Before the bounded-context and
permission writes, the transaction SHALL run a namespace-collision guard: an explicit pre-write
existence check (via the cross-BC write ports) that throws an operator-clear error when `code` collides
with an existing bounded-context name or when `<code>.access` collides with an existing permission name
— there is no database-level unique index on either `name`, so the guard SHALL NOT rely on a constraint
violation. If the guard throws, or if ANY of the seven writes fails, the entire registration SHALL roll
back, leaving no `HubApp`, no orphan `o-auth` records, and no orphan bounded context, permission, or
attachment. There SHALL be no partial / pending / retry state. The transaction originates in the HUB
create handler and travels into `o-auth` through the cross-BC provisioning port and into `iam` through
the cross-BC bounded-context and permission write ports (all ports accept the transaction context;
repositories honor `repositoryOptions.transaction`). Cross-BC wiring stays in `@bridges/` per
HR-BRIDGES-001. The three IAM writes extend the original four-write invariant; the per-app
bounded-context and permission lifecycle is specified in full in the `hub-per-app-access` capability.
The admin attach SHALL be best-effort-idempotent: when the `Administrator` role is absent, the attach
no-ops without failing the transaction.

#### Scenario: All seven writes succeed

- **WHEN** an operator registers a `HubApp` with a valid `code`, `name`, `url`, and `redirectUri` in an
  environment where the `Administrator` role exists and `code` collides with no existing name
- **THEN** the system commits one transaction containing the `HubApp`, an `OAuthApplication` (with
  `code` equal to `HubApp.code`), an `OAuthClient` (`AUTHORIZATION_CODE`), the `OAuthApplicationClient`
  pivot, the per-app `IamBoundedContext` (`name = code`), the IAM permission `<code>.access` tied to
  that bounded context, and a `permission_role` attaching that permission to the `Administrator` role
- **AND** the `HubApp.applicationId` references the created `OAuthApplication`

#### Scenario: A downstream OAuth or IAM write fails — full rollback

- **WHEN** the `OAuthClient`, pivot, per-app bounded context, per-app permission, or admin attach write
  fails during provisioning
- **THEN** the transaction rolls back and no `HubApp` row is persisted
- **AND** no `OAuthApplication`, `OAuthClient`, pivot, `IamBoundedContext`, IAM permission, or
  `permission_role` row remains
- **AND** the operator receives an error, not a half-registered app

#### Scenario: Colliding code fails the whole registration

- **WHEN** an operator registers a `HubApp` whose `code` collides with an existing bounded-context name
  or whose `<code>.access` collides with an existing permission name
- **THEN** the namespace-collision guard throws an operator-clear error and the transaction rolls back
- **AND** no `HubApp`, OAuth record, bounded context, or permission row is persisted

#### Scenario: No pending state on failure

- **WHEN** provisioning fails for any reason
- **THEN** the system does NOT persist a `HubApp` in a "pending OAuth" or "retry" state — registration
  is atomic, all-or-nothing
