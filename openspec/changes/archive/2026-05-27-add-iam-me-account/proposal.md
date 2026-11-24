## Why

The admin sidebar shows a HARDCODED user (`navigation-data.ts` → "Carlos" / "carlos@aurora.dev"). It should show the **logged-in user's real name and email**. The access token only carries `aci` (account id), and catalyst has no working "my account" read query — the sibling `iamCheckPasswordMeAccount` is an unimplemented stub, and the generic account CRUD is permission-gated (reading your OWN profile must not require account-admin permission). The proper, strategy-agnostic fix is a dedicated authenticated-account query, so the frontend uses one contract regardless of `OAUTH_STRATEGY`.

## What Changes

- **NEW backend query `iamMeAccount`** (REST + GraphQL), declared as an `additionalApi` on the `account` aggregate and scaffolded via the CLI. It returns the **single authenticated account from request context** (`req.user` / `@CurrentAccount`, the `AuthenticatedAccount` already populated by the JWT strategy's `ACCOUNT_LOADER`), NOT a database re-fetch.
- **Authenticated-only authorization**: the resolver/controller use `@Auth()` with NO permission (valid JWT required, no `iam.account.get` gate) — the deliberate fix vs the permission-gated sibling me-ops.
- **Strategy-agnostic by construction**: because it surfaces `req.user`, the same query works for `local-provider` and `aurora-hub` deployments (each strategy populates the same `AuthenticatedAccount`).
- **Frontend**: a hand-maintained `iamMeAccount` query + a current-account loader (signal) that runs it for the authenticated session; the sidebar (`app-sidebar.ts` → `nav-user`) shows the real name + email; the hardcoded user in `navigation-data.ts` is removed.
- **NOT changed**: avatar stays a UI default (`AuthenticatedAccountUser` has no `avatar` field); profile editing, roles/tenants display, and the stubbed `iamCheckPasswordMeAccount` are untouched.

## Capabilities

### New Capabilities
- `iam-me-account`: backend self-service query returning the authenticated account from JWT context (`iamMeAccount`), authenticated-only, REST + GraphQL, strategy-agnostic.
- `frontend-current-user-display`: the admin sidebar loads and displays the logged-in user's name + email via `iamMeAccount`, replacing the hardcoded values.

### Modified Capabilities
<!-- No spec-level requirement changes to existing capabilities. -->

## Business rules affected

None. This surfaces the authenticated account for display; it introduces no domain invariant. (The Business Rules Catalog is empty.)

## Impact

- **Backend**: `blueprint/iam/account.aurora.yaml` gains an `iam/account/me` additionalApi; CLI scaffolds `@app/iam/account/application/me/iam-me-account.handler.ts` + `@api/iam/account/{resolvers,controllers}/iam-me-account.*` (then refined: `@Auth()` no-permission, return context account); hand edit to the (excluded) `@api/iam/account/graphql/iam-account.graphql` to declare the query.
- **Frontend**: a hand-maintained `iamMeAccount` query (auth module data-access, NOT the generated `account.graphql.ts`); a current-account service/signal; `app-sidebar.ts` consumes it; `navigation-data.ts` loses the hardcoded user.
- **New public API surface**: query `iamMeAccount` (REST + GraphQL).
- **No DB/migration change. No new dependencies.**
- **Follow-up (out of scope)**: per-user avatar requires adding `avatar` to `AuthenticatedAccountUser` + the loader adapters; consumer deploy requires its `ACCOUNT_LOADER` to populate email + user.name.
