# IAM (Identity and Access Management)

## Purpose

Core identity and access management domain handling authentication, authorization, and multi-tenancy. Manages user accounts, roles, permissions, and organizational structures (tenants). Implements RBAC (Role-Based Access Control) with denormalized permissions for fast authorization checks.

## Modules

| Module | Responsibility |
|--------|----------------|
| account | Core authentication entity. Manages user/service accounts with OAuth client associations, role assignments, and denormalized permissions for fast authorization. Supports USER (person) and SERVICE (API integration) types. |
| user | User profile and authentication credentials. Stores personal information (name, surname, avatar, mobile), passwords (bcrypt hashed), the TOTP two-factor state (BR-IAM-USER-017) and the password-reset link state (`rememberToken` digest and `rememberTokenExpiresAt`). Serves the public password-reset REST endpoints. |
| role | Role-based access control. Groups permissions into reusable sets assignable to accounts. Supports master roles (`isMaster`, system-defined; see Technical Notes) and custom roles. Controls UI navigation visibility. |
| permission | Fine-grained capabilities for API access control. Each permission represents a specific action (e.g., "Iam.CreateUser"). Organized by bounded context for structured authorization. |
| tag | Lightweight labeling system for categorizing accounts. Simple name-based tags for filtering and grouping without complex taxonomies. |
| tenant | Multi-tenancy organizational units. Represents isolated organizations with hierarchical parent-child relationships. Controls data isolation and cross-organizational access. |
| bounded-context | Registry of application bounded contexts. Defines logical boundaries for organizing modules and their associated permissions. |

## Dependencies

- **Uses**: o-auth (OAuth clients for account authentication)
- **Used by**: All bounded contexts (permission checks), message (tenant-scoped messaging), support (issue reporter), whatsapp (message sender tracking)

## Technical Notes

- **GIN Indexes**: Arrays (tags, scopes, denormalizedTenantIds) use PostgreSQL GIN indexes for efficient array operations.
- **JSONB for Permissions**: denormalizedPermissions uses JSONB for efficient key existence checks.
- **Additional APIs**: check-unique-username, check-unique-email for validation; update-me for self-service profile updates.
- **Excluded Operations**: Most aggregates exclude raw SQL, upsert, and batch operations for security.
- **Physical delete**: `deletedAt` columns exist on most aggregates (Sequelize legacy), but deletion is a real `DELETE` (`executeDelete` of the base Drizzle repository); nothing reads or writes `deletedAt`.
- **Master roles (declared intent, not enforced)**: `role.isMaster` is described in the YAML as protecting system roles from deletion, but no delete handler checks it (`iam-delete-role-by-id.handler.ts`); the same holds for OAuth clients in `o-auth`.
- **Password and 2FA storage**: passwords are bcrypt hashes. TOTP follows RFC 6238 (HMAC-SHA1, 6 digits, 30 s step, ±1 step window); the secret is an `encrypted` column (RSA-wrapped AES-256-GCM, masked on every read) and recovery codes are stored only as SHA-256 digests (BR-IAM-USER-012, BR-IAM-USER-017).
- **Authorization check**: a request reads `dPermissions` from the account and checks that the permission key exists (O(1) lookup); the snapshot is refreshed only at token issuance (BR-IAM-ACCOUNT-007).
- **Account creation (orchestration)**: `IamCreateAccountHandler` reads the OAuth client (with its applications) through the cross-BC port `IIamClientReader` — never importing o-auth services directly, see the `catalyst-cross-bounded-context-ports` skill — fetches the requested roles with their permissions, computes `dApplicationCodes` and `dPermissions` server-side (BR-IAM-ACCOUNT-012), expands `tenantIds` with descendants when `hasAddChildTenants` is true (BR-IAM-ACCOUNT-015), persists the account and, when `type === 'USER'`, persists the linked `IamUser` in a second step sharing the same `operationId` (audit trail).
- **Account update (orchestration)**: `IamUpdateAccountByIdHandler` recomputes `dApplicationCodes` through `IIamClientReader` only when `clientId` changes and `dPermissions` only when `roleIds` is provided (BR-IAM-ACCOUNT-017), expands child tenants when requested (BR-IAM-ACCOUNT-015), persists the diff (`Obj.diff`) and, for a USER account with `payload.user`, updates the linked `IamUser`.
- **`dAncestorTenants`**: persisted, client-read-only array on `account` holding the ancestors (parent up to the root) of the account's DIRECT tenants, deduplicated and excluding the direct tenants themselves. It does not depend on `hasAddChildTenants`. It follows the lifecycle of `dTenants`: recalculated by one shared derivation (`iamResolveAccountAncestorTenants`) on account create, on an update that touches the tenant scope, and at every token issuance (written only when it changed). The walk runs in memory with a visited set, so a self-parented tenant or a `parentId` cycle ends it, and a `parentId` naming no tenant ends that branch. The principal (`AuthenticatedAccount`) carries it. It is visibility data only: it is never an authorization boundary or a data scope, and tenant scoping keeps reading `dTenants`.
- **One mutation per USER account**: creation and update of a `type=USER` account ALWAYS go through `iamCreateAccount` / `iamUpdateAccountById` with the `user` block nested. UIs MUST NOT split the operation into two mutations (`iamCreateAccount` + `iamCreateUser`) — that path is reserved for service accounts or programmatic flows that bring their own user provisioning.
- **Authentication (orchestration)**: validate credentials → check `isActive` → decide whether a second factor is needed → create the hub session; OAuth tokens are issued later by the authorization code flow (see `o-auth`), which refreshes the denormalized permissions. Laws: BR-IAM-USER-003, BR-IAM-USER-004, BR-IAM-USER-014, BR-IAM-USER-015, BR-IAM-ACCOUNT-007.
- **Password reset (orchestration)**: two public, rate-limited REST endpoints, no GraphQL. `POST iam/user/forgot-password` stores the token digest in `rememberToken` with its expiry in `rememberTokenExpiresAt` and emails the link `<OAUTH_SIGN_IN_FRONTEND_URL>/auth/reset-password/<token>`; `POST iam/user/reset-password` consumes it in one atomic statement and answers an invalid token with `400` and `translation: 'iam.error.invalidPasswordResetToken'`. The SPA routes `/auth/forgot-password` and `/auth/reset-password/:token` drive both endpoints. Laws: BR-IAM-USER-006, BR-IAM-USER-007, BR-IAM-USER-008.
- **Two-factor authentication (TOTP, orchestration)**: availability is the environment switch `IAM_TWO_FACTOR_ENABLED` (only the string `true` enables it); the `tools` key-value `iam.twoFactor.required` turns on the mandatory policy. State lives on the `IamUser` row (`isTwoFactorAuthenticationEnabled`, the encrypted secret, `twoFactorAuthenticationLastUsedStep`, `twoFactorAuthenticationFailedAttempts`, `twoFactorAuthenticationLockedUntil`, the recovery-code digests and the sign-in challenge digest with its expiry). IAM answers sign-in through the `OAUTH_SECOND_FACTOR` port (see `o-auth`). Every verification runs in one transaction that locks the user row, so concurrent submissions cannot reuse a code, spend a recovery code twice or skip the lockout. Thresholds: `IAM_TWO_FACTOR_MAX_ATTEMPTS` (default 5) and `IAM_TWO_FACTOR_LOCK_SECONDS` (default 900). Self-service operations on `iam/account`, all taking the target from the token (`@Auth()`): `me-two-factor`, `enroll-two-factor-me`, `activate-two-factor-me`, `disable-two-factor-me`, `regenerate-two-factor-recovery-codes-me`. Laws: BR-IAM-USER-010 to BR-IAM-USER-015, BR-IAM-USER-017.
- **Two-factor reset (administrator)**: `iam/account/reset-two-factor` requires `iam.account.resetTwoFactor`, seeded with `roleIds: []` like every permission. It is the recovery path for a user who lost the device and every recovery code, and for secrets that stopped decrypting after the OAuth key pair was replaced. The admin account form shows the "Reset 2FA" action to holders of that permission; the 2FA flag is not editable there. Law: BR-IAM-ACCOUNT-011.

## Seeded permissions need a manual role assignment

Every bounded context seeds its permissions with `roleIds: []` **on purpose** (see any
`<bc>.seed.ts`). Linking a permission to a role is a human decision, taken in the IAM panel. No
process does it automatically, and none should.

Nothing fails when the step is pending, so the gap is easy to miss. The measured incident was a
bounded context that shipped three changes with its 88 permissions assigned to no role: its section
never appeared in the sidebar, because navigation filters on the BC's `<bc>.access` permission. The
symptom is worse on a screen whose controls are permission-gated — the screen paints nothing and
looks broken.

### 1. List the permissions that have no role

Run this from the `backend/` directory. It reads the database and writes nothing:

```bash
pnpm exec tsx scripts/iam/permissions-without-role.ts
```

It prints the orphan permissions grouped by bounded context, and exits non-zero when it finds any.
Run it after delivering a change that seeds new permissions. It stays silent once every permission
has a role, so the output means something when it appears.

### 2. Assign them to a role — a person does this

1. Open the IAM panel, Roles, and the role you want.
2. Use the **Link** dialog of the Permissions card.
3. Set the page size to **All**, so the whole set is selected at once instead of page by page.

### 3. Sign out and sign in again

`denormalizedPermissions` is a snapshot on the account, recomputed only when the account loader asks
for `refreshPermissions` — which happens when the token is issued, that is, at sign-in
(BR-IAM-ACCOUNT-007). A permission
linked mid-session is invisible until the person signs out and signs in again. This is the designed
behaviour, specified in `openspec/specs/account-loader-permission-refresh`; the role detail screen
states it beside the Permissions card.
