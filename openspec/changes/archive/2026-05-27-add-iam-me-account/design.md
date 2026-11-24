## Context

The admin sidebar (`navigation-data.ts` → `app-sidebar.ts` → `nav-user.ts`) renders a hardcoded user. We want the logged-in user's real name + email. Verified constraints:

- The local-provider access token carries only `aci` (account id) — `jwt-signer.adapter.ts:46`. No name/email client-side.
- `AuthenticatedAccount` (the `req.user` populated during JWT `validate()` via the `ACCOUNT_LOADER` port — `account-loader.port.ts`) already exposes `email`, `username`, and `user { id, name, surname, langId, meta }`, plus roles/tenants/permissions. No `avatar` field.
- There is NO working "my account" read query: `iamCheckPasswordMeAccount` is a stub (`return []`); generic account CRUD is permission-gated.
- The sibling me-ops use `@Auth('iam.account.get')` (permission-gated) — the anti-pattern we avoid.
- `@Auth()` with no permission = authenticated-only (`auth.decorator.ts` variadic + `authorization-permissions.guard.ts:15-17` "if no permissions are defined, allow access"); permissions metadata is read from the resolver/controller CLASS.
- `account` already declares me-ops as `additionalApis` in `blueprint/iam/account.aurora.yaml`. `iam-account.graphql` is in `excludedFiles` (hand-maintained). Frontend `account.graphql.ts` is `@aurora-catalyst-generated`.

## Goals / Non-Goals

**Goals:**
- A dedicated `iamMeAccount` query that returns the authenticated account, authenticated-only.
- Strategy-agnostic: one frontend contract for `local-provider` and `aurora-hub`.
- Sidebar shows the real name + email; hardcoded user removed.

**Non-Goals:**
- Per-user avatar (the `AuthenticatedAccount` lacks it — UI keeps a default).
- Editing the profile; displaying roles/tenants/permissions.
- Touching the stubbed `iamCheckPasswordMeAccount`.
- DB re-fetch of the full Catalyst account shape.

## Decisions

### D1 — Return the request-context account, not a DB re-fetch
`iamMeAccount` returns `req.user` (the `AuthenticatedAccount` the active strategy already loaded), mapped to the `IamAccount` GraphQL shape.
- **Why over `IamFindAccountByIdService(aci)`:** the re-fetch hits the LOCAL DB, which breaks a hub-consumer deploy where the account lives on the HUB. Surfacing `req.user` is strategy-agnostic — that is the entire reason for choosing this approach. Cost: the response is bounded by `AuthenticatedAccount`'s fields (no `avatar`, no `rowId`, no `client`, etc.). That is sufficient for name + email.

### D2 — `@Auth()` authenticated-only (no permission)
The resolver and controller classes use `@Auth()` with no permission argument.
- **Why:** reading your own profile must not require `iam.account.get`. Verified: empty-permission `@Auth()` still enforces a valid JWT (`AuthenticationJwtGuard`) but the `AuthorizationPermissionsGuard` allows any authenticated principal. This is the explicit correction vs the permission-gated `iamCheckPasswordMeAccount`/`iamUpdateMeAccount`.
- Place `@Auth()` on the CLASS (the permissions guard reads metadata from `context.getClass()`).

### D3 — Avatar stays a UI default
`AuthenticatedAccountUser` has no `avatar`. The UI keeps the existing default avatar. Adding `avatar` to the port + both loader adapters is a follow-up, out of scope.

### D4 — CLI-first (additionalApi), then refine
This is a custom read verb on the `account` aggregate, so it follows catalyst-handler-composer Step 0: declare `- path: iam/account/me` (resolverType: query) in `account.aurora.yaml`, run `catalyst load back module --name=iam/account --force`, then refine the scaffold (auth, context account, single-object return). Do NOT hand-write the files. The hand edits are limited to: the refined handler/resolver/controller bodies and the excluded `iam-account.graphql`.

### D5 — Frontend: Port (framework) + Adapter (app), query in the IAM data-access
`iamMeAccount` is tightly coupled to IAM, so its query lives in the IAM bounded context's `account.graphql.ts` (generated, but `@aurora-catalyst-generated` files ARE editable — `.origin` reconciles on regen; the codegen would emit a template version on `--force` which we reject in favor of the hand-tuned argless/minimal one). The shell must not depend on IAM data-access, so we apply Ports & Adapters (mirroring the `AuthenticationService` port + adapter idiom):
- **Port** `CurrentAccountService` (abstract class, `displayName`/`email` signals + `load()`) in `@aurora/modules/authentication` — the framework owns only the contract.
- **Adapter** `CurrentAccountIamAdapter` in `app/.../iam/account/data-access/` — implements the port using the `meAccountQuery`; IAM-coupled, so it lives in app.
- **Wiring** `{ provide: CurrentAccountService, useClass: CurrentAccountIamAdapter }` in `aurora.provider.ts`.
- `app-sidebar.ts` injects the **port** (`CurrentAccountService`), so there is NO `@aurora → app` dependency — dependency inversion resolves it. Rejected: an isolated query/service inside `@aurora` (puts an IAM-coupled query in the framework layer).

### D6 — Single-object return shape
`iamMeAccount` returns a single `IamAccount` (not the `[IamAccount]` array shape the stubbed check-password op uses). The handler maps `AuthenticatedAccount` → `IamAccount`; fields absent from `AuthenticatedAccount` are returned null/omitted, and the frontend selects only what it needs (`email`, `user { name surname }`).

### D7 — `provideAuthenticatedInitializer` (when to trigger `load()`)
The current-account load must NOT live in the sidebar constructor (a UI widget orchestrating session data; timing incidental to the sidebar mounting). Instead a new framework hook `provideAuthenticatedInitializer(cb)` in `@aurora/modules/authentication` — the auth-gated analogue of `provideAppInitializer` — runs callbacks once each time authentication is established. An `effect` on `TokenStore.authenticated()` fires on the `false→true` edge and re-arms on sign-out, covering BOTH requested triggers: (1) successful sign-in, and (2) direct navigation / refresh into an authenticated URL (the `authenticated` signal hydrates synchronously from localStorage). Wiring: `provideAuthenticatedInitializer(() => inject(CurrentAccountService).load())` in `aurora.provider.ts`; the sidebar becomes purely declarative (reads `displayName()`/`email()`). Reusable for any future "run once when authenticated" need (user prefs, feature flags, …). Callbacks run via `runInInjectionContext`, so they may use `inject()`.

## Risks / Trade-offs

- **[Mapping `AuthenticatedAccount` → `IamAccount` is partial]** → Mitigation: the frontend query selects only the fields present (`email`, `username`, `user { name surname }`). Document which `IamAccount` fields `iamMeAccount` guarantees vs leaves null.
- **[Hub-consumer completeness]** → The query works for the consumer only if its `ACCOUNT_LOADER` populates `email` + `user.name`. Mitigation: noted as a follow-up to verify when the consumer deploy becomes active; the local-provider (current focus) populates them.
- **[CLI scaffold may emit a permission/auth default]** → Mitigation: the scaffold is refined in the same task; the spec asserts authenticated-only behavior (no `iam.account.get` requirement).
- **[Adding the additionalApi regenerates account files]** → Mitigation: `excludedFiles` already protects the hand-maintained ones; review the regen diff before accepting (per the project's regen-diff practice).

## Migration Plan

- Additive: a new query + a new additionalApi entry + frontend wiring. No DB migration. No change to existing account operations.
- Rollback: remove the additionalApi entry + scaffolded files + the `iam-account.graphql` query declaration; the frontend reverts to the hardcoded `navigation-data.ts` user.

## Open Questions

- Name composition for display: `user.name` alone vs `user.name + ' ' + user.surname`. Default to `name` + optional `surname` when present.
- Whether the current-account service should be in `@aurora/modules/authentication` (auth-owned) or a dedicated admin-layout service. Lean auth module (the "current user" is an authentication concern), resolve during apply.
