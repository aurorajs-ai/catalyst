## Why

Apollo's factory cannot directly inject `AuthenticationService` because that service itself injects `Apollo` to perform OAuth mutations (`signIn`, `signInUsingRefreshToken`). Angular detects the cycle and throws `NG0200`. The current workaround — capturing an `Injector` in the factory and resolving `AuthenticationService` lazily inside the `SetContextLink` callback — works but is folk wisdom: neither Apollo Client docs, apollo-angular docs, nor Angular's own NG0200 page recommend it. Angular's official guidance is to "refactor the dependencies to not be reliant on one another". Splitting the auth concerns into a state-only `TokenStore` and a behavior-only `AuthenticationService` removes the cycle entirely and gives the Apollo factory a clean dependency it can inject directly.

## What Changes

- **NEW** `TokenStore` service under `@aurora/modules/authentication/shared/`. Holds the credentials/accessToken/refreshToken signals, owns localStorage I/O, and exposes the state-accessor methods (`accessToken`, `refreshToken`, `authenticated`, `setCredentials`, `getCredentials`, `clear`). Zero Apollo dependency — safe to inject from anywhere in the DI graph, including the Apollo factory.
- **BREAKING** `AuthenticationService` abstract surface narrows to behavior-only: `signIn`, `signInUsingRefreshToken`, `signOut`, `signUp`, `forgotPassword`, `resetPassword`, `check`. The state-holding members (`accessToken`, `refreshToken`, `authenticated`, `credentials` accessor) move to `TokenStore`. Concrete adapters (`AuthenticationAuroraAdapterService`, `AuthenticationDisabledService`) inject both `Apollo` and `TokenStore` and delegate state mutations to the store.
- `apolloFactory` (`apollo.factory.ts`) replaces the `inject(Injector)` lazy-resolution dance with a direct `inject(TokenStore)`. `SetContextLink` reads `tokenStore.accessToken()` for the Bearer header. The factory becomes a leaf consumer of the DI graph again — no circular-dependency workarounds.
- `provideAuthentication()` (`authentication.provider.ts`) registers `TokenStore` as an additional provider so it resolves at the same level as `AuthenticationService`.
- All component-level consumers that read auth STATE (`accessToken`, `authenticated`, etc.) migrate to inject `TokenStore` directly. Consumers that call auth BEHAVIOR (`signIn`, `signOut`, etc.) continue to use `AuthenticationService` unchanged.

## Capabilities

### New Capabilities
- `authentication`: defines the split between token state (TokenStore) and authentication behavior (AuthenticationService). Documents the public contract of both services, the consumer rules (which to inject for state vs. behavior), the relationship to the Apollo factory, and the localStorage persistence rules. Becomes the single source of truth for how auth is structured across this project.

### Modified Capabilities

(none — `graphql-data-access` describes fetchers and composables; the apollo.factory transport-layer wiring is not currently covered by a spec requirement, so this change establishes spec coverage in the new `authentication` capability rather than amending `graphql-data-access`.)

## Business rules affected

None. The business rules catalog is currently empty (`blueprint/business-rules-index.json::totalRules: 0`), and authentication is infrastructure not business policy — no rules are crystallized for this domain.

## Impact

**Affected source (within `aurora-catalyst/frontend/src/@aurora/modules/`)**

- `authentication/shared/token-store.service.ts` (NEW).
- `authentication/shared/authentication.service.ts` (MODIFIED — abstract surface narrowed).
- `authentication/shared/adapters/authentication-aurora-adapter.service.ts` (MODIFIED — delegates state to TokenStore).
- `authentication/shared/adapters/authentication-disabled.service.ts` (MODIFIED — same pattern).
- `authentication/shared/authentication.provider.ts` (MODIFIED — registers TokenStore).
- `authentication/index.ts` (MODIFIED — re-exports TokenStore).
- `graphql/apollo.factory.ts` (MODIFIED — drops the Injector lazy-lookup, injects TokenStore directly).

**Affected callers (project-wide audit)**

Any component, guard, resolver, or service that reads `authenticationService.accessToken()`, `authenticationService.authenticated()`, `authenticationService.refreshToken()`, or `authenticationService.getCredentials()` must switch to `tokenStore.<same>()`. Callers that invoke `signIn`, `signOut`, etc. remain on `AuthenticationService`. A grep over `frontend/src/` is part of the implementation; estimated <15 callers based on a preliminary scan.

**Downstream propagation (aurora-catalyst-cli starter templates)**

The application-level files in `aurora-catalyst-cli/src/templates/frontend/application/src/@aurora/modules/authentication/` are derivative copies, auto-synced from `aurora-catalyst/` via a project script. After this change lands in aurora-catalyst, running that sync script propagates the refactor to the starter templates so new scaffolds inherit the corrected architecture.

**No backend changes.** This is purely a frontend DI restructure. The OAuth mutation contract, the JWT validation guard, the refresh-token flow — all unchanged.

**No external API contract changes.** Apollo continues to send identical GraphQL requests. The only client-side change is which DI node holds the access-token signal.
