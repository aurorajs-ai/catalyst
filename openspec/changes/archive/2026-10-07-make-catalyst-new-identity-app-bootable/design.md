## Context

See proposal.md — Why, and its table of the ten measured failures.

Two producers shape what a new project contains:

```
 reference app (backend/)
        |
        |  node scripts/packager/publish.mjs   (mirror, drift-checked in CI)
        v
 packages/cli/src/templates/backend/
   application/      <- catalyst new   (packager strips IAM: disabled guards,
   packages/<pkg>/   <- catalyst add      anonymous loader, null token reader)
        |
        |  installers/identity.ts  (must undo the strip for its own package)
        v
 new project
```

- The packager (`scripts/packager/backend/application.mjs`) builds a no-IAM application: it writes the
  disabled guards into `auth.decorator.ts` (`cleanAuthGuard`) and binds `ACCOUNT_LOADER` /
  `ACCESS_TOKEN_STATE_READER` locally in `AuthenticationModule` (`cleanAuthenticationModule`). That
  scaffold is correct on its own: it boots in none-mode (`frontend-clean-scaffold-boot`).
- The identity installer already edits composition files through the CLI's AST drivers
  (`ImportDriver`, `DecoratorDriver`, `ArrayDriver`, `CallExpressionDriver`); `authorization-code.ts`
  already rewrites the `UseGuards` call of `auth.decorator.ts`.
- The backend `.env` of a new project is copied from `packages/cli/src/templates/backend/env/.env`, a
  hand-maintained file the packager does not write.
- The 16 `*.schema.ts` of iam, o-auth and tools carry `@aurora-catalyst-generated`; the template emits
  `.generatedByDefaultAsIdentity()` for `autoIncrement: true`, and `iam/tag` already has it.
- The reference database has `serial` `row_id` columns (default `nextval(...)`, `is_identity = NO`),
  including `iam_tag`, whose schema already declares identity. Its migration
  `20260712072603_busy_mystique` emitted `ADD GENERATED ... AS IDENTITY` and is journaled as applied.

## Goals / Non-Goals

**Goals:**

- The identity installer leaves a project that boots, seeds and authenticates, with the same
  authentication wiring as the golden reference.
- Each failure is fixed where it is born: installer for wiring, YAML/schema for data contracts,
  packager for template content, the `.env` template and messages for documentation.

**Non-Goals:**

- No change to the no-IAM scaffold itself: `catalyst new` alone keeps the disabled guards and the
  anonymous loader.
- No migration shipped by the CLI, and no automatic `db:generate`.
- No conversion of the reference database's `serial` columns to identity columns.
- No browser SPA login verification, and no change to `OAUTH_REDIRECT_URI` (not measured).
- No new safety check over a wiring that the type checker or the boot already reports.

## Decisions

### D1. The identity installer undoes the packager's no-IAM defaults

The installer rewrites `UseGuards` in `auth.decorator.ts` to `AuthenticationJwtGuard` +
`AuthorizationPermissionsGuard`, removes the disabled-guard imports, and removes the
`AnonymousAccountLoaderAdapter` / `NullAccessTokenStateReaderAdapter` registrations and their two
`{ provide, useExisting }` bindings from `AuthenticationModule`, with their imports.

- Alternative: stop the packager from writing the defaults, and resolve the guards at runtime from
  `OAUTH_STRATEGY`. Rejected: it changes the no-IAM scaffold, which works as designed, and adds a
  runtime switch where an install-time edit is enough.
- Each edit recognizes two states: the target state already present (second run → no-op) and the
  scaffold state (→ rewrite). Any other state — no `UseGuards` call, or guards that are neither the
  disabled nor the JWT/permissions pair — makes the installer fail naming the file and the element
  (golden rule 2: a silent skip would ship open endpoints). It does not copy the `if (callExpr)` skip
  of `authorization-code.ts`.
- `AuthenticationModule` gains no import, so it stays a leaf (HR-MODGRAPH-001); `@aurora` keeps
  depending on tokens only (HR-PORTS-001).
- Existing primitives cover the edits: `CallExpressionDriver.removeAllArguments/addArgument`,
  `DecoratorDriver.removeDecoratorAdapter` for the `{ provide }` objects, `ArrayDriver.removeItem` for
  the class entries, `ImportDriver.removeUnusedNamedImport` for the imports.

### D2. The three missing bridges travel in the o-auth package

`account-cache-invalidator.bridge.ts`, `iam-account-session-revoker.bridge.ts` and
`access-token-state-reader.bridge.ts` are copied by `scripts/packager/backend/o-auth.mjs`, beside
`iam-client-reader.bridge.ts`. Their adapters (`OAuthAccountSessionRevokerAdapter`,
`OAuthAccessTokenStateReaderAdapter`) live in o-auth, and the cache invalidator is consumed by o-auth's
revoke-token service. `wireBridgesModule` adds the three providers and the three tokens to
`bridges.module.ts`, and `ensureBridgesProvidersExports` adds them to the barrel (HR-BRIDGES-002,
HR-BARRELS-002).

- The other five reference bridges (`iamAccountProvisioner`, `iamBoundedContextWriter`,
  `iamPermissionWriter`, `iamTenantWriter`, `oAuthApplicationProvisioner`) are not added: the measured
  app booted, seeded and authenticated without them (golden rule 3).

### D3. Register iam and o-auth in both Drizzle aggregators

The identity installer calls `registerBcInDrizzleAggregation` for `iam` and `o-auth` and
`registerModuleInFieldSchemaRegistry` for each of their aggregates, as `wireToolsBackend` does for
tools. The field-schema registration is required although boot does not need it: the registry header
documents that an unregistered parent lets a masked child be queried by relation, an exploit already
reproduced end to end in the reference app (BR-IAM-USER-002).

### D4. The template ships no migrations and no procedures

`copyApplication()` excludes `src/database/migrations/**` and `src/database/procedures/**`. The
directories themselves are kept only if the runtime needs them to exist (to be measured during apply;
an empty directory needs a placeholder file to survive the copy). The developer runs `pnpm db:generate`,
announced by `catalyst new` and by the identity installer.

- Alternative: the installer runs `db:generate` (rejected: the CLI would write the developer's
  migration history unasked, an exception `catalyst generate` does not have).
- Alternative: each package ships a pre-generated migration (rejected: it breaks "the CLI distributes
  schema definitions, never migrations", locks the migration to a CLI version and collides with the
  developer's snapshot chain).

### D5. Fix the data contracts at their source, with snapshot-only reference migrations

- The 16 `*.schema.ts` get `.generatedByDefaultAsIdentity()` on `rowId`, edited in place to match the
  template output (HR-CODEGEN-001). A full `catalyst generate` of the three bounded contexts is not
  used: it would rewrite far more than the column.
- `blueprint/tools/procedure.aurora.yaml` declares the composite unique index on the `name` property with
  `index: unique`, `indexName: tools_procedure_name_version_unique` and `indexFields: [name, version]`,
  the shape `automation/state-machine-transition` already uses. The procedure schema is regenerated
  or aligned to the template output.
- The reference app runs `pnpm db:generate` for both changes and empties the SQL of each generated
  migration, keeping the snapshot. Its database keeps `serial` columns and its existing index of the
  same name. `row_id` only orders rows and has no meaning across databases (owner, 2026-10-02), so a
  `serial` and an identity column are equivalent for it. This follows the `iam_tag` precedent.

### D6. Documentation steps

- `packages/cli/src/templates/backend/env/.env` carries a placeholder for every `DATABASE_*` key the
  backend reads.
- `catalyst new` prints the next steps after "created successfully".
- The identity banner says to run `catalyst keys` from the project root (the command resolves
  `<cwd>/backend/.keys`, and `backend/README.md` already says so), then `pnpm db:generate`.
- `backend/README.md` (reference, mirrored) loses the stale "NestJS 11" and `GET /api/auth/verify`
  and gains the database steps.

### D7. Test strategy

TDD on the hand-written installer and packager logic:

- Installer: `pnpm cli:test`, scoped to the files under `packages/cli/test/generator/packages/`
  (`back-installers-tools-identity.test.ts`, `package-helpers.bridges.test.ts`,
  `package-helpers.barrel.test.ts`). Each new behavior gets a failing test first: guards rewritten,
  local bindings removed, six bridges and tokens wired, iam/o-auth in both aggregators, idempotent
  second run, loud failure when `UseGuards` or a binding is missing. A test must fail if the edit is
  removed.
- Packager: `pnpm test:packager` (`node --test`), for the migrations/procedures exclusion and the three
  bridge files in the o-auth tree.
- The 16 schema edits, the YAML index and the `.env` / README / messages carry no logic to unit test;
  the end-to-end chain on a scratch app is their evidence.
- Acceptance: re-run the whole chain on a scratch app with an empty database (spec
  `scaffold-build-verification`, "The full chain reaches an authenticated request").

## Risks / Trade-offs

- [The mirror under `packages/cli/src/templates/` goes stale] → regenerate with
  `node scripts/packager/publish.mjs` before every push; `cli-template-drift-check.yml` fails otherwise
  (HR-ARTIFACTS-001).
- [`authorization-code` and `identity` both rewrite `UseGuards`] → out of scope; both write the same
  two guard names from different barrels. Not measured together, so no change.
- [Reference schema and reference database disagree on identity vs `serial`] → accepted (D5); the
  disagreement already exists for `iam_tag` and has no incident.
- [The scaffold `.env` template is protected from agent reads] → the implementer edits it in an
  interactive session or reports the keys it needs; the boot of the scratch app proves the result.
- [Security surface] → `/security-review` before the verification gate, on `auth.decorator.ts`,
  `AuthenticationModule` and the masked-property registry.

## Migration Plan

- Reference app: two snapshot-only migrations; no data change.
- Existing projects created by an older `catalyst new`: unaffected until they run a newer
  `catalyst add identity`; re-running it is idempotent and applies D1–D3.
- Rollback: revert the commit and regenerate the mirror.
