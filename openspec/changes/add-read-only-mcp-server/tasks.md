# Tasks

Backlog task: T-467. Planned files:

- `blueprint/o-auth/application.module.yaml`, `authorization-code.module.yaml`, `access-token.module.yaml`, and the
  `fixture` module chosen for the e2e
- `backend/src/@app/o-auth/` (flows: authorize, create-token, metadata; generated o-auth aggregates after regen)
- `backend/src/@api/o-auth/` (flows controllers and barrel)
- `backend/src/@aurora/modules/authentication/` (signer audience)
- `blueprint/packages/mcp.yaml` (new), `backend/src/@app/mcp/` and `backend/src/@api/mcp/` (new), `backend/src/@config/mcp/` (new), `aurora.lock.yaml`, `backend/src/project.composition.ts`,
  `backend/src/main.ts`, `backend/package.json`
- `backend/test/acceptance/o-auth/`, `backend/test/acceptance/mcp/`
- `frontend/src/app/domains/auth/sign-in/` and its `auth` i18n files
- `packages/core-back/src/modules/type-handlers/shared/type-handler.types.ts` and `TYPE-HANDLERS.md`
  (supervised-only path: interactive session)
- `packages/cli/` (schema loader, model, field-schema template and scalar-entry partial, field-schema
  composition writers, `CLAUDE.md`)
- `.claude/skills/catalyst-schema/SKILL.md`, `.claude/skills/catalyst-cli/SKILL.md`,
  `backend/.claude/skills/catalyst-project-structure/SKILL.md`, `.claude/skills/REGISTRY.md`

TDD is active for every hand-written task (red → green → refactor, `superpowers:test-driven-development`).
Files carrying `@aurora-catalyst-generated` are never tested directly; generator logic is tested through its
templates with `pnpm cli:test`.

## 0. Gate

- [x] 0.1 Obtain explicit owner consent for the architectural artifacts listed in design.md ("Architectural
  artifacts (pending human consent)": A1 `hasMcp`, A2 field descriptions in FieldSchema and the MCP module entry, A3 `/mcp` and
  the `mcp` package, A4 discovery endpoints) — verify: the owner's consent is recorded in T-467 before
  any task below starts; without it, record the need as a deferred follow-up and stop.

## 1. o-auth data model

- [x] 1.1 Run `pnpm cli:build`, then widen `OAuthApplication.code` to `maxLength: 255` and amend its
  description to admit a CIMD URL, add nullable `resource` (varchar 2046) to `authorization-code.module.yaml`
  and nullable `audience` (varchar 2046) to `access-token.module.yaml`, each with a WHY description (`catalyst-schema`)
  — verify: YAMLs load in `catalyst generate`.
- [x] 1.2 Regenerate the three o-auth modules (`catalyst generate back module --name=o-auth/<module> --force`),
  reconcile every `.origin` file one by one (`catalyst-cli`), generate the Drizzle migration — verify:
  `catalyst origin list` is empty, the migration alters exactly the three columns, and
  `pnpm --filter aurora-back test src/@app/o-auth/` passes.

## 2. Resource indicators and token audience

- [x] 2.1 Write failing tests, then add an optional `audience` input to `IJwtSigner.signAccess` / `JwtSignerAdapter`
  (absent → `aud = clientId`) — verify: `pnpm --filter aurora-back test src/@aurora/modules/authentication/`.
- [x] 2.2 Write failing tests, then make `/authorize` accept `resource` only equal to `MCP_RESOURCE_URL`
  (`invalid_target` 400 otherwise, also when undeclared) and store it on the code; keep the
  `@rule BR-OAUTH-AUTHCODE-007` citation — verify: `pnpm --filter aurora-back test src/@app/o-auth/flows/application/authorize/`.
- [x] 2.3 Write failing tests, then in the `authorization_code` exchange validate an optional `resource` against the
  code (mismatch → `invalid_target`, code not consumed), sign `aud = resource` and persist `audience` on the
  access row — verify: `pnpm --filter aurora-back test src/@app/o-auth/flows/application/create-token/`.
- [x] 2.4 Write failing tests, then make the refresh grant copy the rotated access row's `audience` and refuse a
  mismatched `resource` before rotation, citing `@rule BR-OAUTH-REFRESHTOKEN-001` on the touched function — verify:
  same scoped command; the existing rotation and family-revocation tests stay green.

## 3. CIMD at the authorization endpoint

- [x] 3.1 Write failing tests, then add a CIMD document fetcher port in `@app/o-auth/flows` and its HTTP adapter
  (`https` only, no redirects, 5 s timeout, 5 KB cap, host allow-list from `OAUTH_CIMD_ALLOWED_HOSTS` checked
  before any request) — verify: adapter spec covers each refusal with no outbound call on a non-listed host.
- [x] 3.2 Write failing tests, then add the CIMD branch to `OAuthAuthorizeHandler` for an `https` `client_id`:
  registered `NONE` application, allow-list, document `client_id` equality, `redirect_uri` in `redirect_uris`,
  existing `OAuthClient.redirect` match, all before the session check; log the rejected `client_id` of an
  unregistered URL — verify: `pnpm --filter aurora-back test src/@app/o-auth/flows/application/authorize/`.
- [x] 3.3 Write failing tests, then require a fresh session for CIMD clients (`o_auth_session.createdAt` within
  `OAUTH_CIMD_MAX_AUTH_AGE_SECONDS`, default 60) and return the sign-in redirect otherwise; non-CIMD clients
  unchanged — verify: same scoped command, including the "two-hour-old session" and SPA scenarios.
- [x] 3.4 Add e2e scenarios in `backend/test/acceptance/o-auth/` with a stub CIMD host: unregistered URL,
  non-listed host, document mismatches, stale session redirect, fresh session code, `resource` round trip to
  `aud` — verify: `pnpm --filter aurora-back test:e2e test/acceptance/o-auth/`.

## 4. Authorization-server metadata

- [x] 4.1 Write failing tests, then add the RFC 8414 metadata controller to the o-auth flows barrel
  (HR-FLOWS-001), served only when `MCP_RESOURCE_URL` is declared, and exclude its path from the `/api` prefix
  in `main.ts` — verify: controller spec plus an e2e `GET /.well-known/oauth-authorization-server` asserting
  every advertised field of the spec.
- [x] 4.2 Add one line on the metadata document to `blueprint/o-auth/CONTEXT.md` — verify: the line names the
  route and the variable that enables it.

## 5. Sign-in host notice

- [x] 5.1 Read `frontend/CLAUDE.md` and `frontend/.claude/skills/transloco-i18n/SKILL.md`; write failing tests in
  `login-form.spec.ts`, then show the translated notice with the host of an `https` `client_id` read from the
  safe `continue` (never `client_name`), and nothing for other clients — verify:
  `pnpm --filter aurora-front exec ng test --include src/app/domains/auth/sign-in/login-form.spec.ts`.
- [x] 5.2 Add the notice key to every language file of the `auth` scope — verify: the spec of 5.1 asserts the
  interpolated Spanish text and `pnpm manual:compile` still passes.

## 6. FieldSchema description and generator

- [x] 6.1 **Interactive session only** (`packages/core-back` is in `SUPERVISED_ONLY_PATHS`; never dispatched):
  add optional `description?: string` to `FieldSchemaScalar` in
  `packages/core-back/src/modules/type-handlers/shared/type-handler.types.ts` (not to `FieldSchemaRelation`)
  and document it in `TYPE-HANDLERS.md` beside `readOnly?`/`createOnly?`. No runtime test: nothing reads the
  field (design.md D11) — verify: core-back and backend type-check, and the existing core-back tests pass.
- [x] 6.2 Write failing tests, then add `hasMcp` to the model and validate it as a literal boolean in
  `schema-loader.ts` — verify: `pnpm cli:test` covers the non-boolean failure naming the module.
- [x] 6.3 Write failing tests, then make the scalar-entry partial emit an escaped `description` for the
  aggregate's own entries only when the module declares `hasMcp: true` — verify: `pnpm cli:test` snapshot of a
  flagged module and a byte-identical unflagged module, plus a description with a quote and a line break.
- [x] 6.4 Write failing tests, then emit the MCP module entry constant (identifier, description, aggregate name,
  read permission, paginate operation) in the field-schema template of flagged modules, and fail generation
  before any write when a flagged module excludes `paginate` — verify: `pnpm cli:test`.
- [x] 6.5 Write failing tests, then extend `registerModuleInProjectFieldSchemas` to upsert or remove the entry in
  `projectMcpModules` of `project.composition.ts`, and `generateFieldSchemas` to emit `auroraMcpModules` for
  flagged package modules — verify: `pnpm cli:test` composition writer tests (upsert, removal, idempotence).
- [x] 6.6 Document: `packages/cli/CLAUDE.md` section "MCP exposure", `hasMcp` paragraph in `catalyst-schema`
  SKILL.md next to `hasAssistant`, a mention in `catalyst-cli` SKILL.md; then invoke
  `catalyst-update-skill-registry` — verify: `.claude/skills/REGISTRY.md` regenerated with no drift.
- [x] 6.7 Run `pnpm cli:build`, set `hasMcp: true` on the `fixture` module used by the MCP e2e and regenerate it
  — verify: its field schema carries descriptions, its entry is registered in `project.composition.ts`, and
  `catalyst origin list` is empty.

## 7. MCP module

- [x] 7.1 Add the official MCP TypeScript server SDK to `backend/package.json` pinned to an exact version older
  than the repository's minimum release age — verify: `pnpm install` succeeds and the lockfile changes only for it.
- [x] 7.2 Write failing tests, then create the `mcp` package (manifest `blueprint/packages/mcp.yaml`, `@app/mcp`, `@api/mcp`) with its module-entry type, DI tokens for the
  field-schema registry and the module entries bound in `@config/mcp/`, and boot validation of `MCP_RESOURCE_URL` (fails under a strategy other than
  `local-provider`; absent → no routes); no import of another bounded context (HR-BRIDGES-004), no import into
  `AuthenticationModule` (HR-MODGRAPH-001) — verify: `pnpm --filter aurora-back test src/@app/mcp/ src/@api/mcp/ src/@config/mcp/`.
- [x] 7.3 Write failing tests, then add the MCP guard (composes `AuthenticationJwtGuard`, requires
  `req.user.audience === MCP_RESOURCE_URL`) and the exception filter writing
  `WWW-Authenticate: Bearer resource_metadata=…` (`error="invalid_token"` when a token was presented) — verify:
  same scoped command.
- [x] 7.4 Write failing tests, then add the RFC 9728 metadata controller and the stateless Streamable HTTP
  controller at the path of `MCP_RESOURCE_URL`, both excluded from the `/api` prefix in `main.ts` — verify:
  same scoped command.
- [x] 7.5 Write failing tests, then implement `list_resources`, `describe_resource` and `query_resource` with titles
  and `readOnlyHint: true`; `describe_resource` reads the field-schema registry (relation target resolved by
  reference, `password`/`encrypted` omitted); `query_resource` posts the entry's paginate operation to
  `http://127.0.0.1:${APP_PORT}/graphql` with the caller's `Authorization` header, `limit` default 25, max 100;
  unknown and unreadable modules return the same error — verify: same scoped command with a stubbed GraphQL client.
- [x] 7.6 Add e2e in `backend/test/acceptance/mcp/`: 401 with `resource_metadata`, SPA token refused, full
  authorize → token → `initialize` → `tools/list` → `query_resource` on the fixture module, a module without
  the read permission, a tenant-scoped query — verify: `pnpm --filter aurora-back test:e2e test/acceptance/mcp/`.
- [x] 7.7 Write `backend/src/@app/mcp/README.md` (what belongs: transport, tools, reading the
  field-schema registry and module entries, configuration; what does not: business logic, per-module code) and a pointer from
  `backend/.claude/skills/catalyst-project-structure/SKILL.md`; invoke `catalyst-update-skill-registry` —
  verify: README exists and the registry has no drift.

## 8. Integration and quality gates

- [x] 8.1 Review o-auth processes with `/processes:check` and business rules with `/business-rules:check`, and
  the o-auth manual with `catalyst-user-manual` — verify: outcomes (`sin cambios | actualizados <ids>`) recorded
  against acceptance criteria #5 and #6 of T-467.
- [x] 8.2 SPEC CONFORMITY, in fresh context by a read-only verifier (not the implementer): walk every
  requirement and scenario of the seven delta specs and classify each as implemented, partial or missing with
  file:line and covering test; checked boxes are not evidence — verify: report with zero partial or missing
  items; any gap goes back to its group before 8.3.
- [x] 8.3 `/security-review` over the change's diff in fresh context (auth surface, new public endpoints,
  outbound fetch, token audience) — verify: every confirmed finding fixed and re-tested.
- [x] 8.4 `judgment-day` (two blind judges, orchestrator verifies every severe finding, fix, one scoped
  re-judge) plus `/code-review high` because the diff touches `packages/` — verify: verdict with no open severe
  finding; each new test answers "would it fail if the logic broke?".
- [x] 8.5 Final checks — verify: `pnpm --filter aurora-back test src/@app/o-auth/`, the backend e2e of groups 3,
  4 and 7, `pnpm cli:test`, the login-form spec, `pnpm test:packager`, `pnpm hr:lint-barrels`, Prettier on the
  diff, `pnpm br:validate` and `pnpm processes:validate` all pass.

## 9. Account-level gate: `mcp.access`

- [x] 9.1 Declare `mcp.access` through the existing `BoundedContextDeclaration` mechanism (`mcp.seed.ts`,
  provided by `McpModule`, as `storage-account` does) — verify: the e2e finds the row in `iam_permission`.
- [x] 9.2 TDD: failing guard unit test first, then `McpGuard` answers 403 without `mcp.access` (no
  `WWW-Authenticate`, no 401), audience judged first — verify: `pnpm vitest run src/@api/mcp/infrastructure/mcp.guard.spec.ts`.
- [x] 9.3 Extend the e2e: an account without `mcp.access` gets 403 on `initialize` and on `tools/call`; the
  happy-path accounts hold the permission — verify: `pnpm test:e2e test/acceptance/mcp/mcp-server.e2e-spec.ts` and
  `test/acceptance/o-auth/client-id-metadata-document.e2e-spec.ts`.
- [x] 9.4 Update `backend/src/@app/mcp/README.md` and the MCP variable note of `backend/README.md` — verify: both state
  the permission and the 403.
- [x] 9.5 Packager mirror — verify: `node scripts/packager/publish.mjs` and `pnpm test:packager` pass.

## Workflow follow-up

- Open the PR to `main` after every acceptance criterion of T-467 is ticked with evidence.
- Archive the change; run `/business-rules:promote` (derogation of BR-OAUTH-AUTHCODE-006, its successor and the
  access-token audience rule) and record the promoted ids in T-467.
- With the promoted ids: replace `BR-OAUTH-AUTHCODE-006` by its successor in `o-auth.register-application`
  (`blueprint/o-auth/processes.yaml`) and add the `@rule` citations of the two new rules to the authorize,
  token and MCP guard functions (their ids do not exist before promote, and citing an unknown id is an
  orphan citation).
- Document the archived change with `catalyst-docs-from-spec` and record the docs PR in T-467.
- On the first real Claude connection, read the logged CIMD `client_id`, register its application and client,
  and record the URL in T-467.
