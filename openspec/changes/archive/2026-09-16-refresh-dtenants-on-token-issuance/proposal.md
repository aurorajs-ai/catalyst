## Why

`dTenants` is the authorization boundary that `@TenantConstraint` / `@TenantPolicy` read, but it is
written only when an account is CREATED or UPDATED. Every business partner creates a brand-new child
tenant (BR-BPP-001), so the tenant a `partner-contact` row lives under is, by construction, newer than
every existing account's cached `dTenants`. Measured on the dev database during the previous change:
**0 of the 3 accounts** holding `businessPartnerPortal.partnerContact.create` had the child tenant of
either seeded partner. Activation of `hasTenant: true` was therefore reverted (commit `beffb8686`), and
the archived change `add-tenant-scope-decorators` recorded the follow-up in its D11: the mechanism is
correct, its input data is not.

This change makes `dTenants` fresh at token issuance — the same place `dPermissions` is already
refreshed — and only then re-activates tenant isolation on `business-partner-portal/partner-contact`.

## What Changes

- **`hasAddChildTenants` becomes a persisted property of `IamAccount`.** Today it is a transient DTO /
  GraphQL input field, read once by the create and update handlers to gate the descendant expansion and
  then discarded (confirmed: absent from `blueprint/iam/account.aurora.yaml` and from
  `iam-drizzle-account.schema.ts`). Without persistence, a later recompute cannot know whether the
  account's scope was meant to include descendants. Declared in the YAML, emitted by the generator, and
  backed by a Drizzle migration.
- **The account loader refreshes `dTenants` alongside `dPermissions`.** A new `refreshTenants` option on
  `IAccountLoader.loadById`, with the same three-value shape (`true` / `'strict'` / absent) and the same
  contracts the permission refresh already honours: recompute from the account's CURRENT direct tenants
  plus their descendants when `hasAddChildTenants` is set, persist only when the snapshot changed, and
  fail soft so token issuance never fails because a denormalization refresh did.
- **The descendant expansion becomes one shared derivation.** It is duplicated verbatim today in
  `iam-create-account.handler.ts:133-150` and `iam-update-account-by-id.handler.ts:160-180`. The loader
  would be a third copy. All three call one function instead.
- **The four token-issuance call sites pass the new option.** The three grants named in the task
  (`PASSWORD`, `REFRESH_TOKEN`, `AUTHORIZATION_CODE` — this codebase has no `CLIENT_CREDENTIALS` grant)
  plus the impersonation flow, which issues a token through the same port and would otherwise hand out a
  session with a stale tenant scope.
- **`business-partner-portal/partner-contact` returns to `hasTenant: true`** and is regenerated, with the
  `.origin` reconciliation procedure the archived design's D10 recorded — including re-pointing the three
  handlers' `#region customizations` to the native positional `account` parameter, because the generated
  transports stop populating `handlerMeta.currentAccount`.
- **The provisioning guard is reinstated and extended.** `assertPartnerTenantInCallerScope` (recoverable
  at `b2c6bc081`) compares the partner's AUTHORITATIVE tenant against the caller's `dTenants` before any
  row is written. It is extended to cover an update that moves a contact to a different
  `businessPartnerId`: today that re-hangs the contact under another tenant, and a later delete of that
  partner deprovisions an account the caller never owned.
- **The isolation acceptance suite is restored** from `b2c6bc081`
  (`partner-contact-tenant-scoping.e2e-spec.ts`, 651 lines, 4 groups).

No **BREAKING** change to a public API: `refreshTenants` is optional and absent means today's behaviour.
`hasAddChildTenants` keeps its existing input name and gains persistence.

## Capabilities

### New Capabilities

- `iam-account-tenant-denormalization`: the contract of the `dTenants` denormalized cache — that
  `hasAddChildTenants` is a persisted property of the account, that `dTenants` is derived from the
  account's direct tenants plus, when the flag is set, their current descendants, and that this single
  derivation is what create, update and the loader refresh all use. No spec owns this contract today;
  `dTenants`'s own YAML description claims only create/update recompute.

### Modified Capabilities

- `account-loader-permission-refresh`: the loader gains a second, independently requested
  denormalization refresh (`refreshTenants`) governed by the same write-only-if-changed and fail-soft
  requirements the capability already states for `dPermissions`, and the same `'strict'` escalation.
- `business-partner-portal-iam-provisioning`: provisioning MUST verify the resolved parent-partner tenant
  against the caller's tenant scope BEFORE writing, on create and on update — including an update that
  changes `businessPartnerId` to a partner outside that scope.
- `tenant-scope-decorators`: the caveat that no aggregate runs `hasTenant: true` is retired.
  `partner-contact` becomes the first activated consumer, which also makes the recorded
  many-to-many-pivot residual consequential again.

## Business rules affected

- **BR-BPP-003** — `extiende`. The `isUser` lifecycle keeps forcing the account's `tenantId` from the
  parent partner, unchanged. A new sibling rule adds the authorization check that MUST run BEFORE that
  forcing: the caller must already hold the partner's tenant in scope. This is an extension, not a
  contradiction — the existing rule's case table is silent on who may name the `businessPartnerId`.
- **BR-BPP-004** — `mantiene`. The `isPrincipal` uniqueness guard is untouched; its handlers are
  regenerated and its call sites must survive the reconciliation.
- **BR-BPP-001** / **BR-BPP-002** — `mantiene`. That each partner provisions its own child tenant is the
  premise this change works from, not something it alters.
- **BR-IAM-USER-001** / **BR-IAM-USER-002** — `mantiene`. Regenerating `iam/account` touches its field
  schema and read surface; the masking of `IamUser`'s sensitive fields and their non-referenceability
  from `where` / `order` / `aggregation` are unaffected. `hasAddChildTenants` is an ordinary boolean, not
  a masked type.

### Nuevas

- en `iam/account` — El alcance de tenants denormalizado se recalcula en cada emisión de token y
  `hasAddChildTenants` decide si incluye descendientes
- en `business-partner-portal/partner-contact` — El tenant del business-partner destino se verifica
  contra el alcance del llamante antes de provisionar, también al cambiar de `businessPartnerId`

No contradiction was found against the catalog: the change extends BR-BPP-003 with a check its own case
table does not cover, and leaves every other matching rule's outcome identical.

## Harness rules applicable

Paths touched: `backend/src/@app/**` (iam/account, o-auth/flows, business-partner-portal),
`backend/src/@api/**` (regenerated partner-contact and iam/account transports),
`backend/src/@bridges/**` (the account loader adapter),
`backend/src/@app/**/domain/**/*.field-schema.ts` (regenerated), `blueprint/**`, `backend/test/**`.

- **HR-CODEGEN-001 COMPLY** — the regenerated `partner-contact` and `iam/account` files are edited in
  place and their `.origin` files reconciled by hand; no parallel module is created.
- **HR-MODULES-001 COMPLY** — no shadow module; the generated modules are the ones modified.
- **HR-PERSISTENCE-001 COMPLY** — the update handler keeps computing its persistence delta with
  `Obj.diffAtomic`. The loader's change DETECTION continues to use `Obj.diff`, which the existing
  `account-loader-permission-refresh` capability already records as outside this rule (the result is
  never written; only its key count is read), and the tenant refresh reuses that same reasoning.
- **HR-BRIDGES-001 / HR-BRIDGES-002 COMPLY** — the refresh logic stays inside IAM's bridge slice; o-auth
  passes a flag through the port and imports no IAM internals.
- **HR-PORTS-001 COMPLY** — `IAccountLoader` remains the port; the new option is part of its contract.
- **HR-FLOWS-001 COMPLY** — `OAuthCreateTokenHandler` keeps the single composite dispatch; no branch is
  duplicated into a controller or resolver.
- **HR-ACL-001 COMPLY** — no `as unknown as` narrowing is introduced. The change REMOVES one: the three
  partner-contact handlers stop reading `handlerMeta?.currentAccount as IamAccount` and read the native
  typed positional parameter instead.
- **HR-BARRELS-001 / 002 / 003 / 004 COMPLY** — the shared derivation and the loader are reached through
  their module barrels; no deep-path import is added.
- **HR-MODGRAPH-001 COMPLY** — `AuthenticationModule` is not touched, so its leaf status is preserved.
- **HR-MODES-001 COMPLY** — the session runs in Framework mode, and this change stays on the solution
  side anyway: it consumes the generator, it does not modify `packages/cli/`.

No `blocking` rule is violated, so generation does not halt.

## Impact

- **Schema / data**: one new non-null boolean column on `iam_account` with a default of `false`, plus its
  Drizzle migration. This is the change's only irreversible step, and the only one this repo's previous
  tenant work did not have to take.
- **Runtime cost**: the tenant refresh loads the whole tenant table once per token issuance, the same way
  the existing create/update expansion already does. It runs only when requested, so request-time JWT
  validation (`local-provider.adapter.ts`, `anonymous-account-loader.adapter.ts`) is unaffected.
- **Behaviour**: after activation, a caller whose tenant scope excludes a `partner-contact` row stops
  seeing it. That is the intent, and it is now satisfiable, which is exactly what it was not before.
- **Code**: `backend/src/@app/iam/account/`, `backend/src/@bridges/iam/account/adapters/`,
  `backend/src/@app/o-auth/flows/application/{create-token,impersonate-token}/`,
  `backend/src/@app/business-partner-portal/`, both regenerated `@api` slices,
  `blueprint/iam/account.aurora.yaml`, `blueprint/business-partner-portal/partner-contact.aurora.yaml`,
  `backend/test/acceptance/business-partner-portal/`.
- **Test discovery gap (carried into design)**: `backend/package.json` restricts Jest to
  `roots: ["src", "../scripts"]`, so the task's declared command `pnpm --filter aurora-back test` does not
  discover `backend/test/acceptance/`. The acceptance suite runs under `test:e2e` with its own config.
