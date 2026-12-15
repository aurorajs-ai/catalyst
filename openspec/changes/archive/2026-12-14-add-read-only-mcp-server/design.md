# Design

## Context

See proposal.md (Why). The current state that shapes the approach:

- **Tokens.** `JwtSignerAdapter.signAccess` sets `aud = clientId` (`jwt-signer.adapter.ts:151`). The
  local-provider verifier does not check `aud`, but it already places the token's `aud` on the principal as
  `req.user.audience` (`local-provider.adapter.ts:75-79`). Every request reloads the access-token row by `jti`
  (`AccessTokenLivenessService.assertLive`, BR-OAUTH-ACCESSTOKEN-003). Permissions come from
  `req.user.dPermissions`, never from the token.
- **Authorize.** `OAuthAuthorizeHandler` resolves the client by `OAuthApplication.code`, checks the redirect
  against `OAuthClient.redirect` and issues a code silently whenever a live hub session exists
  (BR-OAUTH-AUTHCODE-006 case 1). There is no consent screen anywhere in the repository. Sign-in always
  creates a new `o_auth_session` row (`OAuthHubSessionService.createSession`), so the row's `createdAt` is
  the moment of authentication.
- **Persistence.** `o_auth_access_token.clientId` is a non-null FK to `OAuthClient`. `OAuthApplication.code`
  is `varchar(64)`. Neither the authorization code nor the access token stores an audience or resource.
- **Discovery.** Only `GET /.well-known/jwks.json` exists, excluded from the `/api` prefix
  (`main.ts:87`).
- **Module metadata.** The generated `FieldSchema` carries no descriptions
  (`iam-account.field-schema.ts`); descriptions live only in the 107 `*.module.yaml` files. The generated
  `aurora-field-schemas.ts` composition file plus `projectFieldSchemas` in `project.composition.ts` is the
  existing mechanism for a per-aggregate registry that `@aurora`-side code reads.
- **Paginate.** Each module exposes `<bcCamel>Paginate<Plural>(query, constraint): Pagination` behind
  `@Auth('<bc>.<module>.get')`, with `@TenantConstraint` on tenant-scoped modules; `rows` are already
  formatted by `@Format`, so masked properties are already masked.

## Goals / Non-Goals

**Goals:**

- One MCP surface whose authority is exactly the account's GraphQL authority: nothing readable through
  `/mcp` that is not readable through `/graphql` with the same token.
- Every new protocol check fails visibly (HTTP 400/401, boot error, generation error), never silently.

**Non-Goals:**

- In-process GraphQL execution (a later optimization; the HTTP hop is accepted).
- Pagination beyond `limit` (no `offset`), `relations` and `aggregation` in `query_resource`.
- A general consent screen for non-CIMD clients.

## Decisions

### D1. Placement of the MCP server: the `mcp` framework package (`@app/mcp` + `@api/mcp`)

**Owner decision 2026-12-02**: MCP is an installable framework package, shaped like `storage-account`
(manifest `blueprint/packages/mcp.yaml`, `kind: framework`, `requires: [identity]`, backend half only).
Reason: MCP is an optional capability a project installs, not part of every scaffold; the precedent
exists (`storage-account`); and a package module reaches `app.module.ts` through the manifest
mechanism, which removes the composition cycle found with the earlier placement (see below).

| Option | Assessment |
| --- | --- |
| **The `mcp` package: `@app/mcp` (domain, tools, GraphQL client, wiring validator), `@api/mcp` (module, controllers, guard, filter, route binder), `@config/mcp` (composition point)** — chosen | A package is the repository's unit of optional capability. The module is `@api/mcp/mcp.module.ts`, spread into the generated `AppModule` by the manifest (`backend.modules: [mcp]`). No GraphQL API, no frontend, no `blueprint/mcp/*.module.yaml`: the package has no aggregates. The `@modelcontextprotocol/sdk` dependency is declared by the manifest, so a project without the package does not carry it. |
| `backend/src/@aurora/modules/mcp/` (framework module, mounted in the generated `AppModule`) — first design, rejected by the owner | Every scaffold would carry the module and the SDK. Mounting it in `projectModules` creates an import cycle (`project.composition.ts` -> module -> `@config/mcp` -> `aurora-field-schemas.ts` -> `project.composition.ts`); mounting it in the generated `AppModule` changes the generation contract for every project. |
| `packages/core-back` | Core can host Nest controllers, but `/mcp` needs the JWT guard and the principal's `audience`, which live in `backend/src/@aurora/modules/authentication`, and that module imports `@aurorajs.dev/core-back`. MCP in core-back would invert the dependency. |

Dependencies of the package: the authentication barrel (`@aurora/modules/authentication`, guard and
mode resolution), the field-schema registry and the module entries through the tokens bound in
`@config/mcp/`. It imports no other bounded context (HR-BRIDGES-004) and `AuthenticationModule` never
imports it (HR-MODGRAPH-001).

### D2. Transport and SDK

The official MCP TypeScript server SDK, Streamable HTTP, **stateless** (no session id, one server instance
per request), mounted by a Nest controller at the path of `MCP_RESOURCE_URL`. Stateless needs no sticky
sessions or shared store and fits three request/response tools. The SDK version is pinned exactly at
implementation, respecting the repository's minimum release age. Hand-rolling JSON-RPC was rejected: the
protocol revisions (2025-11-25 and later) are the SDK's job, not ours.

### D3. Authentication of `/mcp`

A dedicated guard composes `AuthenticationJwtGuard` (signature, issuer, `typ`, row liveness, active account —
unchanged) and then requires `req.user.audience === MCP_RESOURCE_URL`. Its failures are answered by an MCP
exception filter that writes `WWW-Authenticate: Bearer resource_metadata="…"` (plus `error="invalid_token"`
when a token was presented). The generic guard's RFC 6750 header lacks `resource_metadata`, which Claude
needs; changing the global guard for one route was rejected.

### D4. `query_resource` executes the paginate operation over HTTP with the caller's token

The tool posts the module's paginate query (operation name from the module entry) to
`http://127.0.0.1:${APP_PORT}/graphql` with the caller's `Authorization` header. The full pipeline runs:
`@Auth` permission guard, `@TenantConstraint`, DSL validation, masked-property guard, `@Format`. Calling the
`QueryBus`/handler directly was rejected: it bypasses the permission guard and tenant constraint.

**Why this is not the token passthrough the MCP specification forbids.** The forbidden pattern is an MCP
server forwarding the client's token to a *different* upstream resource server, which then accepts a token
not issued for it. Here `/mcp` and `/graphql` are the same process, the same resource server, and the same
access-token row; the token never leaves the host.

**The MCP-audience token is confined to `/mcp` and to this internal call** (security review 2026-12-02, owner
decision option A: least privilege for a credential held by a third party). Left as the verifier had it, the
token (`aud = MCP_RESOURCE_URL`, held by Claude) was accepted with the user's full permissions by every `@Auth`
route: GraphQL mutations, REST, the WebSocket handshake and `oAuthCreateImpersonateToken`. Now
`AudienceConfinementService` (authentication module) refuses it with 401 everywhere except the path of
`MCP_RESOURCE_URL` and a `/graphql` call carrying a per-process secret (`randomBytes(32)`, generated once at
boot, header `x-aurora-internal-call`, compared with `timingSafeEqual`, never logged or returned).
`McpGraphqlHttpClient` reads the secret from that service. Choke points: `LocalProviderAdapter.validate` (every
HTTP route; the route is read from `originalUrl`, because Apollo mounts `/graphql` as middleware and `req.path`
there is relative) and the voice-gateway handshake, which does not go through passport. The service lives in
authentication because that module ships in every project and must not import the optional `mcp` package
(HR-MODGRAPH-001); `McpModule` imports `AuthenticationModule` instead. `OAuthCreateImpersonateTokenService`
also refuses the audience explicitly. Alternatives rejected: a network-level check (loopback address) because a
reverse proxy on the same host is also loopback; an allow-list of operations on `/graphql`, which would still
expose the other routes.

`limit` defaults to 25 and is capped at 100: tool output enters the model context, so the cap is a context
budget, not a security limit (the DSL's own cap is 10 000).

### D5. CIMD on top of pre-registered applications

A CIMD client is an ordinary public `OAuthApplication` (`NONE`) whose `code` is the CIMD URL, with one
`AUTHORIZATION_CODE` `OAuthClient` whose `redirect` is the client's callback. The authorize handler, when
`client_id` is an `https` URL, runs: (1) resolve the registered application as today; (2) host in
`OAUTH_CIMD_ALLOWED_HOSTS` before any fetch; (3) fetch the document (`https`, no redirects, 5 s, 5 KB);
(4) document `client_id` equals the URL; (5) presented `redirect_uri` in `redirect_uris`; (6) the existing
match against `OAuthClient.redirect`. All of it runs before the session check, so a bad request never
reaches the sign-in page.

Because the client row exists, token, refresh, revocation and credential code is unchanged: `client_id` is
the code, `clientId` FKs resolve, and BR-OAUTH-APPLICATION-002 decides client authentication.

Alternatives: automatic creation of the application on first authorize (rejected: the framework would infer
trust from a request — Golden rule 1); a separate CIMD client store (rejected: every token FK and binding
would need a second path); dynamic client registration (out of scope by decision).

`OAuthApplication.code` widens to `varchar(255)` in the YAML and its description admits URLs; the generated
migration alters the column. 255 covers the documented CIMD URLs with margin and keeps the unique index
cheap.

The fetcher is an o-auth infrastructure adapter behind a port in `@app/o-auth/flows`, so the handler stays
testable without network.

### D6. CIMD clients need a fresh sign-in (forced re-authentication)

Threat closed: **consent phishing**. An attacker creates a connector in their own claude.ai pointing at the
victim's Aurora and sends the victim the authorize URL; with a live session the code would be issued
silently and land in the attacker's connector.

For a CIMD client, a live hub session authenticates only if its row was created within
`OAUTH_CIMD_MAX_AUTH_AGE_SECONDS` (default 60); otherwise the handler returns the sign-in redirect. After the
user signs in, the new row is fresh and the `continue` navigation completes. This is OIDC `max_age`
semantics on the existing session row: no new table, no cookie change, no consent endpoint. The sign-in form
shows the requesting host read from the `client_id` (never `client_name`, which the client asserts about
itself). A dedicated consent page with an approval endpoint was rejected as more surface for the same
guarantee; a user who did not start the flow sees an unexpected sign-in naming a host and does not complete
it.

Residual window: a user who signed in less than 60 s earlier is not re-prompted. Accepted; it is the
standard `max_age` trade-off.

This changes case 1 of BR-OAUTH-AUTHCODE-006, hence its derogation and successor (proposal).

### D7. Resource indicators and audience

`/authorize` accepts `resource` only equal to `MCP_RESOURCE_URL` and stores it on the code (new nullable
`resource` column on `authorization-code.module.yaml`). The token endpoint signs `aud = resource` and stores
it on the access-token row (new nullable `audience` column on `access-token.module.yaml`); refresh copies the
rotated row's audience. `signAccess` gains an optional `audience` input; absent, `aud = clientId` as today.

Storing on the access row was chosen over the refresh row because the refresh grant already loads the paired
access row for its client binding. Deriving the audience from the application (for example, "every CIMD
client gets the MCP audience") was rejected: the client asked for a resource, and the server records what was
asked (Golden rule 1). For the same reason a CIMD client must ask for the resource: its absence is refused
with `invalid_target` rather than defaulted (Golden rule 1), because a CIMD token with `aud = client_id` would
escape the audience confinement.

The JWT `iss` stays `TOKEN_ISSUER` (`'Aurora Catalyst'`); the metadata `issuer` is the URL origin of
`MCP_RESOURCE_URL`. RFC 9068 expects them equal, but the only verifier of these tokens is this backend, and
changing `TOKEN_ISSUER` would break every satellite (`backend-authentication`, "Hub and satellite agree on
the issuer").

### D8. Discovery documents

Two public controllers, excluded from the `/api` prefix: RFC 9728 metadata at
`/.well-known/oauth-protected-resource<path of MCP_RESOURCE_URL>` in the MCP module, and RFC 8414 metadata at
`/.well-known/oauth-authorization-server` in o-auth flows (HR-FLOWS-001: added to the existing flows barrel).
Both are registered always and answer HTTP 404 while `MCP_RESOURCE_URL` is undeclared.

### D9. Configuration

Environment variables, read once at boot: `MCP_RESOURCE_URL`, `OAUTH_CIMD_ALLOWED_HOSTS` (comma-separated),
`OAUTH_CIMD_MAX_AUTH_AGE_SECONDS`. The key-value tool was considered and rejected: these values are the
deployment's identity and security perimeter, like `OAUTH_STRATEGY` and `OAUTH_SIGN_IN_FRONTEND_URL`, and
the discovery documents must not change under a running client. `MCP_RESOURCE_URL` declared with a strategy
other than `local-provider` fails the boot (visible); undeclared, the routes answer HTTP 404 and the feature is not there (the
deployment declares, the framework does not infer).

### D10. YAML flag, field descriptions through FieldSchema, and the module entry

**Flag.** Module-level `hasMcp: true`, a literal boolean, validated in `schema-loader.ts` like `hasAssistant`.
A flagged module with `paginate` excluded fails generation before any write.

**Fields: reuse FieldSchema.** The MCP server reads property names, types, nullability, enum options and
relations from the existing field-schema registry (`auroraFieldSchemas`, which spreads
`projectFieldSchemas`): everything except the description is already there. `FieldSchemaScalar` gains an
optional, additive `description?: string` in `packages/core-back/src/modules/type-handlers/shared/type-handler.types.ts`,
the same pattern as `readOnly?`/`createOnly?`; no type handler reads it.

`FieldSchemaRelation` does not gain it. Evidence: a FK relation is described already by its scalar `<rel>Id`
entry, which carries the YAML description; only navigation-only properties (`type: relationship`, 41 across
the 107 YAMLs) would lose a description, and for those the relation name, target module and cardinality are
what a query needs. Target module is resolved by reference: `target()` returns the same array the registry
holds under the target's aggregate name.

**Emit only for flagged modules.** The scalar-entry partial emits `description` only when the module declares
`hasMcp: true` (and only for the aggregate's own entries, not for the i18n companion or custom-field value
schemas). Measured alternative, emitting for every module: 93 `*.field-schema.ts` files under
`backend/src/@app` and 71 mirrored under `packages/` would change on their next regen, each regen of an
unrelated module would add a description diff (a rider unrelated to its change, per `catalyst-cli`), and
production bundles would carry descriptions nobody reads. The condition is one `if` in one partial; an
unflagged module's output stays byte-identical, so no mass regen is triggered.

**Module entry.** What FieldSchema cannot hold — identifier `<bc>/<module>`, module description, aggregate
name, read permission `<bc>.<module>.get`, paginate operation name — is emitted as one exported constant in
the flagged module's existing field-schema file, not in a new per-module file: that file is already the
aggregate's generated runtime-metadata file and is already registered. Registration extends the existing
field-schema writers at the same call sites: `registerModuleInProjectFieldSchemas` also upserts (or, flag
dropped, removes) the entry in a `projectMcpModules` export of `project.composition.ts`, and
`generateFieldSchemas` adds an `auroraMcpModules` export to the generated `aurora-field-schemas.ts` for package
modules whose YAML declares the flag. That YAML is the single declaration: `renderProject` reads `hasMcp` from the module
YAMLs it has just copied into `blueprint/<bc>/` (`isModuleMcpExposed`, the loader's literal-boolean rule) and passes the
flagged `<bc>/<module>` set into the writer, which stays pure; the package manifest carries no flag. No new generated file and no new composition category: a second export
of the composition the field-schema registry already uses.

`password` and `encrypted` properties are omitted from `describe_resource` at read time, matching the
assistant's precedent; their entries stay in the field schema because masking needs them.

Which modules get the flag is a per-deployment decision; this change sets it on no framework module except
the e2e fixture it needs (the `fixture` BC).

### D11. Test strategy and runners

- Backend unit (TDD, Vitest): `pnpm --filter aurora-back test <path>` — the CIMD validator and fetcher port,
  authorize branches (fresh-session window, `resource`), token audience and refresh carry-over, the MCP
  guard and filter, the three tools with a stubbed GraphQL client, the metadata controllers.
- Backend e2e: `pnpm --filter aurora-back test:e2e test/acceptance/o-auth/` and `test/acceptance/mcp/` —
  401 with `resource_metadata`, audience refusal, full authorize → token → `/mcp` → `query_resource` round
  trip against a stub CIMD host, a permission-denied module, a tenant-scoped module.
- Generator (TDD on templates, Mocha): `pnpm cli:test` — the `hasMcp` loader validation, the field-schema
  template output for a flagged and an unflagged module (byte-identical), description escaping, the module
  entry, the paginate-excluded failure, the composition registration and removal. Generated files carry
  `@aurora-catalyst-generated` and are not tested directly.
- Core (`packages/core-back`): no new runtime test. `description?` has no behavior — no handler, sanitize or
  format path reads it — so a runtime test could not fail through any regression of this change; the
  compiler is the check (existing schemas compile unchanged, a described entry type-checks). A test is added
  only if a reader of the field inside core appears.
- Frontend (TDD, Vitest via Angular): `pnpm --filter aurora-front exec ng test --include
  src/app/domains/auth/sign-in/login-form.spec.ts` — host notice shown for a CIMD `continue`, absent
  otherwise.

### D12. Account-level gate: the `mcp.access` permission

The audience rule decides WHICH token may reach `/mcp`; nothing decided WHICH ACCOUNT may use the endpoint at
all: the tools filtered modules by `<bc>.<module>.get` only. Governance reason: an organization may let a user
read data on screen and still forbid exporting it to an AI client, so use of the connector needs its own
permission, assigned to a role through IAM like any other (the permission is declared by the project, never
inferred from the module flags).

- **Where.** In `McpGuard`, after the audience check, so no tool runs and the OAuth server stays generic
  (`/authorize` knows nothing of `mcp.access`; the account is judged where the resource is).
- **403, not 401.** The token is valid; the account is not allowed. A 401 (or any `WWW-Authenticate`
  `invalid_token`) makes the MCP client restart the OAuth flow, which would loop with the same account. The
  body follows the shape of the existing 401 (`statusCode`, `error`, `error_description`); `McpExceptionFilter`
  catches only `UnauthorizedException`, so Nest's default handling renders the 403 without the header.
- **Declaration.** The `mcp` package has no aggregates and no module YAML (D1), so the permission follows the
  precedent of `storage-account`: a hand-written `mcp.seed.ts` and a `BoundedContextDeclaration` provided by
  `McpModule`, which IAM collects at boot (inert when IAM is absent). `roleIds` stays empty: the seed grants it
  to no role. The bootstrap Administrator role still receives it, as it receives every permission
  (`IamBootstrapSeeder`); any other role gets it only by manual assignment in the IAM panel.
- **Freshness.** The check reads `req.user.dPermissions.all`, the account snapshot loaded by the
  authentication guard (cached 5 minutes, evicted on `iam.account.updated`), not a claim of the token.

## Architectural artifacts (owner consent given)

**Explicit owner consent given on 2026-12-02 for A1, A2, A3 and A4 as described below (A2 in its FieldSchema-reuse form).**

### A1. Module YAML flag `hasMcp`

1. **Reason.** Exposure must be declared per module (Golden rule 1); 107 YAMLs, and nothing today marks a
   module as readable by an external agent. Evidence: no MCP field in `model.ts`/`schema-loader.ts`.
2. **Overlap.** `hasAssistant` opts a module into the in-app assistant filling its *creation form*: a write
   UX, not external reads; reusing it would expose every assistant-enabled module and couple two unrelated
   decisions. `hasCustomFields` and `hasTenant` describe data, not exposure. `excludedOperations` removes
   endpoints for everyone, it cannot grant an extra channel. `actions.yaml` guided actions navigate screens,
   they never read data.
3. **Impact.** Schema loader, model, the published JSON schema (out of repo, which already lacks
   `hasAssistant`), `catalyst-schema` documentation. Removing it later means dropping the flag, the field
   descriptions and the module entries; no data is involved.
4. **Documentation.** `catalyst-schema` SKILL.md gains a `hasMcp` paragraph next to `hasAssistant`; the MCP
   module README links it.

### A2. Generation contract: field descriptions in FieldSchema and the MCP module entry

1. **Reason.** The MCP tools need field descriptions at runtime; the generated `FieldSchema` has none
   (`iam-account.field-schema.ts`), they live only in the YAML, and reading YAML at runtime would ship
   `blueprint/` to production. The tools also need, per module, its description, read permission and
   paginate operation, which no generated artifact holds today.
2. **Overlap.** `FieldSchema` already carries names, types, nullability, enum options and relations, so it is
   **extended, not duplicated**: one optional `description?` on `FieldSchemaScalar`, emitted only for flagged
   modules. The field-schema registry (`auroraFieldSchemas` / `projectFieldSchemas`) is reused as the field
   source; the module entry rides in the same file and in a second export of the same composition files.
   The GraphQL SDL has no descriptions and no permission name. The manual compile output (`actions.yaml`,
   manual chapters) is per-screen UI documentation, not a data dictionary. `additionalApis` declares
   hand-written endpoints, not metadata.
3. **Impact.** One additive optional property in `packages/core-back` (supervised path: the core-back task runs
   in an interactive session). Generator: one condition in the scalar-entry partial, one constant in the
   field-schema template, two extended writers. No new generated file, no regen of unflagged modules.
   Removing it is dropping the condition, the constant and the two exports.
4. **Documentation.** `packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md` documents
   `description?` beside `readOnly?`/`createOnly?`; `packages/cli/CLAUDE.md` gains a present-state section
   "MCP exposure" (what `hasMcp` changes in the field-schema file and where the entry is registered);
   `catalyst-cli` SKILL.md mentions it.

### A3. Transport `/mcp` and the `mcp` framework package

**Placement changed by owner decision on 2026-12-02**: the `mcp` package (`@app/mcp`, `@api/mcp`,
`@config/mcp`), see D1.

1. **Reason.** No MCP code exists; Claude connectors speak only MCP.
2. **Overlap.** `/graphql` is the data transport, but connectors cannot call it, and per-module GraphQL tools
   would put ~200 schemas in every conversation. The tools assistant (`@app/tools/assistant-*`) is an
   in-app chat answering from the manual and screen context; it has no data-query tools and is driven by
   Aurora's own model call, not by an external client. `storage-account` is the packaging precedent, not an
   overlap: it ships file storage, not a protocol surface.
3. **Impact.** A new package (`blueprint/packages/mcp.yaml`, an entry in `PACKAGES` and in the packager's
   manifest list, `aurora.lock.yaml`), a new public route outside `/api`, a dependency on the MCP SDK
   declared by the manifest, and a new security surface. It constrains future write tools to the same
   guard and audience model.
4. **Documentation.** `backend/src/@app/mcp/README.md` (what belongs: transport, tools,
   reading the field-schema registry and module entries; what does not: business logic, per-module code);
   pointer from the backend `catalyst-project-structure` SKILL.md.

### A4. Discovery endpoints `/.well-known/oauth-protected-resource…` and `/.well-known/oauth-authorization-server`

1. **Reason.** A custom connector discovers the authorization server only through RFC 9728 and RFC 8414.
2. **Overlap.** `/.well-known/jwks.json` publishes keys only; no OIDC discovery exists to extend.
3. **Impact.** Two more prefix exclusions in `main.ts`; the metadata becomes a public contract that must
   track any future grant or endpoint change.
4. **Documentation.** Same README as A3; `blueprint/o-auth/CONTEXT.md` gains a line on the metadata
   document.

## Risks / Trade-offs

- [The MCP token is a third-party credential with the user's permissions] → Confined to `/mcp` and the internal
  query call (D4). Residual: on `/mcp` it can only run the three read-only tools; the internal secret exists
  only in process memory, so a leak requires code execution in the backend, which already holds the signing key.
- [Claude's real CIMD URL is undocumented] → The first connection fails with a logged 400 naming the
  `client_id`; the administrator registers that URL. No URL is hard-coded.
- [The internal HTTP hop doubles request cost] → Accepted for v1; in-process execution is a later change.
- [A wide YAML opt-in could expose sensitive modules] → Exposure still requires the account's read
  permission; `password`/`encrypted` properties are omitted and masked values stay masked by `@Format`.
- [The document host is outside our control (SSRF, slow host)] → Allow-list before fetch, `https` only,
  no redirects, 5 s timeout, 5 KB cap.
- [60-second fresh-session window] → Standard `max_age` trade-off (D6).
- [Metadata `issuer` differs from JWT `iss`] → Only this backend verifies these tokens (D7).
- [The `code` column widening touches a unique index] → Generated migration; the column only grows.

## Migration Plan

1. Deploy with the new migration (`code` widening, `resource`, `audience` columns, all nullable or wider).
2. Set `MCP_RESOURCE_URL`, `OAUTH_CIMD_ALLOWED_HOSTS` and, if needed, `OAUTH_CIMD_MAX_AUTH_AGE_SECONDS`.
3. Mark the chosen modules `hasMcp: true` and regenerate them.
4. The user adds the MCP URL as a custom connector; the first attempt logs the CIMD `client_id`; the
   administrator registers the application and client; the user retries.

Rollback: unset `MCP_RESOURCE_URL` (routes and metadata answer HTTP 404); the new columns are inert.

## Open Questions

- The exact CIMD `client_id` URL that Claude Desktop / claude.ai sends. Resolved by the first real connection
  (log of the rejected `/authorize`); it changes data, not the design.
