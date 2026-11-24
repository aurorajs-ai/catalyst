## Why

The `o-auth` and `iam` bounded contexts expose about 245 API endpoints that nothing consumes, several of them over sensitive data: `iamUpdateUserById` accepts a `password`, `POST /api/o-auth/impersonate` mints a token for another account, and the `role-account` and `tenant-account` pivots read and write role and tenant assignments. A consumer audit (2026-10-18, T-284 session) measured it: in `o-auth` 25 of 54 GraphQL operations and 54 of 63 REST routes have no consumer; in `iam` 59 of 110 GraphQL operations and 108 of 110 REST routes have none. No REST CRUD route of either bounded context has a consumer — the admin frontend speaks GraphQL only — and the owner confirmed that no external integration exists yet. Each unconsumed endpoint is attack surface with no value, and the YAML cannot retire most of them today: the `api` layer of `excludedOperations` removes REST and GraphQL together, and `find`, `findById`, `get`, `paginate`, `updateById` and `deleteById` have no entry in the generator's path table, so excluding them retires nothing in the backend.

## What Changes

- **Generator grammar.** The layer vocabulary of a layer-qualified `excludedOperations` entry gains `rest` (REST controllers and their DTOs) and `graphql` (resolvers and their SDL fields). `api` stays valid as the shorthand of both, so a YAML that declares `layers: [api, ...]` generates the same output as before for every operation whose artifact set did not change (`create` with `api` additionally drops its REST DTO).
- **Generator path table.** `OPERATIONS_PATTERN_PATHS` gains entries for `find`, `findById`, `get`, `paginate`, `updateById` and `deleteById`, and the `create` entry gains its `@api` DTO (folds in T-258).
- **BREAKING (generator).** A plain-string exclusion of `updateById`, `deleteById`, `find`, `findById`, `get` or `paginate` starts removing backend artifacts it did not remove before, including the `@app` handler and service; a plain `create` also removes its REST DTO. Every YAML in `blueprint/` that declares one of them is measured first; where the backend still uses the `@app` artifact, the entry moves to the layer-qualified form that keeps `app`.
- **Frontend documents template.** The four read documents (`paginate`, `get`, `findById`, `find`) are gated by the `ui` layer exactly like the six mutations, so `graphql-codegen` never receives a document for a field the schema no longer has.
- **o-auth and iam YAMLs.** They declare, operation by operation, the retirement of every REST CRUD route and of every GraphQL operation the audit found unconsumed, including the inline pivots `application-client`, `role-account` and `tenant-account`. The regenerated code drops those controllers, resolvers, SDL fields, DTOs and frontend documents. `excludedFiles` entries that only covered these gaps are removed, and `o-auth-credential.graphql` becomes generated again (folds in T-284).
- **BREAKING (API).** Every REST CRUD route of `o-auth` and `iam` is removed. The REST twin `POST /api/o-auth/impersonate` is removed by hand (it lives in the hand-written `flows` folder); the GraphQL mutation `oAuthCreateImpersonateToken` stays. The OAuth protocol routes (token, revoke, authorize, logout, sign-in and its two-factor steps, JWKS) and the public `iam/user/forgot-password` and `iam/user/reset-password` routes stay.
- **Kept on purpose.** The `OAuthCredential` type stays in the schema: the internal audit write (`OAuthCreateCredentialService` and its repository) imports it from `@api/graphql`. No query returns it.
- **Out of scope.** The relation path from a live `iam` read to `OAuthRefreshToken.tokenHash` is tracked by T-286. The REST CRUD of the other bounded contexts stays as it is.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `module-generation-cli`: the layer vocabulary gains `rest` and `graphql` with `api` as their shorthand; the plain-string guarantee changes for the operations that gain path-table entries.
- `backend-module-generator`: a layer-qualified exclusion splits `@api` emission into REST and GraphQL; the read and by-id operations and the `create` DTO become excludable.
- `frontend-graphql-documents`: the end-to-end exclusion gate covers the four read documents.
- `frontend-module-generator`: the generated resolvers and routes follow the frontend exclusion of the reads and of the columns file.
- `oauth-account-impersonation`: impersonation is exposed over GraphQL only; the REST response requirement is removed.
- `iam-two-factor-authentication`: the requirements that name the REST user update-by-id endpoint and `iamUpdateUserById` drop the retired transports.
- `iam-account-create-orchestration`: the REST update-by-id and bulk update paths of `iam/account` are retired.
- `iam-managed-records`: the managing-module reservation and the bulk failure apply to the transports that remain.

## Business rules affected

- BR-OAUTH-CREDENTIAL-004 — deroga (its subject is the REST response of `POST /api/o-auth/impersonate`, which this change retires; a successor keeps the GraphQL response)
- BR-OAUTH-CREDENTIAL-003 — deroga (case 7 reads the audit with `oAuthGetCredentials`, which this change retires; a successor keeps the audit-write invariant)
- BR-IAM-USER-002 — deroga (cases 1, 4 and 5 use `iamGetUsers`, `iamUpdateUserById` and `iamDeleteUserById`; a successor keeps the masked-field query guard on the transports that remain)
- BR-IAM-USER-009 — deroga (cases 1, 9 and 10 name the user read API, the REST user update-by-id and `iamUpdateUserById`; a successor keeps the 2FA masking and write rules on the transports that remain)
- BR-IAM-USER-005 — deroga (case 12 names `iamUpdateUserById`; a successor keeps the case with `iamUpdateAccountById`)
- BR-IAM-ACCOUNT-003 — deroga (cases 1 to 8 are the REST create, update-by-id and bulk update of `iam/account`, and the bulk update is retired on every layer; a successor keeps the GraphQL create and update-by-id)
- BR-IAM-ACCOUNT-002 — deroga (its bulk-update case lives in `IamUpdateAccountsHandler`, which this change retires; a successor keeps the type immutability on the writes that remain)
- BR-IAM-ACCOUNT-008 — deroga (its bulk update and delete cases use the retired bulk operations; a successor keeps the managed-account reservation on update-by-id and delete-by-id)
- BR-IAM-TENANT-001 — deroga (its bulk update and delete cases use the retired bulk operations; a successor keeps the managed-tenant reservation on update-by-id and delete-by-id)
- BR-OAUTH-CREDENTIAL-001 — mantiene (the vetoes live in the composite handler; only its `paths` and «Implementa» lines lose the REST controller)
- BR-IAM-ROLE-003 — mantiene (only its «Implementa» line names the REST controllers)
- BR-IAM-USER-006, BR-IAM-USER-007, BR-IAM-USER-008 — mantiene (the public REST reset routes stay)
- BR-IAM-ACCOUNT-009, BR-IAM-ACCOUNT-010, BR-IAM-ACCOUNT-011 — mantiene (they use live GraphQL operations)

### Nuevas

- en `o-auth/credential` — La respuesta GraphQL de la impersonación devuelve el token con sus miembros RFC 6749
- en `o-auth/credential` — Toda impersonación correcta escribe su fila de auditoría con el actor y la cuenta destino
- en `iam/user` — El guard de consultas rechaza cualquier referencia a un campo enmascarado de IamUser en las lecturas que exponen la relación con el usuario
- en `iam/user` — El segundo factor se enmascara en lectura y solo lo escriben sus operaciones dedicadas, en los transportes vigentes
- en `iam/user` — La escritura de administración de `avatar` por `iamUpdateAccountById` no valida la foto
- en `iam/account` — Las columnas derivadas de cuenta son de solo lectura para el cliente en el contrato GraphQL
- en `iam/account` — El tipo de una cuenta no cambia después de crearla, en las escrituras vigentes
- en `iam/account` — Una cuenta con `managedBy` informado solo la modifica o borra por id el módulo que la gestiona, salvo el titular desde su propio perfil
- en `iam/tenant` — Un tenant con `managedBy` informado solo lo modifica o borra por id el módulo que lo gestiona

## Harness rules applicable

- HR-CODEGEN-001 — COMPLY: generated files change through the CLI and `.origin` reconciliation; generated files the CLI no longer emits are deleted in the same change, never left as orphans.
- HR-FLOWS-001 — COMPLY: the hand-written impersonation controller is deleted together with its entry in the `flows` barrel's controllers array; the composite handler keeps serving the resolver.
- HR-MODULES-001 — COMPLY: retirement edits the existing generated module registrations; no parallel module is added.
- HR-BARRELS-002 — COMPLY: the regenerated barrels are the only export surface, and no deep import of a removed controller, resolver or DTO remains.
- HR-BARRELS-004 — COMPLY: barrel arrays are regenerated, not hand-maintained.

## Impact

- **Generator (`packages/cli`)**: `generator/domain/excluded-operations.ts`, `generator/utils/path-allowed.ts`, `generator/domain/property-filters.ts`, `generator/domain/schema-loader.ts` guards, the backend SDL and `@api` index templates, and the frontend documents template; their tests. The packager mirror and the CLI-shipped skill mirrors regenerate.
- **Grammar outside this repo**: `aurora-json-schema/aurora-2.0.json` (layer enum and descriptions) and its fixtures; the guide `exclude-generated-apis.md` in `aurora-catalyst-docs`.
- **YAMLs**: every `blueprint/o-auth/*.aurora.yaml` and `blueprint/iam/*.aurora.yaml` that has unconsumed operations, and every other YAML in `blueprint/` whose plain-string exclusion changes meaning.
- **Backend**: `backend/src/@api/o-auth/**` and `backend/src/@api/iam/**` (controllers, resolvers, DTOs, SDL, barrels, module registration), `backend/src/@api/graphql.ts`, and acceptance tests that call retired operations — among them the client-credentials e2e, which uses `POST /api/iam/tags/get` as its protected endpoint.
- **Frontend**: the documents and configs of `frontend/src/app/domains/admin/apps/o-auth/**` and `iam/**` that reference retired operations, and `frontend/src/app/aurora.types.ts`.
- **Docs and skills**: `.claude/skills/catalyst-schema/types-reference.md` and its CLI mirror; `backend/.claude/skills/catalyst-handler-composer/references/cli-first-workflow.md` and its mirror; `packages/cli/CHANGELOG.md`.
- **Board**: T-287 carries the change; T-284 and T-258 are folded in and archived when it merges.
