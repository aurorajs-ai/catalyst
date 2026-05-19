## Context

`AuthenticationService` (concrete impl: `AuthenticationAuroraAdapterService`) currently bundles two responsibilities: (a) token STATE — credentials/access/refresh signals, localStorage persistence; (b) auth BEHAVIOR — OAuth mutations through Apollo (`signIn`, `signInUsingRefreshToken`), session lifecycle (`signOut`, `check`). The implementation injects `Apollo` because the behavior side needs to call mutations.

The Apollo factory (`apollo.factory.ts::apolloFactory`) needs the STATE side to populate the `Authorization: Bearer <accessToken>` header inside `SetContextLink`. The cleanest expression of that need would be `inject(AuthenticationService)` at factory-construction time — but that triggers Angular `NG0200` because `AuthenticationService` itself requires `Apollo`, which the factory is in the process of constructing.

The current resolution is to capture an `Injector` in the factory and resolve `AuthenticationService` lazily inside the link callback, after Apollo has finished constructing. It works — but neither Apollo's docs, apollo-angular's docs, nor Angular's own NG0200 error page document this workaround as the recommended approach. Angular's official advice is "refactor to remove the relationship". This change implements that refactor.

Stakeholders:

- Apollo factory (consumer of state).
- Sign-in / sign-out flows (consumers of behavior).
- Route guards (consumers of state).
- Future consumers (e.g. a future `useAuthentication` composable, badge components reading `authenticated`, etc.).

## Goals / Non-Goals

**Goals:**

- Eliminate the `apolloFactory → AuthenticationService → Apollo` cycle at the architectural level, not via a runtime workaround.
- Align with Angular's NG0200 official guidance: refactor to remove the cycle.
- Provide a stable, typed contract for token state that's safe to inject from anywhere (factories, route guards, plain components, future composables).
- Preserve existing localStorage sessions across the upgrade — users do not need to log in again.
- Keep the `AuthenticationService` API for behavior callers stable (signIn/signOut/check). Only state accessors disappear from its surface.

**Non-Goals:**

- Changing the persistence format (still base64-encoded JSON of `Credentials` under the same `CREDENTIALS_KEY`). A storage migration is out of scope.
- Changing the OAuth flow, refresh-token semantics, or any backend contract.
- Replacing the `GRAPHQL_AUTH_HANDLER` pluggable token. It stays — projects can still override Basic-credentials emission for `oAuthCreateCredentials`.
- Touching the upload link or batching architecture (resolved in a separate prior decision).
- Migrating to a different auth library (e.g. `@auth0/auth0-angular`). The aurora OAuth-credentials flow stays.

## Decisions

### Decision 1: Split state into a dedicated `TokenStore` service

Introduce a new `TokenStore` service. It holds the signals (`credentials`, `accessToken`, `refreshToken`, `authenticated`) and owns localStorage I/O. Concrete `AuthenticationService` adapters inject `TokenStore` and delegate every state mutation to it (`tokenStore.setCredentials(...)`, `tokenStore.clear()`).

**Why**: The cycle exists because `AuthenticationService` couples Apollo (for behavior) with the state the Apollo factory needs. Separating concerns breaks the cycle directly — `TokenStore` has zero Apollo dependency, so it can be injected from the Apollo factory without any indirection.

**Alternatives considered**:

- *Inject the AuthenticationService lazily via `Injector` (current workaround)*. Rejected: folk wisdom, not documented as the recommended pattern by Apollo or Angular. Future readers (humans, IDEs, static-analysis tools) won't understand why the Injector trick is necessary without studying the cycle.
- *Use `forwardRef` to defer resolution*. Rejected: `forwardRef` solves declaration-order issues (when a class references another class before it's declared in the same file), not architectural circular dependencies in the DI graph. Wouldn't solve our problem.
- *Move the Authorization header construction outside Apollo (e.g., an Angular HttpInterceptor wrapping `fetch`)*. Rejected: `UploadHttpLink` from apollo-upload-client uses native `fetch`, bypassing Angular's HttpClient and therefore its interceptors. This was the explicit reason we moved auth to `SetContextLink` in the upload-link migration. Reverting to interceptors would break uploads.
- *Read tokens directly from localStorage inside the factory, bypassing services*. Rejected: that would scatter localStorage knowledge across multiple files and create a second source of truth for token state (the service AND the factory both reading independently). The `TokenStore` is the right abstraction.

### Decision 2: Narrow `AuthenticationService` to behavior-only, breaking change

Remove the abstract state accessors (`accessToken`, `refreshToken`, `authenticated`, `setCredentials`, `getCredentials`, `clear`) from the `AuthenticationService` class. Concrete adapters still need to call those operations, but they call them on `TokenStore`, not on themselves.

**Why**: Keeping state-shape methods on `AuthenticationService` as pass-through facades to `TokenStore` would preserve binary compatibility but defeat the purpose. Callers would still reach for the wrong service, the cycle illusion would persist mentally, and the new TokenStore would feel optional rather than canonical. Compile-time errors from the narrower surface force every consumer to make the right injection choice.

**Why this is acceptable as a breaking change**: aurora-catalyst is pre-1.0 in deployed state, and the change is internal to the framework's `@aurora/` modules. Application code that referenced the old methods receives clear type errors with a one-line fix (inject TokenStore alongside).

### Decision 3: Apollo factory injects `TokenStore` directly

Replace `inject(Injector) + getAuthenticationService = () => injector.get(AuthenticationService)` with `inject(TokenStore)`. `SetContextLink` reads `tokenStore.accessToken()` synchronously.

**Why**: With the cycle gone, there's no reason to defer. Direct injection is what Angular's DI is designed for. Static-analysis tools and future readers see a clean dependency graph.

### Decision 4: `GRAPHQL_AUTH_HANDLER` stays

Keep the pluggable handler token for the Basic-credentials path (`oAuthCreateCredentials` login operation). When the handler returns a non-null header for an operation, that header wins; otherwise the factory falls back to the TokenStore Bearer path.

**Why**: The handler abstraction is orthogonal to the state/behavior split. Projects that need to override Basic emission (e.g., different OAuth client credentials per deployment) keep that capability without touching TokenStore or AuthenticationService.

### Decision 5: Persistence format unchanged

`TokenStore` reads/writes the same `CREDENTIALS_KEY` localStorage entry with the same base64-encoded JSON format that the current `AuthenticationAuroraAdapterService` uses.

**Why**: Forces zero migration burden on existing sessions. Users who upgrade the frontend without logging out continue with their session intact.

## Risks / Trade-offs

| Risk | Mitigation |
|---|---|
| **Breaking callers we don't grep**. Any consumer that reads `authenticationService.accessToken` etc. will fail at TS compile. | Implementation includes a project-wide grep pass; CI compile-fails surface anything missed. The breakage is loud and localized — bad behavior is a compile error, not a runtime bug. |
| **Two services to remember to inject in components needing both state and behavior**. Slight API ergonomic cost vs the old "one big service". | Acceptable. Angular components routinely inject 3-6 services; two is normal. The conceptual clarity outweighs the typing cost. |
| **TokenStore must not "leak" into business logic**. If application code starts injecting TokenStore for non-auth concerns (writing tokens directly, reading credentials for display, etc.), it could couple business logic to auth state. | Documented in the spec: TokenStore is for `accessToken/refreshToken/authenticated` reads and for the auth services to write. Other uses are antipatterns. Reviewers enforce. |
| **Aurora-catalyst-cli starter templates drift**. The CLI's `templates/frontend/application/...` copies are auto-synced from aurora-catalyst by a project script. If the sync isn't run, new scaffolded projects inherit the old (cyclic) architecture. | Spec explicitly notes the sync step. Tasks include "run sync script" as a final step. The script is project-internal — outside this spec's source of truth — but the lifecycle responsibility is documented. |
| **Hot reload may not pick up the AuthenticationService class change cleanly during the refactor session**. Angular's incremental compilation around abstract-class changes is occasionally flaky. | Full dev-server restart documented in tasks if the type errors persist after edits land. |

## Migration Plan

1. Land `TokenStore` first (NEW file, zero coupling).
2. Update `AuthenticationService` interface narrowing.
3. Update both concrete adapters in parallel (`AuthenticationAuroraAdapterService`, `AuthenticationDisabledService`).
4. Update `authentication.provider.ts` to register `TokenStore`.
5. Update `apolloFactory` to inject `TokenStore` and drop the `Injector` lazy lookup.
6. Project-wide grep for `authenticationService.accessToken|refreshToken|authenticated|getCredentials`; update each caller to inject `TokenStore`.
7. Run dev build; resolve any compile errors.
8. Smoke test in dev browser: login → navigate → sign out → log back in. Verify session persists across full reload.
9. Run the aurora-catalyst-cli template sync script so the starter inherits the refactor.

Rollback: revert the commit; the old cyclic architecture is recoverable from git. No data migration is needed (the localStorage format is unchanged), so a rollback doesn't strand any users.

## Open Questions

None at proposal time. The architecture was settled in the discussion preceding this proposal (Apollo upload-client adoption, auth-source-of-truth audit, lazy-injector workaround analysis, Angular NG0200 docs review).
