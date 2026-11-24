## Context

See proposal.md (Why) for the motivation and the audit figures. The constraints that shape the approach:

- The layer-qualified `excludedOperations` grammar already exists with three layers: `api` (controllers, resolvers and SDL fields), `app` (handler and service) and `ui` (frontend route, button and mutation document). Its declaration lives in `packages/cli/src/generator/domain/excluded-operations.ts` (`EXCLUDED_LAYER`, `FRONTEND_GATED_OPERATIONS`, `getSupportedLayers`); the path of each operation's artifacts, and the layer each path belongs to, live in `packages/cli/src/generator/utils/path-allowed.ts` (`OPERATIONS_PATTERN_PATHS`, `layerOfPattern`, which maps every `@api` path to `api`).
- The backend SDL template and the `@api` index template already ask `isAllowPath` per resolver and per controller file. An operation whose files are disallowed loses its SDL field and its registration in the module with no further template change.
- `find`, `findById`, `get`, `paginate`, `updateById` and `deleteById` have no entry in `OPERATIONS_PATTERN_PATHS`, and the `create` entry has no DTO. Excluding them retires nothing in the backend; today modules compensate with `excludedFiles` (23 YAMLs, measured in T-154).
- The frontend documents template emits the four reads unconditionally and gates only the six mutations by the `ui` layer. The frontend `graphql-codegen` validates every document against `../backend/src/**/*.graphql` at `prestart` and `prebuild`, so a document for a removed field breaks the build.
- The CLI never deletes a file it stops emitting (`cli-first-workflow.md`, «the CLI does not delete already-generated files»).
- The `OAuthCredential` type and `OAuthCreateCredentialInput` are imported from `@api/graphql` by the credential repository and services; the token flows write the audit row through them.
- The permission seed template emits every module's permissions regardless of `excludedOperations`.

## Goals / Non-Goals

**Goals:**

- The YAML can retire one transport of one operation, or one operation entirely, and the regeneration honors exactly that declaration.
- Every unconsumed endpoint of `o-auth` and `iam` that the audit lists is retired, and a later regeneration does not bring it back.
- Every YAML that declares `layers: [api, ...]` today generates the same output as before, for every operation whose artifact set did not change; `create` with `api` additionally drops its REST DTO.

**Non-Goals:**

- Retiring the REST CRUD of the other bounded contexts. The capability exists after this change; using it elsewhere is a separate decision.
- Purging the permissions of retired operations. A permission with no endpoint grants access to nothing, and the seed already emits permissions for operations excluded long ago (`oAuth.credential.create`).
- Removing the aggregate REST DTO (`<bc>-<module>.dto.ts`) that the REST controllers share. It stays emitted while the module exists; it carries no endpoint.
- The `OAuthRefreshToken.tokenHash` relation path (T-286).

## Decisions

### D1 — Split the `api` layer into `rest` and `graphql`, with `api` as their shorthand

The layer vocabulary becomes `api`, `rest`, `graphql`, `app`, `ui`. `rest` holds an operation's REST controller and its REST DTO; `graphql` holds its resolver and, through the resolver, its SDL field. `api` resolves to `rest` + `graphql`; listing it together with one of them resolves to the union. `layerOfPattern` decides the layer from the path segment (`controllers` and `dto` → `rest`, `resolvers` → `graphql`, `@app` → `app`) instead of from `@api` alone.

Alternatives considered (explored with the owner, 2026-10-18):

- **A — `excludedFiles` path by path.** Works today with no generator change, but writes about 300 paths into 21 YAMLs. The YAML then lists files instead of declaring intent, and nobody can read it.
- **C — a module-level transport declaration** (for example `apiTransports: [graphql]`). One line per module, but not atomic: T-280 will need REST on one operation of a module whose other operations speak GraphQL only, and C would need a per-operation exception on top — two mechanisms that collide. Rejected by the owner for that reason.
- **B — per-operation, per-transport layers.** Atomic, one mechanism, extends a grammar that already exists. Chosen.

Keeping `api` as a shorthand preserves the 21 YAMLs that declare `layers: [api, ui]` today, with one difference: a `create` entry qualified with `api` also drops its REST DTO, because `api` includes `rest`.

### D2 — Architectural Artifact Gate for the grammar change

The layer vocabulary is part of the generation contract, so it passes the gate of the root `CLAUDE.md`:

1. **Reason.** The audit measured about 245 unconsumed endpoints in `o-auth` and `iam`, among them a password write (`iamUpdateUserById`) and an impersonation route; the YAML cannot retire REST without GraphQL, and cannot retire the read and by-id operations at all.
2. **Conflict with existing artifacts.** `excludedFiles` covers the need only path by path (alternative A). `excludedOperations` covers it only for both transports at once and only for the operations in the path table. No existing mechanism declares one transport of one operation. The change extends `excludedOperations` instead of adding a new property.
3. **Impact.** The JSON schema `aurora-2.0.json` (layer enum and descriptions) and its fixtures change; the loader, the path table, `isOperationExcluded` and the schema-loader guards that reason about "every layer" change; the frontend documents template changes. From now on every new operation added to the path table must classify its `@api` paths as `rest` or `graphql`. Removing the split later means mapping `rest`/`graphql` back to `api`, which is mechanical.
4. **Documentation for future executions.** `.claude/skills/catalyst-schema/types-reference.md` (and its CLI mirror) documents the five layers and what each holds; `cli-first-workflow.md` of the handler-composer skill (and its mirror) points to it; the docs guide `exclude-generated-apis.md` gains the layer-qualified form, which it does not document today.
5. **Consent.** The owner approved option B in `/opsx:explore` on 2026-10-18 after comparing A, B and C; acceptance criterion 9 of T-287 records the explicit approval of this section before the generator is touched.

### D3 — Extend the path table; the plain-string change is measured first

`OPERATIONS_PATTERN_PATHS` gains `find`, `findById`, `get`, `paginate`, `updateById` and `deleteById`, each with its controller, resolver, handler and service paths, and `create` gains its DTO (this folds in T-258). This changes what an existing plain-string exclusion of those operations removes: for the six read and by-id operations it now removes the `@app` handler and service as well; for `create` (whose handler and service were already in the table) it adds only the REST DTO.

A spec-format limit to know when reading the deltas: `openspec validate` refuses a MODIFIED requirement that drops a scenario the current spec has, so a few scenarios keep their old name (for example «REST endpoint delegates to the same composite handler») while their body states that the route no longer exists.

Before the change lands, every YAML in `blueprint/` that excludes one of those operations as a plain string is measured: who consumes its `@app` handler and service (`@bridges`, seeders, other handlers). Where something does, the entry moves to the layer-qualified form that keeps `app`. The framework does not guess this (golden rule 1); the YAML declares it.

### D4 — The frontend gates the four reads by the `ui` layer

`find`, `findById`, `get` and `paginate` join `FRONTEND_GATED_OPERATIONS`, and the documents template gates their documents and type imports exactly like the mutations. The frontend reads only the `ui` layer: excluding `graphql` does not imply `ui`. A YAML that retires the GraphQL field but forgets `ui` keeps a document for a missing field, and `graphql-codegen` fails at the next build — a visible failure at the declaration that caused it (golden rule 2), not a silent inference.

The same gate reaches every frontend artifact that consumes a read: the resolvers template emits the list resolver only when `paginate` is not excluded for `ui` and the detail resolver only when `findById` is not, and `generateFrontRoutes` inserts the list route and the edit routes under the same conditions (as it already does for `/new` with `create`). The components follow the same gate: `generateModuleFiles` writes no list component without `paginate` and no detail component without `findById`, because `useGraphqlList` and `useGraphqlDetail` require `queryPagination` and `queryObject`, which the configs omit. Without `findById` every detail route goes too, `/new` included, since each one loads the detail component; the list drops its New and Edit affordances and, in dialog mode, falls back from the aggregate shell to the plain list composable and emits no form. On regeneration `generateFrontRoutes` removes a list route it owns (it loads this module's list component) when `paginate` becomes excluded, as it already removes owned detail routes; a hand-written route at the same path stays. The resolvers also stop importing a columns file the YAML excludes. Both defects surfaced when `iam/user` was regenerated, where a resolver imported an excluded file and the list and detail resolvers referenced config properties this change omits.

### D5 — How the o-auth and iam YAMLs declare the retirement

For each operation of the audit inventory (Appendix):

| Audit verdict | `@app` used inside the backend | YAML entry |
| --- | --- | --- |
| GraphQL live, REST dead | — | `{ operation: <op>, layers: [rest] }` |
| Both dead | yes | `{ operation: <op>, layers: [rest, graphql, ui] }` |
| Both dead | no | `<op>` (plain string) |

The inline pivots (`application-client` in `application.aurora.yaml`, `role-account` in `role.aurora.yaml`, `tenant-account` in `tenant.aurora.yaml`) declare their own `excludedOperations` inside the `pivot:` block. A module left with no controller and no resolver keeps its `@api` index with empty arrays, as `o-auth/session` already does. Each `@app` use is measured per operation before choosing between the last two rows (T-287 notes, task 1.2). A use by a sibling handler of the same module that stays counts as internal use: several create, update and delete handlers import their module's own `FindById` service, so dropping that service's `app` layer would break them.

The four bulk operations of `iam/account` and `iam/tenant` (`iamUpdateAccounts`, `iamDeleteAccounts`, `iamUpdateTenants`, `iamDeleteTenants`) are excluded completely (plain string): nothing calls them on any layer (measured; only their barrels and one comment name them). Their guards go with them, and the bulk cases of BR-IAM-TENANT-001, BR-IAM-ACCOUNT-002, BR-IAM-ACCOUNT-003 and BR-IAM-ACCOUNT-008 are derogated with successors (D8). If a bulk write is needed later, the YAML declares it and the generator emits it again (owner decision, 2026-10-18).

### D6 — Hand-written impersonation route and generated leftovers

`POST /api/o-auth/impersonate` lives in the hand-written `flows` folder, so no YAML entry reaches it. Its controller and spec are deleted, and its entry leaves the `flows` barrel's controllers array in the same commit (HR-FLOWS-001); the composite handler keeps serving the resolver.

Files this change retires are deleted in the same change, never left as orphans (HR-CODEGEN-001). The list is derived from the YAML entries this change adds — the artifacts of each newly excluded operation and layer — and never from "every file the regeneration does not emit": some modules keep hand-maintained files that a pre-existing exclusion covers (for example `IamCreateUserHandler` under the plain `create` of `iam/user`), and those stay; the module registrations stay the generated ones (HR-MODULES-001), and no deep import of a removed file remains (HR-BARRELS-002).

### D7 — `credential`: the SDL becomes generated again; the type stays

`o-auth-credential.graphql` leaves `excludedFiles`. Its original reason («internal create yes, write transport no») is now expressible with layers on `create`. The generated SDL keeps the enum, the `OAuthCredential` type and the create input the `@app` layer imports, and has no `Query` or `Mutation` field. The type remains in the schema as an unreferenced type; GraphQL keeps unreferenced types (measured with `makeExecutableSchema`).

### D8 — Business rules: derogation with successor

The rules whose case tables name retired transports or the retired bulk operations (proposal, «Business rules affected») are derogated, each with a successor that keeps the invariant on the transports that remain. Alternative (c), justifying no conflict, would leave cases in the catalog that cite endpoints that no longer exist. The successors are crystallized by `/business-rules:promote` after archive. The masked-field guard test that used `iamGetUsers` moves to the `account.user` relation, which stays.

### D10 — HTTP exceptions of the live iam writes carry their `statusCode`

Retiring the REST twins exposed a defect the GraphQL transport always had: `@nestjs/apollo` treats an exception as HTTP only when its response body carries `statusCode`, so a `ConflictException({ message, translation })` reached GraphQL clients as `INTERNAL_SERVER_ERROR` with no `translation`. The managed-record lock and the create and update-by-id validations of `iam/account` (9 sites) gain `statusCode` in their bodies; the unit specs assert it, and the self-service e2e asserts the GraphQL `409` with its translation. The `o-auth` client reader bridge (`OAuthClientReaderAdapter`, which `iamCreateAccount` and `iamUpdateAccountById` call) gains it too, with a unit assertion. Measured on 2026-10-18 over `@app`, `@api` and `@bridges` of `iam` and `o-auth`: no exception body lacks it any more. The other 21 sites in the backend are outside this change's lane (owner decision: fix it here for the surface this change leaves as the only transport).

### D9 — Test strategy

Generator logic is test-first, runner `pnpm cli:test`:

- loader: `rest` and `graphql` accepted, `api` resolves to both, unknown layer rejected, union of `api` with `rest`;
- path table: each new operation's paths and layers; `create` DTO under `rest`;
- templates: the SDL omits a field whose `graphql` layer is excluded and keeps it when only `rest` is; the `@api` index drops the controller or the resolver accordingly; the frontend documents template omits an excluded read and its type imports;
- byte-identity: a fixture with `layers: [api, ui]` on an operation whose artifact set did not change generates the same output as before.

Each test must fail if the logic it covers is broken (a test that passes with the gate removed is a finding). Backend acceptance tests that call retired operations are deleted or moved to a transport that stays; the client-credentials e2e moves its protected call from `POST /api/iam/tags/get` to the live GraphQL `iamPaginateTags`. End-to-end verification: the backend boots, schema introspection has no retired field, the protocol routes and the two public reset routes answer, and the frontend `graphql-codegen` and build pass.

## Risks / Trade-offs

- [A plain-string exclusion in another bounded context starts deleting an `@app` handler something still uses] → D3 measures every such YAML before the generator change merges; the scoped backend boot and tests catch a missed one.
- [A forced regeneration of about 21 modules produces many `.origin` files, and a bulk accept adopts unrelated template drift] → reconcile one file at a time, hunk by hunk, by relevance first (catalyst-cli skill); revert the bounded-context seed, navigation and icon files unless the change owns the hunk.
- [The JSON schema lives in another repository (`aurora-json-schema`)] → its change ships with this one; until it is published, editors flag `rest`/`graphql` in YAMLs as invalid while the CLI accepts them.
- [A satellite application built outside this repository calls a retired REST route] → the owner confirmed no integration exists; a future one declares the operation it needs (T-280).
- [The `credential` SDL regenerated by the template differs from the hand-maintained one in a field the `@app` layer relies on] → the backend type check and the credential tests fail at the regeneration, before merge.

## Migration Plan

1. Generator: grammar, path table, templates and their tests; measure the plain-string YAMLs (D3) and migrate the ones that need `app`.
2. JSON schema and docs updated in their repositories.
3. YAMLs of `o-auth` and `iam` declare the retirement; regenerate backend and frontend with `--force`; reconcile `.origin` files; delete the files no longer emitted; delete the hand-written impersonation REST route.
4. Regenerate `graphql.ts` and `aurora.types.ts`; boot the backend; run the scoped tests and the frontend build.

Rollback is a revert of the merge: the change removes code and adds no data migration.

## Appendix — Audit inventory (2026-10-18)

«Dead» means no consumer in `frontend/src`, `packages/core-front`, `packages/core-back`, the CLI frontend and backend application templates, or `scripts/`. Tests are not consumers.

**REST**: every CRUD route of every module of `o-auth` and `iam` is dead (53 in `o-auth`, 108 in `iam`), plus `POST /api/o-auth/impersonate`. Kept: the `o-auth` flow routes (token, revoke, authorize, logout, sign-in, sign-in/two-factor, the two enrollment routes, JWKS) and `iam/user/forgot-password`, `iam/user/reset-password`.

**GraphQL — dead in `o-auth` (25)**:

- access-token: `oAuthFindAccessTokenById`, `oAuthFindAccessToken`
- application: `oAuthFindApplication`
- application-client (all 9): `oAuthFindApplicationClient`, `oAuthFindApplicationClientById`, `oAuthGetApplicationsClients`, `oAuthPaginateApplicationsClients`, `oAuthCreateApplicationClient`, `oAuthCreateApplicationsClients`, `oAuthUpdateApplicationClientById`, `oAuthDeleteApplicationClientById`, `oAuthDeleteApplicationsClients`
- authorization-code: `oAuthFindAuthorizationCode`, `oAuthGetAuthorizationCodes`, `oAuthDeleteAuthorizationCodes`
- client: `oAuthFindClient`
- credential (all 4): `oAuthFindCredential`, `oAuthFindCredentialById`, `oAuthGetCredentials`, `oAuthPaginateCredentials`
- refresh-token: `oAuthFindRefreshTokenById`, `oAuthFindRefreshToken`, `oAuthGetRefreshTokens`
- scope: `oAuthFindScope`, `oAuthGetScopes`

**GraphQL — dead in `iam` (59)**:

- account: `iamFindAccount`, `iamUpdateAccounts`, `iamDeleteAccounts`
- user (all 9): `iamFindUser`, `iamFindUserById`, `iamGetUsers`, `iamPaginateUsers`, `iamCountUser`, `iamUpdateUserById`, `iamUpdateUsers`, `iamDeleteUserById`, `iamDeleteUsers`
- role: `iamFindRole`, `iamGetRoles`, `iamCreateRoles`, `iamUpdateRoles`, `iamDeleteRoles`
- permission: `iamFindPermission`, `iamGetPermissions`, `iamCreatePermissions`, `iamUpdatePermissions`, `iamDeletePermissions`
- permission-role: `iamFindPermissionRole`, `iamFindPermissionRoleById`, `iamPaginatePermissionsRoles`, `iamCreatePermissionRole`, `iamUpdatePermissionRoleById`, `iamUpdatePermissionsRoles`, `iamDeletePermissionRoleById`
- role-account (all 10) and tenant-account (all 10): every find, get, paginate, create, bulk create, update, bulk update, delete and bulk delete
- tenant: `iamFindTenant`, `iamCreateTenants`, `iamUpdateTenants`, `iamDeleteTenants`
- bounded-context: `iamFindBoundedContext`, `iamCreateBoundedContexts`, `iamUpdateBoundedContexts`, `iamDeleteBoundedContexts`
- tag: `iamFindTag`, `iamGetTags`

Every other GraphQL operation of both bounded contexts is live and keeps its GraphQL transport.
