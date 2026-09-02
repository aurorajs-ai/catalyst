## Context

See `proposal.md — Why` for the vulnerability and its measurement. This section records only the
facts about the current code that shape the approach; every one was measured, not inferred.

**The seam already exists and is unused.** `DrizzleRepositoryBase` (no generics, no constructor) is
the shared parent of `DrizzleRepository<ModelClass, Aggregate>` and
`DrizzleCatalystRepository<ModelClass, …>`. Each of the two leaf classes defined nine READ hooks —
`composeStatementFindHook`, `…FindByIdHook`, `…GetHook`, `…PaginateHook`, `…CountHook`, `…MaxHook`,
`…MinHook`, `…SumHook`, plus `countStatementPaginateHook` — every one a literal no-op
(`return { queryStatement, cQMetadata }`). Each is called from inside its read method AFTER
`this.criteria.mergeQueryConstraintStatement(queryStatement, constraint)` and BEFORE execution, so it
receives the fully merged statement. `rg -n "composeStatement"` returns 32 hits, all inside those two
files, and ZERO hits in `backend/src` and ZERO in `packages/cli`.

**The decorators cannot host the guard.** `Format` reads only the RETURN value (plus
`args[args.length - 1]` for `meta`); it never sees `queryStatement` or `constraint`. Argument
position is inconsistent — `find`/`get`/`paginate` put the statement at index 0, `findById` at index
1 (index 0 is a plain string id) — and `count` carries no decorator at all
(`iam-count-user.handler.ts`), even though the `iLike` oracle works through `count`.

**Every generated repository is identically shaped**, all 61 of them, all headed
`@aurora-catalyst-generated`, all extending `DrizzleCatalystRepository` (none extends
`DrizzleRepository`):

```ts
constructor(
  @Inject(DRIZZLE_CONNECTION) public readonly db: DrizzleDatabaseLike,
  public readonly criteria: DrizzleCriteria,
  public readonly auditingRunner: AuditingRunner,
) {
  super();
  this.table = oAuthAccessTokenTable;
  this.queryKey = 'oAuthAccessToken';
  this.aggregateName = 'OAuthAccessToken';   // ← the key the guard needs
}
```

**`FieldSchema` is unreachable from the repository today, by any route.** Exhaustively checked: no
`*.repository.ts` imports a `*.field-schema.ts` (0 hits); `packages/core-back` has no registry, DI
token, `Reflect.defineMetadata`, or static keyed by aggregate that carries one — `FieldSchema` is
referenced only by the type definitions, the three decorators, `formatRecord`/`sanitizeRecord`, and
a `WeakSet` memo in `assert-schema-coverage.function.ts`; the Drizzle `pgTable(...)` object carries
no custom members; the decorators receive the schema as a plain closure argument imported by hand in
each handler (`@Format(IamUserFieldSchema)`).

**The registration precedent already exists.**
`backend/src/@config/drizzle/aurora-drizzle-schema.ts` is the hand-written, app-territory assembly
point that merges every BC's generated schema and relations and feeds them into
`DrizzleConfigModule.forRoot({ schema, relations })` via `CoreModule.forRoot()`. Its own header
records the placement decision: it lives in `@config/`, not `@aurora/`, precisely because it imports
from `@app/**` (HR-PORTS-001), and `aurora-drizzle-schema.spec.ts` pins a key-count invariant so an
omission fails loudly instead of silently. That is the shape this change follows.

**A rejection today is not a usable error.** `QueryDslError` is a bare `Error` subclass thrown from
one call site (`drizzle.criteria.ts:200`) with no try/catch; the backend has no global exception
filter and no Apollo `formatError`. A throw from there surfaces as a generic 500.

**Only two internal call sites filter by a masked property**, both hand-written flow services:
`o-auth-create-token-refresh.service.ts:145` and `o-auth-revoke-token.service.ts:39`, each
`refreshTokenRepo.find({ queryStatement: { where: { token: { eq } } } })`. Two further sites read the
raw VALUE after locating the row by another column
(`o-auth-authenticate-application.function.ts:54` by `code`,
`iam-find-user-by-username-password.service.ts:33` by username) and are untouched by a query guard.
A full sweep of `backend/src` for a masked property name inside a `where` / `order` / `aggregation`
position returns those two lines and nothing else.

## Goals / Non-Goals

**Goals:**

- One enforcement point that covers all eight read operations AND the five write operations that
  accept a caller-supplied query statement, with no per-handler opt-in.
- No change to the generation contract and no change to any `packages/cli` template.
- Trust made explicit, greppable and reason-carrying at the two legitimate call sites.
- A rejection that is a usable, translated 403 on both transports.
- A spec that states what the code enforces, including the two boundaries it does not close.

**Non-Goals:**

- Making `drizzle.criteria.ts` or `QueryDslValidator` schema-aware. They stay a wire-shape and
  injection-surface boundary; threading `FieldSchema` into the generic translation would couple the
  ORM-neutral DSL to the field-schema layer for one concern that has a better home one layer out.
- Building the shared `translatedError()` factory, migrating the 72 pre-existing translated error
  bodies, renaming the 44 mis-scoped i18n keys, or adding a CI guard over error bodies. All of that
  is owned by the OPEN change `systematize-translated-errors`.
- Masking a returned value. That is `@Format`'s job and stays so.
- Fixing the CLI's `getRaw` handler template, which carries no `@Format` at all.
- Hashing the refresh token (the alternative closure path `BR-OAUTH-ACCESSTOKEN-001` also names).

## Decisions

### D1 — The guard runs in the `composeStatement*Hook` family, with a single shared assertion on the base

`DrizzleRepositoryBase` gains one `protected assertQueryAvoidsMaskedProperties(queryStatement?, exemption?)`.
The nine READ hook defaults in each leaf class stop being no-ops and call it, then return the
statement unchanged as before; the round-2 amendment below adds five WRITE hooks per class of the
same shape, for a final count of FOURTEEN per class, twenty-eight in total. The assertion resolves `this.aggregateName` against the registry, so
no hook needs to know anything about schemas.

*Why the hook family and not the decorators:* measured above — `count` has no decorator, argument
position is inconsistent, and `Format` never receives the statement.

*Why not the `execute*` primitives on the base* (`executeFindFirst`, `executeFindMany`,
`executeCount`, `executeAggregate`), which every read funnels through: that would be four edit
points instead of twenty-eight and would run AFTER any subclass override, making it strictly
un-bypassable. It is recorded here as a deliberate deferral, not an oversight — the hook family is
the seam this change adopts, and the residual it leaves (a future override that does not delegate)
is stated in the spec rather than claimed away, is measurably empty today (0 overrides anywhere),
and is covered by a unit test pinning that the framework default guards.

*Trade-off accepted:* twenty-eight one-line edits in two files, mechanical and identical.

**Round-2 correction — the hook family alone was not the whole seam.** Two gaps were measured after
the fact and are now closed here rather than deferred:

- **The write paths.** All five write operations that accept a wire-reachable
  `queryStatement`/`constraint` — `updateById`, `update`, `updateAndIncrement`, `deleteById`,
  `delete` — called no hook at all, so the prefix oracle survived intact on a WRITE permission:
  `updateById` and `deleteById` returned 200 on a prefix hit and 404 on a miss through `constraint`
  alone (and a hit on `deleteById` also DESTROYED the row), while `update` COMMITTED the row and
  only then returned 403 from the guarded read that followed — an extraction oracle plus an
  irreversible mutation on a request that reports failure. Each of the five now has its own hook
  default (`composeStatementUpdateByIdHook`, `composeStatementUpdateHook`,
  `composeStatementUpdateAndIncrementHook`, `composeStatementDeleteByIdHook`,
  `composeStatementDeleteHook`), same one-line shape, called before any SQL is issued, so a
  rejected write mutates and deletes nothing (asserted by reading the row back after the 403, and
  by asserting the driver's `update`/`delete`/`findFirst` were never invoked). **The guard's
  guarantee is therefore not read-only**, and the spec says so.
- **The `column` argument of `max`/`min`/`sum`.** It travels OUTSIDE the statement, and
  `executeAggregate` overwrites `aggregation` with it AFTER the compose hook already ran. Measured:
  `max('secretField')` on a registered aggregate resolved WITHOUT throwing, and the raw stored
  value reached `coerceAggregateNumber` — hidden only because `Number('<value>')` is `NaN`, a
  coincidence of coercion rather than an access control. The assertion therefore runs a second
  time inside `executeAggregate`, on the statement that actually executes. This is a partial,
  deliberate adoption of the `execute*` hardening deferred below: `executeAggregate` is the ONLY
  place the synthesized column exists, so one edit there covers `max`/`min`/`sum` on both classes.

### D2 — The aggregate's `FieldSchema` reaches the base through a registry keyed by `aggregateName`, declared in `@config/`

The fork was: base class in `packages/core-back` (preferred — one place, all aggregates, no
generation-contract change) versus an override emitted per generated repository (fallback —
schema already local, but the generator must emit it). **The preferred option is feasible and is
what this change does.** The evidence:

- `aggregateName` is already assigned by all 61 generated constructors and already lives on
  `DrizzleRepositoryBase` as `public aggregateName!: string`. Nothing new is needed from the
  subclass, so no generated file changes and a regeneration cannot drop the wiring.
- The name is exactly the field-schema export prefix (`'OAuthAccessToken'` ↔
  `OAuthAccessTokenFieldSchema`), so the registry key is a fact the code already carries, not a new
  convention.
- The registration itself follows `aurora-drizzle-schema.ts`, as its direct sibling
  `backend/src/@config/drizzle/aurora-field-schemas.ts`: a hand-written map importing each
  `*FieldSchema` from its module barrel (`@app/<bc>/<module>` — HR-BARRELS-003 COMPLY; the narrower
  `domain` sub-barrel was measured and buys no isolation, because the generated field schemas
  import their own relation targets by module barrel anyway), forwarded through the same
  `CoreModule.forRoot()` → `DrizzleConfigModule.forRoot()` option path that already carries
  `{ schema, relations }` from `app.module.ts:35`. `@aurora/core.module.ts` needs no edit whatsoever:
  its `forRoot(options: DrizzleConfigModuleOptions)` forwards the object verbatim (`core.module.ts:39-44`),
  so `@aurora/` sees an opaque options shape by construction and HR-PORTS-001 is honored for the same
  reason recorded in that file's own header.

*Rejected — a constructor parameter or a static on the generated repository:* the constructor shape
is emitted verbatim by
`packages/cli/src/templates/codegen/backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__.repository.ts.eta`,
so this is the fallback and would require changing the generation contract.

*Rejected — a module-load side-effect import:* ordering would be implicit and a side-effect-only
import is easy to lose in a refactor. Routing through the existing options path makes the dependency
visible in the composition root.

*Rejected — declaring masking on the Drizzle table or in the field-schema barrel:* both files are
generated.

**Registry contents: EVERY aggregate the application exposes** (60 today — one per
`*.field-schema.ts`), not only the four that declare a masked property themselves (`IamUser`,
`OAuthApplication`, `OAuthAccessToken`, `OAuthRefreshToken`).

*This reverses the original decision, and the original argument was wrong.* It read: "registering
the other 56 with an empty masked set would be 56 lines asserting nothing". Those lines assert the
one thing the guard cannot work without — the PARENT's schema. The guard resolves the QUERIED
aggregate's schema and walks relation edges through it via `FieldSchemaRelation.target()`; if the
queried aggregate is absent from the registry the walk never starts, so every masked property
reachable behind that parent becomes queryable again. Five such parents existed, all wire-reachable
and all unregistered under the original rule — `OAuthCredential` (→ `accessToken`, `refreshToken`),
`IamAccount` (→ `user`), `OAuthClient` (→ `application`, `accessTokens`), `HubApp` (→
`application`), `OAuthApplicationClient` (→ `application`) — and each was exploited end to end with
the sentinel recovered VERBATIM by a caller holding only a read permission on the parent:
`oAuthPaginateCredentials` aggregating `accessToken.token` under an alias, the same value routed
through the DECLARED varchar key `ipAddress` so `@Format` passed it through, `groupBy:
['accessToken.token']` with no alias at all, and `iamPaginateAccounts` reaching
`user.password` both as an aggregate and as a working `iLike` oracle (count 1 vs 0). That last one
also falsified this change's OWN spec scenario "A relation-keyed where predicate is rejected".

So the 56 entries were never dead lines: they were the hole. With every aggregate registered, the
walk always starts, and the fail-open branch remains only for an `aggregateName` the application
never declared at all.

*The one aggregate that still cannot be registered:* `CommonCountryI18n` has a repository (and thus
an `aggregateName`) but no `*.field-schema.ts` of its own — the CLI folds i18n columns into the
parent aggregate's schema. Its relation targets are `CommonCountry` and `CommonLang`, neither of
which declares a masked property, so nothing masked is reachable from it. It is pinned as the
single reviewed exception by the D5 contract test, which fails the moment a SECOND unregistrable
aggregate appears.

*Relations need no extra registration:* a `FieldSchemaRelation` entry carries
`target: () => FieldSchema[]`, the same edge `formatRecord` recurses. The guard follows it, so
registering the ROOT aggregate is enough to cover a relation-keyed `where`, a dot-path `order`, and a
`relations` node's own clauses.

### D3 — The guard and the registry live beside `formatRecord`, imported by deep path

They go in `packages/core-back/src/modules/type-handlers/` — the module that owns masking, so the
next reader finds `formatRecord` and the guard that closes its blind spot together.

Import direction was checked: today `modules → domain` (two files import `HandlerMeta`), and
`domain → modules` and `infrastructure → modules` are both zero. Putting the guard in
`domain/persistence/` beside `query-dsl/` would force `domain → modules` for the `FieldSchema` type,
which inverts the existing direction. Putting it in `modules/` adds `infrastructure → modules`,
which is a new sibling edge but acyclic (`modules` never imports `infrastructure`).

The repositories import the guard by **deep path to the leaf file**, never through the `modules`
barrel: a barrel import here would risk closing an import cycle whose symptom is an
`undefined` paramtype and a boot-time DI crash that a green `nest build` does not detect
(HR-BARRELS-002/003 COMPLY — a framework-internal deep import, not a consumer crossing a module
surface).

### D4 — The exemption is a branded value carrying a written reason, passed as a dedicated parameter

```ts
unsafeAllowMaskedPropertyQuery({ aggregate: 'OAuthRefreshToken', properties: ['token'], reason: '…' })
```

Five properties make it hard to add by accident and complete to audit:

1. **Named, never blanket.** It lists exact property names; there is no boolean and no wildcard.
2. **Scoped to ONE aggregate.** `aggregate` is mandatory and is compared against
   `this.aggregateName` at check time, so an exemption for `OAuthRefreshToken.token` cannot also
   unlock `OAuthAccessToken.token` if the value is ever reused on another repository. Without it,
   matching by property NAME alone made the two indistinguishable.
3. **Branded, and the brand is checked at RUNTIME.** The type carries a non-exported symbol, so it
   cannot be written as an object literal — but a compile-time brand alone is defeated by one
   `as MaskedPropertyQueryExemption` cast, which type-checks and WORKED, because `exemptionCovers`
   read only `.properties`. It now verifies the brand is present before honouring anything, so a
   forged object is refused at the point of use, not merely discouraged at the point of writing.
4. **Reason mandatory.** A required `reason: string` means every exemption is self-documenting at the
   call site; the review question "why is this trusted" is answered in the diff.
5. **Pinned.** A static check asserts the call-site set matches a reviewed allowlist — file,
   aggregate and named properties (D5) — so a new exemption fails CI until someone reviews it.

*Transport:* a new optional third parameter on each hook, forwarded from a new optional field in the
read methods' options object. Zero existing overrides and zero existing callers pass it, so this is
additive.

*Rejected — riding inside `handlerMeta` / `cQMetadata`*, which would need no signature change at
all: parts of that bag are populated from the request by decorators, and whether ANY part of it is
client-reachable was not established. A security exemption that might be settable from the wire is
not a trade worth making for fewer edits. A dedicated parameter is unreachable from client input
because no generated handler passes it.

*Rejected — an allowlist of trusted call sites inside `core-back`*: the framework would have to know
app file paths, and the exemption would stop being visible at the call site.

### D5 — Completeness and the exemption allowlist are enforced by a static contract test

One test in `scripts/contracts/` — an existing category with an existing runner
(`test:contracts` = `node --import tsx --test "scripts/contracts/**/*.test.ts"`, alongside
`impersonation-i18n.test.ts`), so no new test kind, no new npm script, no new CI job — asserting:

- every aggregate a repository exposes — read from the `this.aggregateName = '…'` assignments
  themselves, with `matchAll`, because that is the EXACT key the guard resolves at runtime — has a
  registry entry, or appears in a reviewed list of aggregates that have no field schema to register
  (today one: `CommonCountryI18n`);
- every `export const <Name>FieldSchema` has a registry entry, and the registry has no entry no
  repository matches (set equality, both directions), so a newly generated module cannot be
  forgotten;
- every aggregate whose field schema declares a masked-typed entry is registered — with the type
  list imported from `MASKED_PROPERTY_TYPES`, never re-declared here;
- the set of `unsafeAllowMaskedPropertyQuery` call sites in `backend/src` equals the reviewed
  allowlist (file path, the aggregate scoped to, and the properties named);
- the number of call sites the test managed to PARSE equals the number of textual occurrences of
  the factory name. The parser only understands a literal object argument, so
  `unsafeAllowMaskedPropertyQuery(opts)` with a variable would otherwise yield zero matches and
  vanish from the audit while the file was never compared at all.

*Why static and not a boot-time assertion:* a runtime check has nothing exhaustive to compare
against. Enumerating repositories through `DiscoveryService` and demanding a registry entry per
aggregate would be genuinely fail-closed, but it would require registering all 60 aggregates and
would break boot on every newly generated module until someone added a line — friction on every
`catalyst generate`, blamed on the guard. The fully fail-closed variant properly belongs in the
generator emitting the registration, which is behind the generation-contract boundary and out of
scope here. CI-on-PR is the honest middle, and the spec says so.

*The trigger has to be as wide as the facts the test guards.* `tooling-tests.yml` is
path-filtered, and the original filter named a handful of specific paths — which meant
`test:contracts` never ran for an exemption added in any OTHER file, so the claim "a new exemption
added anywhere in `backend/src` fails CI until a human adds it here" was false as configured. The
assertion was right; only the trigger was too narrow. It is now `backend/src/**/*.ts` plus the
guard's own directory in `packages/core-back`. The suite is a fast `node --test` with no database
and no build, so the wider trigger costs seconds.

*Caveat recorded:* CI gates in this repository run on pull requests only, so `main` can carry a
window where a newly added masked property is unregistered.

### D6 — The rejection is a 403 whose body conforms to the `translated-error-contract`

```ts
{
  statusCode: HttpStatus.FORBIDDEN,   // 403, equal to the real status
  error: 'Forbidden',
  message: 'Query on masked property "token" of OAuthAccessToken is not allowed.',
  translation: 'Errors.MaskedPropertyNotQueryable',
  params: { property: 'token', aggregate: 'OAuthAccessToken' },
}
```

*403, not 400:* the statement is well-formed DSL; what is refused is the caller's authority over
that property. *Not `QueryDslError`:* that is a bare `Error` and would surface as a generic 500.

*Why it reaches the user without any new plumbing:* `packages/core-back` already throws
`BadRequestException`/`ConflictException` from these very repository files, and
`drizzle-base.repository.ts:884-905` already emits a translated body of exactly this shape
(`{ statusCode, error, message, translation: 'Errors.UniqueConstraint', params }`) with a comment
warning never to copy the driver message because it embeds the parametrized SQL and bound
parameters — a warning this error obeys. Because `statusCode` is present, the NestJS Apollo driver's
default `createTransformHttpErrorFn` publishes the body as `extensions.originalError`, which the
frontend's `extractGraphqlErrorTranslations` (`frontend/src/@aurora/modules/graphql/graphql.ts`)
reads and translates. On REST the default exception filter serializes the same body. No global filter
and no Apollo `formatError` is introduced.

*Key placement:* root scope `Errors.MaskedPropertyNotQueryable` in `frontend/public/i18n/{en,es}.json`,
beside `Errors.UniqueConstraint` — the guarantee is framework-wide, not owned by any bounded context,
and the root bundle is where the existing framework-level key lives.

**Split against `systematize-translated-errors` (OPEN, 0/67 tasks).** That change owns the
`translatedError(status, { message, translation, params? })` factory in `packages/core-back`, the
migration of the 72 non-delivering bodies, the 44 kebab-scope key renames, the 57 missing keys, and
the CI contract guard over error bodies — and it explicitly rejected a global `formatError`. This
change owns exactly one new body and its two locale entries, hand-written to that contract
(`statusCode` present and equal to the real status; `params`, never `placeholders`; key present in
both `en` and `es`). Migrating this one throw site to the factory once it exists is a post-archive
follow-up, recorded in `tasks.md`, not a dependency: neither change blocks the other, and there is no
overlap in the files each touches.

### D7 — Business-rule actions

`BR-OAUTH-ACCESSTOKEN-001` is **derogated**, not extended. Its `Enunciado` asserts the residual
exposure as a present fact and its case rows 7-11 record the raw value coming back; both become
false. The catalog convention is unambiguous — a semantic change to the case table means derogate
and create a successor with a new id, never an in-place edit — and the successor restates the
masking guarantee without the caveat. This is not a conflict requiring a halt: the rule's own text
names "un cambio de framework" as the closure path and this is that change.

`BR-IAM-USER-001` is **extended**, not derogated: its case table is silent on `where` / `order` /
`aggregation`, so no row becomes false and the new query-surface behavior is additive.

`BR-OAUTH-APPLICATION-001` is **maintained**: its "solo se compara, nunca se devuelve legible" clause
is today falsifiable through the aggregation-alias vector and becomes enforceable, with no row of its
case table changing.

`BR-HUB-APP-003` is **maintained**, and `hubSanitizeEagerLoads()` is **not** made redundant. That
function is the project's accepted precedent for stripping a dangerous DSL construct, and the
contrast is the point: it is **per-handler opt-in** (four HUB read handlers call it explicitly) and
it strips a whole construct (`relations` / legacy `include`) so `OAuthApplication` cannot be
eager-loaded from a HUB read at all. This guard is **automatic** (no call site, all aggregates, all
read operations) and rejects a *reference* rather than stripping a construct. Different construct,
different mechanism, no overlap — layer 1 of BR-HUB-APP-003 stays load-bearing and all seven of its
case rows stay true. The guard adds a third leg to that rule's defense in depth without replacing
either existing one.

**No new Harness Rule.** The invariant is enforced mechanically (the guard, plus the D5 contract
test over the exemption allowlist), and five of the six active HR have no `detect` field so they
never auto-block — an advisory rule would add ceremony without enforcement. Same judgment, same
reasoning, as `systematize-translated-errors` recorded when it declined an HR for its own invariant.

### D8 — Test strategy and runners

TDD, red before green, for every hand-written unit of this change.

| Layer | Runner (scope to the file, never the whole suite) |
| --- | --- |
| Guard, registry, exemption, error, hook defaults | `pnpm --filter @aurorajs.dev/core-back test <path>` — verified working with a path argument and NO `--` (`pnpm --filter @aurorajs.dev/core-back test src/domain/persistence/query-dsl/query-dsl-validator.spec.ts` → exit 0, 50 passed) |
| Backend unit (the two exempted services) | `pnpm --filter aurora-back test <path>` |
| Backend e2e (the five vectors) | `pnpm --filter aurora-back test:e2e <file> --forceExit` — NO `--` before the args: pnpm forwards a literal `--`, jest reads it as end-of-options and turns the flag into a path pattern, and the run hangs |
| Static contract | `pnpm test:contracts` |

The five measured vectors become e2e regression tests, each asserting the raw sentinel value does
NOT come back, on the harness of `backend/test/acceptance/o-auth/token-masking.e2e-spec.ts` (real
`AppModule` boot, real database, real resolver), with the sentinel seeded by raw SQL and a reader
account holding only the module read permission. Anti-tautology check for each: reverting the hook
default to a no-op must put the test red.

Unit tests must fail if the logic breaks, not merely run: the guard's unit suite drives it through
the actual hook defaults on a test subclass (the pattern `drizzle-catalyst.repository.spec.ts`
already uses — `class TestRepository extends DrizzleCatalystRepository<MockModel> {}`), so "the hook
is wired" is asserted rather than assumed.

## Risks / Trade-offs

- **An aggregate with no registry entry is not guarded (fail-open).** → Every aggregate is
  registered (D2), and the contract test (D5) reads the repositories' own `aggregateName`
  assignments and fails CI on any that is neither registered nor a reviewed exception. Residual:
  CI gates run on pull requests only, so `main` can carry a window; and `CommonCountryI18n` is
  unregistrable by construction (no field schema of its own), reviewed as safe because nothing
  masked is reachable from it.
- **`updateAndIncrement` has no wire-reachable masked surface to test end to end.** Its only
  in-repo caller is `reporting/report-category`, an aggregate that declares no masked property, so
  no deployed endpoint can express the vector. It is guarded all the same (same hook default, same
  position before any SQL) and proven at the unit level, where the assertion additionally pins that
  the driver's `update` and `findMany` were never invoked. Recorded so the absence of an e2e vector
  reads as a measured fact rather than an omission.
- **A future hook override that does not delegate to the framework default bypasses the guard.** →
  Zero overrides exist anywhere today (measured across `backend/src` and `packages/cli`); a unit
  test pins that the default guards; the spec records it as a residual and D1 names the `execute*`
  hardening as the follow-up.
- **The guard does not close an unformatted read path.** The CLI's `getRaw` handler template carries
  no `@Format` at all, so enabling `getRaw` on a masked-property aggregate would leak totally and
  this guard would not stop it. → All four aggregates exclude `getRaw` today, the exclusion is
  spec-bound in `oauth-token-confidentiality`, and the spec states the non-guarantee. Fixing the
  template is a generation-contract change and is out of scope.
- **Breaking change to the query surface.** → Zero in-repo usage (measured: two `where` clauses, both
  exempted; no `order` or `aggregation` anywhere; no data-table column, GraphQL fragment field, form
  control or report cube, because the CLI's `isMaskedReadProperty` predicate already excludes them).
  A third-party consumer that filtered or sorted by one of the six properties starts receiving 403;
  the supported satellite flows go through the exempted services, not a public `where`.
- **Eighteen near-identical hook edits invite a copy-paste omission.** → Each of the eight operations
  gets its own vector test, and the paginate path gets both of its statements covered, so an omitted
  hook fails a named test rather than passing silently.
- **The exemption becomes a habit.** → Branded factory, mandatory reason, and a CI-pinned allowlist
  make adding one a reviewed act rather than a keystroke.
- **A 403 confirms that a property is masked.** → Accepted: the field types are public schema
  knowledge, and the alternative (an indistinguishable generic error) would make the failure
  undebuggable for legitimate callers.
- **Guard cost on every read.** → The walk is over the statement the caller already sent and is
  bounded by the DSL's existing depth cap. It no longer short-circuits for the 56 aggregates that
  declare no masked property — that short-circuit WAS the vulnerability — so the walk now runs on
  every read. The cost is a `find` over a 5-40 entry array per statement key, all in memory, with
  no schema resolution beyond the thunk a relation key already forces.
- **The guard runs on an UNVALIDATED statement.** The hook seam fires before
  `QueryDslValidator.validate`, and the REST body is untyped with no `ValidationPipe`, so a
  malformed block (`{"query":{"aggregation":{}}}`, `{"query":{"order":123}}`,
  `{"query":{"relations":{"client":null}}}`) reached the guard's loops and threw an anonymous
  `TypeError` where the validator's own path-annotated error used to arrive. → Every walker now
  takes `unknown` and narrows, so a malformed shape falls THROUGH the guard untouched and the
  validator still owns the error. One test per shape at the unit level and one per shape at the
  e2e level. (That the validator's error is itself a generic 500 is pre-existing and owned by
  `systematize-translated-errors`, not by this change.)
- **`packages/core-back` is a published package** (`@aurorajs.dev/core-back@2.2.2`), so this ships to
  every consumer, not only this repository. → The behavior is additive for any consumer that
  registers nothing (empty registry ⇒ no aggregate guarded), so an unmigrated consumer sees no
  change; the guard activates only once a consumer declares its masked aggregates.

## Migration Plan

No data migration and no schema change. Behavior change on the read paths AND on the five write
operations that accept a caller-supplied query statement — in both cases a REJECTION, never a
different result: no row is written, deleted or shaped differently than before.

1. Ship `packages/core-back` first (registry, guard, exemption, error, hook defaults). Inert on its
   own: with an empty registry no aggregate is guarded.
2. Add the two exemptions to the o-auth flow services BEFORE the registration. In this order the
   refresh and revocation flows are never broken, not even for one commit.
3. Register every aggregate in `@config/drizzle/aurora-field-schemas.ts`. This is the commit that
   activates the guard.
4. Add the locale keys and the contract test.

**Rollback:** remove the registration entries from `@config/drizzle/` — one file, no deploy of
`core-back`, guard inert again with the exemptions harmlessly in place.

## Open Questions

- Whether the successor to `BR-OAUTH-ACCESSTOKEN-001` should cover both token aggregates in one rule
  (as the derogated one does) or split per aggregate. Deferrable: `/business-rules:promote` scaffolds
  the successor after archive and the body is written by hand then; the choice changes no spec, no
  code and no task.
