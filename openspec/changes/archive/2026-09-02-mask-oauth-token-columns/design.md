## Context

See `proposal.md` — Why. This section records only the mechanics that shape the approach, all of
them verified against the code in this repository (paths are `file:line`).

**How masking actually works.** `SecretTypeHandler.format()` returns `undefined` unconditionally
(`packages/core-back/src/modules/type-handlers/handlers/secret.type-handler.ts:33-36`), and
`formatRecordInPlace` assigns that result back onto the record
(`packages/core-back/src/modules/type-handlers/functions/format-record.functions.ts:95`). The key
survives with an `undefined` value; the record is not stripped. That pipeline runs **only through
the three decorators** — `@Format` / `@ApplySchema` / `@Sanitize` — which the generator puts on the
module's read handlers (e.g.
`backend/src/@app/o-auth/refresh-token/application/get/o-auth-get-refresh-tokens.handler.ts:15`).

**Where `secret` lands physically.** The generator maps `secret` to the `varchar` column builder
(`packages/cli/src/generator/domain/config.ts:345`), which emits
`varchar('<col>', { length: property.maxLength ?? 255 })`. Verified end-to-end on the existing
precedent: `blueprint/iam/user.aurora.yaml:76-78` (`type: secret`, `maxLength: 32`) →
`backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.schema.ts:34`
(`varchar('two_factor_authentication_secret', { length: 32 })`). Both `token` columns are `text`
today (`o-auth-drizzle-access-token.schema.ts:24`, `o-auth-drizzle-refresh-token.schema.ts:22`), so
the type change is real DDL.

**Item B is not a hand-written type.** The current codegen template already emits a typed payload —
`payload: <Bc>Create<Module>Input` from `@api/graphql`
(`packages/cli/src/templates/codegen/backend/@app/__module_name__/application/create/__bounded_context_name__-create-__module_name__.service.ts.eta:131-134`).
The `payload: any` on disk is byte-identical to the **init-time scaffold**
(`packages/cli/src/templates/backend/packages/o-auth/src/@app/o-auth/credential/application/create/o-auth-create-credential.service.ts:13`),
i.e. the file predates the template it claims to come from. What blocks the typed signature is that
`OAuthCreateCredentialInput` does not exist: the credential SDL is hand-maintained (its own header
says so, `backend/src/@api/o-auth/credential/graphql/o-auth-credential.graphql:1`) and declares no
create input, because the create resolver/controller/DTO are listed in the YAML's `excludedFiles`.

## Goals / Non-Goals

**Goals**

- Move the token masking from a hand-written frontend trim to a server-side, schema-declared
  guarantee that holds for every API client.
- Keep the refresh grant and the revocation endpoint working, with evidence rather than hope.
- Type the credential write payload without touching the generator and without inventing a parallel
  type the next regen would fight.

**Non-Goals (design level, additional to the proposal's out-of-scope list)**

- Removing the `token` field from the published output types. It stays, nullable — a removal turns
  every existing client query into a validation error, and the confidentiality guarantee does not
  need it.
- Closing the filter oracle described under Risks. That needs either a hashed token
  (`hash-stored-refresh-tokens`) or a query-surface rule for masked properties (Framework mode).
- Regenerating `o-auth/credential`. See D7.

## Decisions

### D1 — `type: secret` on both `token` properties (option (a) of Open Question 1)

`secret` is the only declarative type that both masks on read and persists the value **verbatim**
(the handler deliberately defines no `sanitize`, so the stored bytes are untouched — a two-way
secret must survive intact). `password` is the wrong tool: its `sanitize` bcrypt-hashes the value on
write, which would destroy the exact-value lookup the refresh grant depends on.

`nullable: false` stays: the column must remain mandatory. Masking is a READ concern.

*Alternatives considered.* (b) exposing the token under a reinforced permission — rejected by the
product decision, and it needs new surface plus its own gating. (c) leaving it as-is — perpetuates a
live leak and a recurring `.origin`.

### D2 — declared `maxLength: 2048` on both

Measured, not estimated, against this repository's own key
(`backend/.keys/oauth-private.key`, RSA-2048 per `packages/cli/src/commands/keys/index.ts:29-32`):

| Token | Format | Measured length |
| --- | --- | --- |
| Access token | RS256 JWT, claims `{ aci, iat, exp, iss }` | **519** |
| Impersonation access token | same plus the `act` claim | **590** |
| Refresh token | opaque `randomBytes(48).toString('base64url')` (`jwt-signer.adapter.ts:22,154`) | **64** |

2048 is ~3.5× the longest value issued today and absorbs a rotation to an RSA-4096 signing key
(+341 chars of signature) plus further claims without a second migration. In Postgres a bounded
`varchar(n)` and `text` share the same varlena storage, so the headroom costs nothing; what the bound
buys is a sanity ceiling and a write that fails loudly instead of storing something absurd.

The same number is used for both aggregates on purpose: two different bounds would invite a "why?"
on every future read, and the refresh token's 64 chars are an implementation detail of today's
opaque format (the property's own description already admits "JWT or opaque token value").

*Alternatives considered.* 255 (the generator's default) — rejected outright, it truncates every
access token. 1024 — fits today but not an RSA-4096 rotation with claims. Keeping `text` — not
expressible: `secret` maps to `varchar` and the mapping lives in the generator (Framework mode).

### D3 — the column change needs a real migration, authored the two-stage way

`text` → `varchar(2048)` is DDL. It is authored with `pnpm db:generate --name <x>`, which diffs the
`*.schema.ts` against the last `snapshot.json` and writes `migration.sql` **plus** the new snapshot;
never a hand-edited `.sql` (`catalyst-schema-migrations`, Gotcha 1: a hand-edited SQL without a
regenerated snapshot produced phantom rename hints for the whole team).

Two facts make the migration low-risk, and both must be checked rather than assumed:

- Postgres verifies every existing row against the new length; a single longer row aborts the
  migration — **only if the statement is a bare `SET DATA TYPE varchar(2048)`** (an implicit
  assignment cast, which Postgres length-checks). `drizzle-kit generate` emits an EXPLICIT
  `USING "token"::varchar(2048)` cast by default, which truncates silently instead of erroring;
  `migration.sql` in this change has that `USING` clause removed by hand for exactly this reason.
  Pre-flight: `SELECT max(length(token)) FROM o_auth_access_token` (and the refresh table). A JWT
  signed with today's key cannot exceed 590, but a database that once held tokens from a larger key
  could.
- Both tables are small: the retention service hard-deletes expired access and refresh tokens after
  7 days by default (`backend/src/@app/o-auth/shared/services/token-retention.service.ts:8-9`), so
  the table rewrite is cheap.

Rollback is the inverse `ALTER` (`varchar(2048)` → `text`), which never fails.

### D4 — the SDL output field is re-declared nullable, following the `IamUser.password` precedent

Verified precedent: `backend/src/@api/iam/user/graphql/iam-user.graphql:41` declares
`password: GraphQLString` (nullable) in the OUTPUT type, with a hand-appended docstring — *"Always
masked to undefined by `@Format` on read — declared nullable here to tolerate that"* — while the
create input at line 80 keeps `password: GraphQLString!`. Both `token` fields are non-null today
(`o-auth-access-token.graphql:25`, `o-auth-refresh-token.graphql:21`), so without this edit the
first client that selects `token` gets `Cannot return null for non-nullable field`, and the error
propagates to the nearest nullable parent — nulling whole records or whole list entries. A
confidentiality fix must not become an availability defect.

This is a hand edit to a generated file, which `HR-CODEGEN-001` explicitly permits, and it will
recur as an `.origin` on every future regen — the generator never nullables a masked output field
(`isMaskedReadProperty` has exactly five call sites, all in frontend templates:
`packages/cli/src/generator/domain/property-predicates.ts:66` and the three frontend `.eta` files).
That gap is recorded in the proposal's out-of-scope note against
`harden-generator-emission-contract`; this change pays the interest, it does not fix the loan.

*Alternative considered.* Deleting the field from the output type: honest, but it breaks any existing
query with a hard validation error and diverges from the established precedent for `password`.

### D5 — `front.displayField` of `refresh-token` moves from `token` to `id`

`front.displayField` is what OTHER modules render when they display this aggregate through a
relation. Today that is literally the leak: `frontend/.../access-token/access-token.columns.ts:84`
emits `accessorFn: (row) => row.refreshToken?.token ?? ''` — the access-token admin list prints
refresh tokens in a column. Left as `token`, the field would be masked and the column would render
empty strings forever. `id` is the honest choice for an aggregate with no human-readable name;
`access-token` declares no `displayField` and is unaffected.

### D6 — the hand-written `# SECURITY` trim is removed, not preserved

`frontend/.../refresh-token/data-access/refresh-token.graphql.ts:33-35` trims
`accessToken { … token }` by hand and warns that the template re-proposes it on every regen. Once
both properties are `secret`, `isMaskedReadProperty` removes the field from the fragment at both
surfaces — the aggregate's own properties and the nested relation sub-selections
(`packages/cli/src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta:100,112,157`).
Keeping the comment would leave a warning about a divergence that no longer exists, and the file on
disk would stay diverged from the generator's output for no reason. Removing it makes generated
output and disk converge — the divergence disappears at its source, which was the point of choosing
option (a).

### D7 — Item B is applied as a two-line hand edit, NOT by regenerating `o-auth/credential`

The typed signature is what the template emits, so the edit is **regen-convergent by
construction**: the next `catalyst generate` proposes the same content, and no perpetual `.origin`
is created. Regenerating the module instead would drag in template drift unrelated to this change —
which `catalyst-cli` forbids as a rider ("relevance decides before authorship") — and would
additionally re-propose a `Mutation { oAuthCreateCredential }` field in the SDL whose resolver is
excluded via `excludedFiles`, i.e. a public mutation that silently resolves to null.

The prerequisite is that `OAuthCreateCredentialInput` exists. It is added to the hand-maintained
credential SDL as an `input` type **only** — no `Mutation` field, so no write surface is opened —
shaped exactly like the generator's other create inputs (id + scalars + FK ids; no `rowId`, no audit
timestamps, no relation navigation fields; cf. `OAuthCreateClientInput` at
`backend/src/@api/o-auth/client/graphql/o-auth-client.graphql:77-89`).

**Verified, not assumed:** `GraphQLDefinitionsFactory` (`backend/generate-typings.ts`) emits an
**unreferenced** input type as a TS interface, with its enum field typed as the TS enum. Measured in
a throwaway schema outside the repo: an `input CreateThingInput { grantType: GrantTypeEnum! }`
reachable from no field produced `export interface CreateThingInput { grantType: GrantTypeEnum }`.

*Alternative considered.* Declaring the payload type by hand in the module's `domain/`. Rejected: it
duplicates the aggregate's contract, diverges from the name the generator expects, and would be
fought by the next regen. It also edges toward the fake-ACL shape `HR-ACL-001` exists to prevent.

### D8 — the four writers name the enum member

`OAuthCredentialGrantTypeEnum` is a TS **string enum** (`backend/src/@api/graphql.ts:101-106`), so a
string literal no longer assigns; each writer must name a member. That is the whole point of the
change: `'IMPERSONATON'` stops compiling.

### D9 — test strategy and runner

Runner: `pnpm --filter aurora-back test`, always scoped to the file under test, never the whole
suite.

- **Item B's guarantee is compile-time, so its test must be too.** The existing writer specs already
  assert `grantType: 'PASSWORD'` against the mocked credential service
  (`o-auth-create-token-password.service.spec.ts:122-129`), and the enum member's runtime value IS
  that string — so a runtime assertion cannot tell the typed version from the untyped one. It would
  be exactly the tautological test the verification gate is meant to catch. The genuine red→green
  test is a **type-level** one: a `// @ts-expect-error` assertion in the credential service's spec
  over a call carrying an out-of-enum `grantType`. With `payload: any` the offending line raises no
  error, so TypeScript reports the directive as unused (TS2578) and ts-jest fails the file — red.
  Once the payload is typed, the error exists, the directive is consumed, and the file compiles —
  green. No new dependency: `ts-jest` runs with diagnostics on (`backend/package.json`, jest
  `transform`).
- **The four writers** additionally get their existing assertions updated to reference the enum
  member instead of a bare string, so a future reader sees the contract; that edit is
  documentation-grade, not the proof.
- **No TDD** for the YAML edits, the regenerated files (`@aurora-catalyst-generated`), the SDL
  edits, or the migration: they are declarative or generator-owned artifacts, and the correct place
  to test emission is the `.eta` template in Framework mode — out of scope here.
- **Masking is verified behaviourally**, not by unit-testing the generated field-schema: an
  acceptance test over the read surface asserting the token is absent, plus the existing refresh and
  revoke specs proving the flows still resolve the row by exact value. Per the project convention,
  e2e/acceptance tests live under `backend/test/acceptance/<bc>/`.
- **Anti-tautology gate:** a masking test that asserts a mock is worthless. The token-absent
  assertion must run through the real `@Format` pipeline, and the refresh/revoke tests must fail if
  the lookup predicate is dropped.

## The critical risk, resolved: does masking break authentication?

The refresh grant looks the refresh token up **by its exact `token` value**
(`o-auth-create-token-refresh.service.ts:60,143-147`). Two independent ways this could have broken,
both verified against the real code.

### 1. Read masking — does the flow need to read `token` back? **No.**

- `findRefreshToken` calls `this.refreshTokenRepo.find({ queryStatement: { where: { token: { eq:
  token } } } })` (`o-auth-create-token-refresh.service.ts:143-147`). It is a **repository** call,
  not a decorated handler, so the formatting pipeline never runs on it. The repositories under
  `packages/core-back/src/infrastructure/persistence/drizzle/repositories/` contain **no reference**
  to `formatRecord` or `FieldSchema` (grep: zero hits), which is exactly the guarantee
  `secret-property-type` already codifies ("a server-side flow reading the entity directly from the
  repository SHALL still observe the raw stored value").
- Beyond the predicate, the flow reads only `id`, `isRevoked`, `expiresAt` and `accessTokenId` off
  the row (`:61-66,69-71,96-97`). `refreshRow.token` is never read.
- The revoke path is the same shape: `refreshTokenRepo.find({ where: { token: { eq: payload.token }
  } })` (`o-auth-revoke-token.service.ts:38-40`), then only `isRevoked`, `id` and `accessTokenId`
  (`:41-50`).
- The value returned to the client comes from the signer, never from a database read:
  `newAccess = await this.jwtSigner.signAccess(...)` / `signRefresh()`
  (`o-auth-create-token-refresh.service.ts:100-101`) and the response is built from those objects
  (`:134-139`).
- No consumer outside the two modules calls their `find`/`get` services: the only references to
  `FindRefreshToken` / `GetAccessTokens` and friends outside `@app/o-auth/{access,refresh}-token`
  and `@api/o-auth/{access,refresh}-token` are the SDL-derived signatures in
  `backend/src/@api/graphql.ts:2422-2449`.
- `getRaw` is excluded on both modules (`access-token.aurora.yaml:99`,
  `refresh-token.aurora.yaml:79`), so there is no raw read path that would bypass the masking in the
  other direction either.

### 2. Filter capability — can a masked property still be used in `where`? **Yes.**

This was the single highest risk: if the field-schema or the Drizzle criteria builder rejected a
masked property in a predicate, `findRefreshToken` would return `null` for every valid token and the
refresh grant would die.

- `drizzle.criteria.ts` does not import or reference `FieldSchema` at all (grep: zero hits in 578
  lines; its imports at `:1-32` are DSL types, dayjs and drizzle operators). The translation is
  driven by the Drizzle table's columns, not by the field-schema, so masking cannot reach it.
- `QueryDslValidator` is purely **structural**: it validates top-level keys, operator keys, order
  directions, aggregate functions and a deny-list of RQB-reserved names
  (`packages/core-back/src/domain/persistence/query-dsl/query-dsl-validator.ts:10-32`). There is no
  field allowlist and no field-schema lookup anywhere in the file.

**Conclusion:** option (a) is implementable exactly as stated. Masking is a read-formatting concern;
the query surface and the repository are untouched by it.

## Risks / Trade-offs

- **[Masking is keyed by output name, not by column]** → `formatRecord` masks a value by the record's
  OUTPUT KEY NAME, while the Aurora Query DSL lets the caller choose that key independently of the
  declared property. A caller who already holds `oAuth.accessToken.get`, `oAuth.refreshToken.get` or
  `iam.user.get` — a single-permission reader, nothing more — can still exfiltrate the raw value in
  one query, through five measured vectors:
  1. GraphQL, alias onto a declared field via `aggregation`:
     `oAuthGetAccessTokens(query: { aggregation: { fields: [{ fn: "max", field: "token", as: "name" }], groupBy: ["id"] } }) { id name }`
     returns the raw token under `name`.
  2. GraphQL `paginate` (`rows: [JSON]!`) with any alias returns the raw token.
  3. REST `POST /o-auth/access-tokens/get` with an arbitrary `as` key returns the raw token.
  4. `where: { token: { iLike: 'sentin%' } }` is a working prefix oracle — a caller holding
     `oAuth.refreshToken.get` can extract a token prefix by prefix even though it is never returned
     directly.
  5. `order: [{ field: 'token' }]` is accepted, not rejected.

  The SAME mechanism drains `IamUser.password` through `iam.user.get`, so this is a framework-level
  gap in the Query DSL / `@Format` pairing, not a defect of these two aggregates. All five vectors are
  a strict improvement over today (that caller currently gets the token outright, unconditionally, in
  the plain read path), and closing them needs either a hashed token (`hash-stored-refresh-tokens`) or
  a query-surface rule for masked properties keyed on the underlying column, not the output alias
  (Framework mode). Recorded, deliberately not fixed here; `oauth-token-confidentiality`'s R1 points
  at this entry.
- **[Breaking read contract for API clients]** → Any third-party client that reads `token` from these
  aggregates starts receiving `null`. Mitigated by D4 (a null, not an error) and by the fact that
  such a client is precisely the exposure this change closes. The generated frontend needs no
  adaptation: the regen removes the field from its documents.
- **[The migration aborts on a longer legacy row]** → Pre-flight `max(length(token))` on both tables
  before generating the migration (D3). If a row exceeds 2048 it is expired data; purge it via the
  retention window rather than widening the bound. This abort is enforced only because
  `migration.sql`'s `USING "token"::varchar(2048)` explicit cast was deleted by hand (D3): kept as
  drizzle-kit generated it, the same statement truncates a too-long value instead of raising
  `value too long for type character varying(2048)`.
- **[Regen hazards: three BC-scope files with no `.origin`]** → Regenerating ONE module of a bounded
  context rewrites `backend/src/@app/o-auth/o-auth.seed.ts`,
  `frontend/.../apps/o-auth/o-auth.navigation.ts` and
  `frontend/.../apps/o-auth/o-auth-icons.providers.ts` from a partial view, silently and with no
  `.origin`. Measured consequences elsewhere: a revived sidebar entry, dropped sibling icons, and
  duplicated seed permissions that kill the boot with Postgres `21000`. Mitigation: `git diff` those
  three files after every regen and revert anything not attributable to this change; the PostToolUse
  hook blocks duplicate permissions and directory-wide `origin accept`.
- **[`.origin` reconciliation]** → `--force` is mandatory to propagate a YAML change to files anyone
  has touched, and it turns every diverged file into an `.origin` pair. Reconcile **one file at a
  time**, hunk by hunk; never `catalyst origin accept` over a directory (a bulk accept once adopted
  a barrel-import refactor that closed a require cycle and broke NestJS DI at boot while `tsc` stayed
  green).
- **[Stale CLI `dist`]** → In this monorepo `catalyst` is a symlink that runs `packages/cli/dist`.
  `pnpm cli:build` before any `generate`, or the regen silently reverts recent generator features.
- **[Two unused i18n keys]** → `o-auth.access-token.Token` and `o-auth.refresh-token.Token` become
  orphans. Harmless; left for a cleanup pass rather than hand-editing generated translation files in
  this change.
- **[Duplicate legacy lock files]** → `blueprint/o-auth/.locks/back/` holds both `access-token.lock.json`
  and a legacy `access-token-lock.json` (same for `refresh-token`, `client`, `scope`, `application`).
  Only the dotted form is current. Do not "reconcile" the legacy pair; note whether the regen touches
  it and leave it alone otherwise.

## Migration Plan

1. Edit both YAMLs (type, `maxLength`, `front.displayField`). No code yet.
2. `pnpm cli:build`, then regenerate back + front for `o-auth/access-token` and
   `o-auth/refresh-token` with `--force`; reconcile `.origin` files one by one; audit the three
   BC-scope files.
3. Hand-patch the two SDL output fields to nullable (D4) and run `pnpm back:graphql:types`.
4. `pnpm db:generate --name mask-oauth-token-columns` after the pre-flight length check; review
   `migration.sql` (expect two `ALTER COLUMN … TYPE varchar(2048)`); `pnpm db:check` must come back
   clean.
5. Item B: add the `input` to the credential SDL, regenerate GraphQL types, type the service, switch
   the four writers to the enum (test-first).
6. `pnpm front:graphql:types`, then build both apps.

**Rollback.** Revert the YAML, code and SDL edits, regenerate, and apply the inverse `ALTER`
(`varchar(2048)` → `text`), which cannot fail. Rolling back the read contract re-opens the leak, so
prefer forward fixes.
