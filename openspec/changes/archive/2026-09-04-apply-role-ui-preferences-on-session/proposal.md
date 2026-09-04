## Why

`IamRole` carries two UI preference fields — `defaultRedirection` and `hasHiddenVerticalNavigation` —
that are modeled in the database, exposed on the GraphQL `IamRole` type, delivered to the client on
every request through `req.user`, and editable in the Role admin CRUD, yet **no runtime consumer
exists**: every signed-in user lands on `/` and every user sees the same expanded sidebar. The
preference is data the operator can already configure and the product silently ignores, which reads
as a bug rather than a missing feature. Wiring it now also removes the trap the previous Aurora fell
into — redirection implemented inline in the sign-in form only, so an impersonated session never
honored it.

## What Changes

- The `CurrentAccountService` port gains the role-derived session surface it lacks:
  `defaultRedirection` (the first non-null role value, unvalidated), `hasHiddenVerticalNavigation`
  (an OR across the session's roles, `null` treated as `false`), and `loaded` (a readiness latch that
  each `load()` resets and each settled `load()` — success OR failure — raises).
- The `iamMeAccount` query selection is extended with `roles { id defaultRedirection
  hasHiddenVerticalNavigation }`, and the generated typed-document types are regenerated.
- A single framework-level landing resolver in `@aurora/modules/authentication` computes the landing
  URL and applies the sidebar preference. It is invoked at the three points where a session is
  materialized — successful local login, start of impersonation, end of impersonation — never on
  cold boot, transparent refresh, or guard-driven recovery.
- Redirection precedence becomes explicit: a validated `?redirectURL=` beats the first role with a
  validated `defaultRedirection`, which beats `/`.
- The `isSafeRedirectPath` check stops being a private const of `login-form.ts` and becomes a shared
  exported helper of the authentication module, so the role-provided value is validated by exactly
  the same rule as the query-param one. External absolute URLs are ignored (they fall through to the
  next precedence step), even though the field's description allows storing them.
- When any role of the session sets `hasHiddenVerticalNavigation`, the sidebar is collapsed once per
  session materialization. The sidebar and its trigger stay rendered (sign-out lives inside it) and
  the user's later choice, persisted in the `sidebar_state` cookie, is respected.
- Navigation is sequenced behind the account load: the resolver waits for `loaded` before deciding,
  so the landing route is never computed against an empty or stale account.
- No backend change. No `packages/cli` change. The OAuth `?continue=` branch of the sign-in form is
  untouched.

## Capabilities

### New Capabilities

- `frontend-role-ui-preferences`: how the client resolves and applies the role-provided UI
  preferences of a session — landing-URL precedence, safe-path validation, the readiness gate that
  sequences navigation behind the account load, the three session-materialization points that trigger
  it, and the collapsed-on-entry sidebar rule.

### Modified Capabilities

- `frontend-local-provider-login`: post-login navigation is no longer "always `/`". The stale
  requirement that fixes the landing route to `/` is removed and replaced by one that states the real
  precedence, and the sign-in scenario that asserted `router.navigate(['/'])` is restated in terms of
  the resolved landing route.
- `frontend-current-user-display`: the `CurrentAccountService` port surface grows the role-preference
  signals and the per-load readiness signal, the `iamMeAccount` selection grows the `roles` block, and
  the framework-default anonymous adapter must satisfy the widened contract.
- `frontend-account-impersonation`: starting and ending an impersonation apply the new session's role
  UI preferences, instead of always navigating to `/`.

## Business rules affected

- `BR-IAM-ACCOUNT-001` — mantiene. `dPermissions` keeps being recomputed on token issuance; this
  change reads the roles delivered alongside it and never recomputes or persists anything.
- `BR-OAUTH-CREDENTIAL-001` — mantiene. The anti-escalation vetoes stay server-side and untouched;
  only the client-side landing after an accepted impersonation changes.
- `BR-OAUTH-CREDENTIAL-002` — mantiene. The impersonation credential is still access-token-only and
  non-renewable; the landing resolver issues no grant.
- `BR-OAUTH-CREDENTIAL-003` — mantiene. The audit row is written by the backend; unchanged.
- `BR-OAUTH-AUTHCODE-005` — mantiene. Backend `redirect_uri` validation is a different surface; the
  client-side safe-path check added here is its analogue for an internal route, not a replacement.
- `BR-OAUTH-HUBSESSION-002` — mantiene. Same-origin validation of `post_logout_redirect_uri` is
  untouched; the landing resolver never navigates the browser out of the SPA.
- `BR-HUB-APP-004`, `BR-HUB-APP-016` — mantiene. Server-side permission enforcement is authoritative:
  a role whose `defaultRedirection` points at a route the session cannot open is bounced once by the
  existing permission guard, exactly as any other forbidden navigation.

### Nuevas

- BR-IAM-ROLE en `iam/role` — Precedencia de la redirección tras materializar sesión: `redirectURL`
  validado > primer rol con `defaultRedirection` validado > `/`; solo rutas internas.
- BR-IAM-ROLE en `iam/role` — La navegación vertical se pliega al entrar cuando algún rol de la
  sesión declara `hasHiddenVerticalNavigation`; a partir de ahí manda el usuario.

## Harness rules applicable

- `HR-PORTS-001` — **COMPLY**. The new landing resolver lives in `@aurora` and depends only on the
  `CurrentAccountService` port, the router, and the vendored `HlmSidebarService` from `libs/ui`
  (already imported by 27 files under `@aurora`). No IAM query, type, or vocabulary enters `@aurora`:
  the `roles` selection and its narrowing stay in the app-side IAM adapter.
- `HR-BARRELS-003` — **COMPLY** (informational). The new helper and service are exported from
  `@aurora/modules/authentication/index.ts` and consumed through that declared barrel alias; no
  deep-path import to an implementation file is introduced.
- `HR-BARRELS-002` — **COMPLY**. No `@bridges` module is touched; the rule's consumption/wiring split
  is not exercised by this change.
- `HR-CODEGEN-001` — **COMPLY**. `account.graphql.ts` carries the `@aurora-catalyst-generated` header
  and is edited in place (case 3 of its matrix: a hand-tuned operation that diverges from the
  template's output). No parallel "custom" file is created.
- `HR-MODES-001` — **COMPLY**. The generalization is deliberate framework work in `@aurora` (one
  resolver consumed by three call sites), not a defensive loop bolted onto solution code; the app-side
  edits stay minimal and specific.

## Impact

**Frontend framework (`frontend/src/@aurora/modules/authentication/`)**

- `shared/current-account.service.ts` — port contract widened.
- `shared/adapters/anonymous-current-account.adapter.ts` — must implement the widened contract.
- `shared/adapters/authentication-aurora-adapter.service.ts` — `reMaterializeSession()` delegates to
  the resolver instead of `router.navigate(['/'])`.
- new: the landing resolver service and the shared safe-redirect-path helper, plus their barrel
  exports. **Fix round 1**: the resolver imports NO Spartan UI library (see `design.md` Decision 4)
  — it exposes a `sidebarCollapseRequested` intent signal instead of calling `HlmSidebarService`
  directly.

**Frontend app (`frontend/src/app/`)**

- `domains/admin/apps/iam/account/adapters/current-account.adapter.ts` — populates the new signals
  from `iamMeAccount.roles`; **fix round 1**: `load()` now pipes through `switchMap` so the latest
  request always wins over a stale, out-of-order response.
- `domains/admin/apps/iam/account/data-access/account.graphql.ts` — `meAccountQuery` selection.
- `domains/auth/sign-in/login-form.ts` — default branch of `handlePostLoginNavigation`; the local
  `isSafeRedirectPath` const is replaced by the imported shared helper.
- `domains/admin/layout/sidebar/app-sidebar.ts` — **new in fix round 1**: consumes
  `LandingResolverService.sidebarCollapseRequested()` and applies it through the `HlmSidebarService`
  it now injects, acknowledging the intent afterward.
- `aurora.types.ts` — regenerated by `pnpm graphql:types`.

**Not affected**

- Backend: `iamMeAccount` already returns `req.user` with the roles mapped by
  `iam-account-loader.adapter.ts`; `openspec/specs/iam-me-account` needs no delta.
- `packages/cli`: no generator or template change.
- `SessionRecoveryCoordinatorService`: its "never navigate from `recoverForGuard`" contract is
  preserved verbatim.
- `libs/ui/sidebar`: consumed through its existing public API (`setOpen`), not modified.

**Risk surface**: redirect handling and the authentication module — the diff is inside the project's
security surface, so a `/security-review` pass is mandatory before the tier review.
