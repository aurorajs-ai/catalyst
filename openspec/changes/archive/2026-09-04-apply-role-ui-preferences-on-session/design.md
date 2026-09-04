## Context

See `proposal.md` — Why. The constraints that shape the approach, all verified in the current code:

- The backend already ships the data. `mapToAuthenticatedAccount` in
  `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts` maps
  `roles: [{ id, name, defaultRedirection, hasHiddenVerticalNavigation }]` onto `req.user`, and
  `iamMeAccount` returns `req.user` unchanged. Nothing on the server needs to move. Note the mapped
  role shape has no `rowId`, so the GraphQL selection must stay within those fields.
- The client throws the data away. `meAccountQuery` selects only `email`, `username`, `dPermissions`
  and `user { name surname }`, and the `CurrentAccountService` port exposes no role surface at all.
- Three places materialize a session today, and only one of them thinks about where the user lands:
  `login-form.ts#handlePostLoginNavigation` (honors `?redirectURL=`), and
  `AuthenticationAuroraAdapterService#reMaterializeSession` — shared by `impersonate()` and
  `stopImpersonation()` — which hardcodes `router.navigate(['/'])`.
- `AuthenticatedInitializerRunner` fires `CurrentAccountService.load()` on the `false → true` edge of
  `TokenStore.authenticated()` and on cold boot; an impersonation swap produces no edge, which is why
  `reMaterializeSession` calls `load()` itself.
- `SessionRecoveryCoordinatorService.recoverForGuard()` never navigates, by contract: it runs inside
  `canActivate`, so forcing a route would cancel the navigation the guard is resolving.
- `frontend/src/app/app.routes.ts` redirects `''` to `dashboard`, and `permission.guard.ts`
  deliberately bounces a denied route to `/`.
- `HlmSidebarService` (vendored, `frontend/libs/ui/sidebar/`) exposes `open`, `state`, `setOpen`,
  `toggleSidebar`, and persists the collapsed state in the `sidebar_state` cookie for 7 days.
  `isMobile` is private, matchMedia-driven.

## Goals / Non-Goals

**Goals:**

- One place computes the landing route, so a fourth session-materialization point cannot forget it.
- The role-provided value passes the SAME safe-path check as the query-parameter one.
- Navigation is deterministic with respect to the account load — never a race.
- Every adapter of the port keeps compiling and behaving sensibly, including the anonymous one.

**Non-Goals:**

- A landing guard on route `''`. Rejected — see Decision 1.
- Hiding the sidebar or its trigger, an icon rail, or re-collapsing on each navigation. The flag means
  "start collapsed", not "stay collapsed" (see the capability spec).
- Any backend change, any `packages/cli` change, and any change to the OAuth `?continue=` branch.
- Changing `permissionsLoaded` semantics or the sidebar/permission-guard readiness behavior built on
  it.

## Decisions

### Decision 1 — One resolver in `@aurora/modules/authentication`, called at the three materialization points

A single framework-level service (root-provided, in
`frontend/src/@aurora/modules/authentication/shared/`) owns two things: resolving the landing URL from
the loaded account and raising the sidebar-collapse intent (see Decision 4, revised in fix round 1). It
exposes a pure resolution function for the precedence (unit-testable with no Angular machinery) and one
`apply`-style entry point that re-arms the account's readiness itself, waits for it, raises the intent
if warranted, and navigates. It is invoked from exactly three call sites:
`login-form.ts#handlePostLoginNavigation` (default branch only), and `impersonate()` /
`stopImpersonation()` through `reMaterializeSession()`.

Why not a landing guard on `''`: the app-level route `'' → dashboard` plus `permission.guard.ts`
bouncing denied routes to `/` would put a redirecting guard directly in a loop with the bounce, and
"redirect every time the user visits `/`" is not the requirement — the requirement is "redirect when a
session becomes active". A one-shot at materialization expresses that exactly.

Why not inline in the sign-in form (the previous Aurora's shape): it is precisely what made
impersonation forget the preference. The regression this change removes must not be re-introduced by
its own implementation.

`HR-PORTS-001` — the resolver lives in `@aurora` and depends ONLY on the `CurrentAccountService` PORT
and the router. **Correction (fix round 1, post dual-review):** the original text here claimed
`HlmSidebarService` was "already imported by 27 files under `@aurora`" to justify importing it from
this service too. Measured against the actual tree, that was false — grepping
`@spartan-ng/helm/sidebar` under `src/@aurora` before this change returns ZERO matches (the 27–30
count conflated it with `@spartan-ng/helm/*` in general, across many unrelated components). The
consequence was measured in the production build: importing the sidebar service pulled the whole
Spartan sidebar module from the LAZY admin-layout chunk into the EAGER initial bundle (+82 kB,
exceeding the 1.1 MB soft budget) — because the concrete `AuthenticationService` adapter that reaches
this resolver is instantiated eagerly, at bootstrap, by `provideEnvironmentInitializer` in
`authentication.provider.ts`. The fix: `LandingResolverService` imports NO Spartan UI library at all.
See the revised Decision 4.
`HR-BARRELS-003` — the service and the helper are exported from the module's `index.ts` and consumed
through the declared alias, never by deep path.

### Decision 2 — Precedence, and the safe-path helper promoted to the module surface

Precedence: validated `?redirectURL=` > first role with a validated `defaultRedirection` (server
order) > `/`. A value that fails validation falls through to the next step instead of aborting.

`isSafeRedirectPath` is today a private const in `login-form.ts`. It moves to its own file in
`authentication/shared/` and is exported from the module barrel; `login-form.ts` imports it (its
`isSafeContinueUrl` keeps using it internally, unchanged). This is the declarative move: one rule, one
implementation, two callers — not a new validation layer.

External absolute URLs are deliberately ignored even though `defaultRedirection`'s description allows
storing them. Honoring them would turn a role field editable in the admin CRUD into an open-redirect
primitive, which is the exact hazard `BR-OAUTH-AUTHCODE-005` and `BR-OAUTH-HUBSESSION-002` guard
against on the server. Accepting only internal paths keeps the client's behavior consistent with them.
Alternative considered — supporting external URLs behind an allowlist: rejected as unrequested scope
with a real security cost.

### Decision 3 — `loaded` is a re-armable latch, not a one-way flag

The port gains `loaded: Signal<boolean>`, and `load()` sets it to `false` on entry and to `true` when
the query settles (success OR error). The re-arm is load-bearing, not cosmetic: on an impersonation
swap, `load()` is called while a PREVIOUS account is already loaded. A one-way flag (the shape
`permissionsLoaded` has) would already read `true`, the resolver would navigate immediately, and the
landing route would be computed from the session the operator just left.

`permissionsLoaded` keeps its current one-way semantics untouched: the sidebar and the permission
guard depend on it, and resetting it mid-session would blank the navigation and stall guards. Two
signals with different lifetimes is the honest model — one answers "have permissions ever resolved",
the other "has THIS load settled".

The resolver awaits readiness by observing the signal via a self-destroying `effect()` created against
the service's own injector; a failing query still settles, so the wait always terminates for the IAM
adapter (its `load()` catches and completes) and immediately for the anonymous adapter (`loaded` is
constant `true`).

Alternative considered — making `load()` return a Promise/Observable: a larger port change that every
adapter and every existing caller (`aurora.provider.ts`, the recovery coordinator) would have to
absorb, for no behavior the latch does not already give.

**Revision (fix round 1, post dual-review) — the resolver OWNS the re-arm, and the wait is NOT a
shared observable.** The original shape built ONE `toObservable(this.currentAccount.loaded)` in the
service's constructor and reused it across every `apply()` call. `toObservable` is backed by a
`ReplaySubject(1)` fed by an asynchronous effect — measured consequence: because `LandingResolverService`
is constructed at bootstrap (the eager `AuthenticationService` provider reaches it transitively), that
subject already buffers a stale `true` by the time the first real materialization happens, and
`reMaterializeSession()`'s synchronous `load(); apply(null)` gave the internal effect no chance to
flush in between — `apply()` read the BUFFERED `true` and navigated using the OUTGOING session's
`defaultRedirection`/`hasHiddenVerticalNavigation`, not the new one. A second, independently reachable
instance: after a PASSWORD-strategy sign-out (an in-page transition; nothing resets `loaded`), a second
sign-in in the same page load could land on the FIRST user's role redirection, because
`AuthenticatedInitializerRunner`'s edge-triggered `load()` runs asynchronously, AFTER
`handlePostLoginNavigation` had already subscribed to the shared, already-buffered-true observable.

The fix: `apply(explicitRedirect)` calls `this.currentAccount.load()` itself, FIRST, synchronously —
re-arming the latch to `false` before anything can observe it — and THEN creates a fresh,
self-destroying `effect()` (not a cached/shared observable) that watches `loaded()`, destroys itself
the moment it turns `true`, and only then reads `defaultRedirection()` / `hasHiddenVerticalNavigation()`
(inside `untracked(...)`) and navigates. Call sites simplify accordingly:
`reMaterializeSession()` becomes `this.landingResolver.apply(null)` — it no longer calls `load()`
itself, because a second, uncoordinated call there would race the resolver's own re-arm. The
duplicate `load()` request that still happens on first sign-in (the initializer's edge-triggered call
AND the resolver's own call inside `apply()`) is harmless: see Decision 7 (fix round 1) — `load()`'s
`switchMap` semantics guarantee only the LATEST request's response is ever applied, regardless of which
one settles last.

Why a fresh, PER-CALL `effect()` rather than `toObservable(...)` (even a per-call instance, not the
shared one the bug above describes): `toObservable` registers its internal watcher on the ROOT
`DestroyRef` by default (it takes a `manualCleanup: true` option specifically to opt OUT of that), so
a per-call instance would leak one live watcher, for the rest of the app's lifetime, on every single
materialization. An `effect()` destroys its own watcher the moment it fires — `ref.destroy()` inside
its own callback is supported — so nothing accumulates.

**Bounded wait (fix round 2).** A load that never settles at all — neither success nor a caught
failure, e.g. a genuinely stalled network request (`catchError` only sees EMITTED errors) — would
otherwise leave the effect waiting forever: the user stranded on the screen that started the session,
and for an impersonation transition, with the credential already swapped underneath them. `apply()`
also starts a `setTimeout(LANDING_WAIT_TIMEOUT_MS)` (15 seconds) alongside the effect; whichever fires
first destroys BOTH (the effect via `ref.destroy()`, the timer via `clearTimeout`) so exactly one of
them ever runs the settle logic. On timeout, the resolver navigates using ONLY the explicit redirect
(or `/`) — never `defaultRedirection()`, which it has no settled data to trust — and raises no sidebar
intent, for the same reason.

### Decision 4 — The sidebar rule uses the user's own mechanism, applied by a lazy-loaded consumer

**Revised in fix round 1 (post dual-review) — see the Decision 1 correction above.** The original
shape had the resolver call `HlmSidebarService.setOpen(false)` directly. That put a Spartan UI library
import inside `@aurora/modules/authentication`, and because the resolver is reachable from the eager
root `AuthenticationService` provider, it moved the whole sidebar module into the EAGER initial bundle
— a real, measured cost (+82 kB, crossing the build's soft budget), not a hypothetical one.

The fix inverts the dependency: `LandingResolverService` exposes a one-shot INTENT signal,
`sidebarIntent: Signal<{ kind: 'collapse' } | { kind: 'restore'; open: boolean } | null>`, plus
`acknowledgeSidebarIntent(ack?: { previousOpen: boolean }): void` to clear it (and, for `collapse`,
record the state from just before the force).

`AppSidebar` (`frontend/src/app/domains/admin/layout/sidebar/app-sidebar.ts`) — the sidebar's own root
component, already living inside the LAZY admin-layout chunk — is the consumer: a constructor
`effect()` watches `sidebarIntent()`. On `collapse`, it snapshots `HlmSidebarService.open()` (the
CURRENT state, from BEFORE this force), reports it back via `acknowledgeSidebarIntent({ previousOpen })`
— order matters, the resolver must learn the pre-force state, never the post-force one — then calls
the SAME `setOpen(false)` the user's own toggle calls. On `restore`, it applies `setOpen(intent.open)`
first, then acknowledges (nothing to report back). `AppSidebar` did not already inject
`HlmSidebarService` (only the sibling `NavUser` leaf did, for menu positioning — an unrelated concern,
a poor fit for this policy), so this is a new, single, well-scoped injection at the sidebar's own root,
not a second import path added on top of an existing one. Because the intent lives in a signal (not a
one-shot call), it survives `AppSidebar` being constructed AFTER the navigation that raised it — the
normal case on first sign-in, since the operator only enters the admin shell once `apply()` has
already navigated there.

**Revised again (fix round 2, post `/code-review`) — cross-account cookie spillover, and the intent
leak.** Two findings against the fix-round-1 shape, both measured against production behavior, not
hypothetical:

1. *Cookie spillover across accounts.* `setOpen(false)` persists the `sidebar_state` cookie for 7
   days. An operator who impersonates a hidden-nav account got THEIR OWN sidebar force-collapsed for
   a week after `stopImpersonation()`, even though no role of their OWN ever asked for that — the
   force from the impersonated session's materialization leaked into the operator's own, unrelated
   one. A plain boolean intent cannot express "undo a force that was never the user's choice" — it
   can only ever say "collapse", never "give back what was there before".
2. *Intent leak across materializations.* The intent signal was set to `true` and left there
   until SOMETHING acknowledged it. A role redirection that leaves the admin layout entirely (e.g.
   `/signed-out`) mounts no `AppSidebar`, so nothing ever consumes it — the stale `true` would then
   apply to whichever `AppSidebar` mounts NEXT, for an entirely unrelated later session.

The fix for (2): `apply()` resets `sidebarIntentSig` to `null` at the very TOP, before `load()` — an
unconsumed intent from a materialization that never reached the admin layout is discarded, not
carried forward. The fix for (1): the discriminated union above. The resolver remembers
`openStateBeforeForcedCollapse: boolean | null` in memory (set once, by the FIRST `collapse` ack after
it was last cleared — a SECOND consecutive forced collapse must not overwrite it with an
already-forced `false`, which would not be the user's real preference). At a materialization whose
session does NOT request a collapse: if a snapshot is pending, the resolver emits
`{ kind: 'restore', open: snapshot }` and clears it, handing the user's real preference back; if no
snapshot is pending, it emits nothing (the ORIGINAL "user's cookie keeps ruling" behavior, unchanged).

The sidebar and its trigger stay rendered because sign-out lives at the bottom of the sidebar; hiding
it entirely would strand a "kiosk" role with no way out. Mobile needs no special case: `setOpen` does
not touch `openMobile`, and the mobile drawer is closed by default.

Cold boot deliberately does NOT re-apply the rule, and raises no intent (the resolver's `apply()` is
never called there — see the "Role preferences are applied once per session materialization"
requirement). The `openStateBeforeForcedCollapse` snapshot lives in memory only, so it does NOT
survive a cold boot either — a reload with a pending forced-collapse snapshot simply starts clean
(the cookie still carries whatever state the last force left it in, and the user's own toggle governs
from there). This is an accepted, documented gap, not an oversight: persisting the snapshot would
need its own storage mechanism for a corner case (a forced collapse followed by a reload BEFORE the
next materialization restores it) that the change does not otherwise need to solve.

### Decision 5 — The IAM adapter owns the role narrowing

`meAccountQuery` gains `roles { id defaultRedirection hasHiddenVerticalNavigation }` (staying inside
the fields the backend actually maps). `CurrentAccountIamAdapter` derives the two preference signals
with `computed()` over the loaded account, mirroring how `displayName` and `email` are derived today,
and keeps `extractPermissions`-style runtime narrowing rather than casts (`HR-ACL-001` philosophy;
here the generated types already type `roles`, so no narrowing helper should be invented for it).

`account.graphql.ts` carries the `@aurora-catalyst-generated` header and is edited in place —
`HR-CODEGEN-001`, case 3: a hand-tuned operation living in its natural generated file, reconciled by
`.origin` on the next regen. No parallel file.

`pnpm --filter frontend graphql:types` regenerates `aurora.types.ts` (config: `frontend/codegen.ts`;
it also runs automatically on `prebuild` / `prestart`).

### Decision 6 — Test strategy and runner

The runner is the Angular unit-test builder with Vitest (`frontend/package.json` → `test: ng test`,
`angular.json` → `@angular/build:unit-test`). Scoped runs during TDD:

```bash
pnpm --filter frontend exec ng test --include "<path/to/file.spec.ts>" --watch=false
```

`pnpm --filter frontend exec ng ...` rather than `pnpm --filter frontend test -- …`, because `pnpm`'s
`--` forwarding turns the extra flags into positional arguments for the underlying binary.

The builder runs Vitest with `isolate` defaulting to `false`, so module-level `vi.mock` is flaky
across files: stub with `vi.spyOn(instance, 'method')` plus `mockRestore()`, following the existing
specs. Test shapes, all mirroring specs that already exist next to their subjects:

- Pure precedence + safe-path resolution: plain function tests, no TestBed (the highest-value tests —
  every precedence and rejection scenario of the new capability lands here).
- `CurrentAccountIamAdapter`: TestBed with the Apollo mock, as in `current-account.adapter.spec.ts` —
  role derivation, null handling, failure path, and the `loaded` re-arm.
- `AuthenticationAuroraAdapterService`: `Injector.create` with mocks, as in
  `authentication-aurora-adapter.service.spec.ts` — both transitions delegate to the resolver, and the
  refused paths delegate to nothing.
- `login-form.ts#handlePostLoginNavigation`: hand-rolled mocks, as in `login-form.spec.ts` — the
  `continue` branch stays byte-identical in behavior; the default branch delegates.

Each test must fail for the right reason before the implementation exists (TDD is mandatory for this
tier); a test that passes against the unmodified code is a defect in the test, not evidence.

### Decision 7 — `load()` uses `switchMap` semantics: the latest request always wins (fix round 1)

**Added in fix round 1 (post dual-review).** Once the resolver owns the re-arm (Decision 3, revised),
two `load()` calls can legitimately overlap in production: on first sign-in, `AuthenticatedInitializerRunner`'s
edge-triggered `load()` and the resolver's own `load()` (inside `apply()`) both fire; an
`impersonate()` shortly after can start a third window. The pre-fix `CurrentAccountIamAdapter.load()`
subscribed to the Apollo query PER call, independently — so whichever response happened to arrive LAST
won, even if it was the OLDER (by-then-stale) request answering an earlier `load()`.

The fix: a private `Subject<void>` (`loadRequested`) piped through a single, long-lived `switchMap`
subscription set up once in the constructor. `load()` re-arms `loaded` to `false` (unchanged) and calls
`loadRequested.next()` instead of subscribing directly. `switchMap` cancels the PREVIOUS in-flight
query's subscription the instant a new `load()` fires, so only the LATEST request's response is ever
applied to the signals — regardless of network arrival order. The subscription lives for the adapter's
lifetime (a root-level singleton), the same shape `AuthenticatedInitializerRunner`'s effect and
`SessionRecoveryCoordinatorService`'s flights already use — none of them tear down either.

**Deferred (fix round 2, recorded by the orchestrator, NOT implemented here):** `switchMap` cancels
the OLDER of the two overlapping `load()` requests on first sign-in, but does not prevent the second
`iamMeAccount` round-trip from being SENT in the first place — one aborted network round-trip on every
login is the accepted cost of having both the initializer and the resolver call `load()`
independently. Giving `load()` a single owner (so only one of the two callers actually issues the
request) is a follow-up, not required for this change's correctness.

## Risks / Trade-offs

- **A hung `iamMeAccount` query never settles `loaded`, so the user stays on the sign-in screen after
  a successful sign-in.** → The adapter's `load()` catches errors and completes, so every terminal
  outcome settles; only an indefinitely pending network request reaches this state, which today
  already leaves the shell without an identity. No timer is added (that would be a defensive
  generalization `HR-MODES-001` argues against); if the failure mode is ever observed, a bounded wait
  is the localized fix.
- **A role redirection pointing at a forbidden route costs the user one extra bounce.** → Accepted and
  specified: the permission guard sends them to `/` exactly once, with no loop, and server-side
  enforcement stays authoritative (`BR-HUB-APP-004`, `BR-HUB-APP-016`). Pre-filtering the target
  against the permission set would duplicate authorization logic on the client.
- **Role order decides which redirection wins when several roles carry one.** → Deliberate: the server
  order is the only shared, stable criterion, and inventing a ranking would be an unrequested product
  decision. Operators who need determinism configure one redirection.
- **The re-armable `loaded` next to the one-way `permissionsLoaded` can confuse a future reader.** →
  Mitigated by naming and by port documentation stating each signal's lifetime; the alternative
  (retrofitting `permissionsLoaded` to re-arm) would change sidebar and guard behavior mid-session.
- **`account.graphql.ts` is a generated file, so a future `catalyst generate --force` may propose
  dropping the widened `meAccountQuery` selection.** → `.origin` reconciliation surfaces it; the
  regen review keeps the selection, exactly as `dPermissions` is kept today.
- **`AppSidebar` now depends on the vendored `HlmSidebarService` API (`setOpen`), in addition to
  `NavUser`.** → (Revised, fix round 1: `LandingResolverService` itself no longer depends on it at
  all — see Decision 4.) A Spartan update that rewrites `libs/ui/sidebar` must re-check both call
  sites; the surface used at each is the minimal public one (`setOpen` / `isMobile`).
- **An empty-string `defaultRedirection` is indistinguishable from "no redirection" on the client.** →
  Deliberate (fix round 1 nit): `firstRoleRedirection` and `isSafeRedirectPath` both use a truthiness
  check, so `''` is skipped exactly like `null`. An operator who clears the field to an empty string
  gets the same outcome as never having set it — there is no third state to represent, and inventing
  one would be unrequested scope.

## Migration Plan

No data migration and no deploy sequencing: the change is client-side only and additive. Roles with
`defaultRedirection` unset and `hasHiddenVerticalNavigation` false/null behave exactly as today
(`/` and an untouched sidebar), so the change is invisible until an operator configures a role.

Rollback is reverting the frontend commit; no persisted state is written that survives it, except the
`sidebar_state` cookie, which the user's own toggle already writes and which expires on its own.
