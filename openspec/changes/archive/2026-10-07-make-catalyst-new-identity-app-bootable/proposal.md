## Why

The IAG7 application starts from a project created with `catalyst new` + `catalyst add identity`
(PRD IAG7 §5.2, task T-225). T-176 proved that such a project compiles, but not that it migrates an
empty database, provisions base IAM and boots. Measured on a scratch app on 2026-10-02, the chain
needs ten hand fixes before it reaches a working login — and the last two leave every `@Auth`
endpoint open or every bearer token rejected.

## What Changes

Measured failures (scratch app, empty database `t225_scratch`) and the change that removes each one:

| # | Failure | Change |
| - | ------- | ------ |
| 1 | `catalyst new` ships `.env` without database values and prints no next step | `.env` carries `DATABASE_*` placeholders; `new` prints the documented next steps |
| 2 | The `add identity` banner says to run `catalyst keys` from the backend workspace; the command writes `<cwd>/backend/.keys` (`packages/cli/src/commands/keys/index.ts:40-42`) | The banner says "from the project root", as `backend/README.md` already does |
| 3 | `db:migrate` on an empty database fails: the scaffold ships the 81 reference-app migrations (`scripts/packager/backend/application.mjs:31-62`, glob `**/*`) | The packager ships no `src/database/migrations/**` and no `src/database/procedures/**`; the developer runs `pnpm db:generate`, a documented step |
| 4, 5 | Boot fails: `ACCOUNT_CACHE_INVALIDATOR` and `IAM_ACCOUNT_SESSION_REVOKER` have no provider | The identity install ships and wires `account-cache-invalidator.bridge.ts` and `iam-account-session-revoker.bridge.ts` |
| 6 | Seeders fail: `connection.query[queryKey]` is `undefined` for iam/o-auth (`drizzle-base.repository.ts:402,:521`) | The installer registers iam and o-auth in `aurora-drizzle-schema.ts` AND in `aurora-field-schemas.ts` (the second one feeds the masked-property query guard) |
| 7 | Insert fails: `null value in column "row_id"` — 16 iam/o-auth/tools `*.schema.ts` lack `.generatedByDefaultAsIdentity()` although their YAML declares `autoIncrement: true` | The 16 reference schemas are aligned with what the generator emits |
| 8 | Boot fails: `ON CONFLICT (name, version)` in `tools-load-procedures.service.ts:68` has no matching unique index | `blueprint/tools/procedure.aurora.yaml` declares the composite unique index `tools_procedure_name_version_unique` |
| 9 | Every bearer request answers 401: the packager's `AnonymousAccountLoaderAdapter` / `NullAccessTokenStateReaderAdapter` stay bound locally in `AuthenticationModule` and beat the global bridges | The identity installer removes both local bindings and wires `access-token-state-reader.bridge.ts` |
| 10 | **Anonymous requests pass `@Auth` endpoints**: the packager writes the disabled guards into `auth.decorator.ts` and the installer never restores them | The identity installer restores `AuthenticationJwtGuard` + `AuthorizationPermissionsGuard` in `auth.decorator.ts` |

- **BREAKING** (scaffold content): a project created by `catalyst new` no longer contains the
  reference-app migrations, the flat `000N_*.sql` migrations nor the reference procedures.
- The reference application gets snapshot-only migrations (empty SQL) for the #7 and #8 schema
  changes. Its database keeps its `serial` `row_id` columns and its existing
  `tools_procedure_name_version_unique` index.
- `backend/README.md` is refreshed (stale "NestJS 11", stale `GET /api/auth/verify`) and carries the
  database steps.

Not measured, no change: a browser SPA login through PKCE, and whether `OAUTH_REDIRECT_URI`
(`http://localhost:4201/callback` in `.env`) must match the seeded application redirect
(`http://localhost:4200/auth/callback`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `package-installer-cli`: the identity installer restores the authentication guards and the real
  account loader / access-token state reader, ships and wires three more bridges, registers iam and
  o-auth in both Drizzle aggregators, and tells the user to run `catalyst keys` from the project root
  and `pnpm db:generate`.
- `scaffold-build-verification`: the application template ships no migrations nor procedures, `new`
  documents its next steps, and a project assembled by `new` + `add identity` migrates an empty
  database, boots and serves an authenticated request.

## Business rules affected

- `BR-IAM-USER-002` — mantiene: the scaffold now registers iam/o-auth in the masked-property registry,
  so the rule holds in a new application too.
- `BR-OAUTH-ACCESSTOKEN-003` — mantiene: the real `ACCESS_TOKEN_STATE_READER` replaces the null reader
  once identity is installed.
- `BR-IAM-ACCOUNT-006` — mantiene: the session revoker and cache invalidator bridges make
  deactivation revoke tokens and sessions in a new application.
- `BR-OAUTH-APPLICATION-003` — mantiene: the application secret stays masked through the same registry.

## Harness rules applicable

- `HR-BRIDGES-002` — COMPLY: the three new bridges live in `@bridges/providers/`, binding tokens to
  adapters exposed by their `@bridges/<bc>/<module>/adapters` sub-barrels.
- `HR-MODGRAPH-001` — COMPLY: removing two local providers from `AuthenticationModule` adds no import;
  the module stays a leaf.
- `HR-PORTS-001` — COMPLY: `@aurora` keeps consuming tokens; the adapters stay in the app tier.
- `HR-CODEGEN-001` — COMPLY: the 16 generated `*.schema.ts` are edited in place to match the template
  output, with no `.origin` left.
- `HR-BARRELS-002` / `HR-BARRELS-004` — COMPLY: tokens are imported from module barrels, adapters from
  their sub-barrels.
- `HR-ARTIFACTS-001` — COMPLY: the template mirror under `packages/cli/src/templates/` is regenerated by
  the packager and checked by its existing drift gate.
- `HR-ACL-001`, `HR-PERSISTENCE-001`, `HR-FLOWS-001` — COMPLY: no cast, no persistence delta and no
  protocol flow is touched.

## Impact

- `packages/cli/src/generator/packages/installers/identity.ts`, `package-helpers.ts`, the `new`
  command output, and their tests under `packages/cli/test/generator/packages/`.
- `scripts/packager/backend/application.mjs` and `o-auth.mjs`, and the regenerated mirror
  `packages/cli/src/templates/backend/**`.
- `blueprint/tools/procedure.aurora.yaml`; 16 `*.schema.ts` under `backend/src/@app/{iam,o-auth,tools}`;
  two snapshot-only migrations under `backend/src/database/migrations/drizzle/`.
- `backend/.env` template content and `backend/README.md`.
- Security surface: `auth.decorator.ts`, `AuthenticationModule`, the masked-property registry.
- Unblocks T-170 (install the supplier portal into the IAG7 application).
