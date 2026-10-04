# IAM (Identity and Access Management)

## Purpose

Core identity and access management domain handling authentication, authorization, and multi-tenancy. Manages user accounts, roles, permissions, and organizational structures (tenants). Implements RBAC (Role-Based Access Control) with denormalized permissions for fast authorization checks.

## Modules

| Module | Responsibility |
|--------|----------------|
| account | Core authentication entity. Manages user/service accounts with OAuth client associations, role assignments, and denormalized permissions for fast authorization. Supports USER (person) and SERVICE (API integration) types. |
| user | User profile and authentication credentials. Stores personal information (name, surname, avatar, mobile), passwords (bcrypt hashed), 2FA secrets, and the password-reset link state (`rememberToken` digest and `rememberTokenExpiresAt`). Serves the public password-reset REST endpoints. |
| role | Role-based access control. Groups permissions into reusable sets assignable to accounts. Supports master roles (system-defined, non-deletable) and custom roles. Controls UI navigation visibility. |
| permission | Fine-grained capabilities for API access control. Each permission represents a specific action (e.g., "Iam.CreateUser"). Organized by bounded context for structured authorization. |
| tag | Lightweight labeling system for categorizing accounts. Simple name-based tags for filtering and grouping without complex taxonomies. |
| tenant | Multi-tenancy organizational units. Represents isolated organizations with hierarchical parent-child relationships. Controls data isolation and cross-organizational access. |
| bounded-context | Registry of application bounded contexts. Defines logical boundaries for organizing modules and their associated permissions. |

## Key Business Rules

- **Account Types**: USER accounts have associated user profiles with personal data; SERVICE accounts are for API integrations without user profiles.
- **Permission Denormalization**: Account permissions are denormalized (flattened from roles) for O(1) authorization checks. Updated automatically when roles change.
- **Master Entities**: Master roles and OAuth clients cannot be deleted to prevent system lockout.
- **Soft Delete**: All entities use soft delete (deletedAt) for audit trail preservation.
- **Password Security**: Passwords are bcrypt hashed (never plain text). 2FA uses TOTP with encrypted secrets.
- **Multi-Tenancy**: Accounts can belong to multiple tenants; denormalizedTenantIds enables fast tenant-scoped queries.

## Main Flows

1. **Account Creation (orchestrated)**: `IamCreateAccountHandler` validates uniqueness of email/username/code, reads the OAuth client (with applications) via the cross-BC port `IIamClientReader` (NOT importing o-auth services directly — see the `catalyst-cross-bounded-context-ports` skill), fetches the requested roles (with permissions), computes `dApplicationCodes` and `dPermissions` server-side, validates that the caller (current account) does not escalate privileges (caller MUST hold every permission being assigned, unless they have `iam.sudo`), expands `tenantIds` with descendants when `hasAddChildTenants` is true, persists the account, and — when `type === 'USER'` — persists the linked `IamUser` profile in a second step sharing the same `operationId` (audit trail).
2. **Account Update (orchestrated)**: `IamUpdateAccountByIdHandler` re-runs uniqueness checks (excluding self), recomputes `dApplicationCodes` via `IIamClientReader` only when `clientId` changes and `dPermissions` only when `roleIds` is provided, re-validates non-escalation, expands child tenants when requested, persists the account diff (`Obj.diff`), and — when the account is `type === 'USER'` and `payload.user` is provided — updates the linked `IamUser` (dropping `password` if it comes empty so the existing hash is preserved).
3. **Authentication**: Validate credentials -> Check account.isActive -> Generate OAuth tokens -> Return denormalized permissions for client caching.
4. **Authorization Check**: Read account.denormalizedPermissions -> Check permission key exists -> Grant/deny access (O(1) lookup).
5. **Password Reset**: two public, rate-limited REST endpoints, no GraphQL. `POST iam/user/forgot-password` always answers `200 true` (no account enumeration): for an active account it stores only the SHA-256 digest of a fresh token in `rememberToken` with its expiry in `rememberTokenExpiresAt` (one live link per user, a new request supersedes the previous one) and emails the link `<OAUTH_SIGN_IN_FRONTEND_URL>/auth/reset-password/<token>` without making the response wait for the mail. `POST iam/user/reset-password` consumes the token in a single atomic statement that also stores the new bcrypt hash, clears the token fields and unlocks the account (`failedLoginAttempts = 0`, `lockedUntil = null`), then revokes every access token, refresh token and hub session of the account; an unknown, used, expired or superseded token answers `400` with `translation: 'iam.error.invalidPasswordResetToken'`. The SPA routes `/auth/forgot-password` and `/auth/reset-password/:token` drive both endpoints.
6. **Role Permission Update**: Modify role permissions -> System auto-updates denormalizedPermissions for all accounts with that role.

> Account creation/update for type=USER ALWAYS happens through `iamCreateAccount` / `iamUpdateAccountById` with the `user` block nested. UIs MUST NOT split the operation into two mutations (`iamCreateAccount` + `iamCreateUser`) — that path is reserved for service accounts or programmatic flows that bring their own user provisioning.

## Dependencies

- **Uses**: o-auth (OAuth clients for account authentication)
- **Used by**: All bounded contexts (permission checks), message (tenant-scoped messaging), support (issue reporter), whatsapp (message sender tracking)

## Technical Notes

- **GIN Indexes**: Arrays (tags, scopes, denormalizedTenantIds) use PostgreSQL GIN indexes for efficient array operations.
- **JSONB for Permissions**: denormalizedPermissions uses JSONB for efficient key existence checks.
- **Additional APIs**: check-unique-username, check-unique-email for validation; update-me for self-service profile updates.
- **Excluded Operations**: Most aggregates exclude raw SQL, upsert, and batch operations for security.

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
for `refreshPermissions` — which happens when the token is issued, that is, at sign-in. A permission
linked mid-session is invisible until the person signs out and signs in again. This is the designed
behaviour, specified in `openspec/specs/account-loader-permission-refresh`; the role detail screen
states it beside the Permissions card.
