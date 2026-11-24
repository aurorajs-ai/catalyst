## Context

See `proposal.md` — Why, for the motivation. The design-relevant state:

- **The decorators do not exist.** `packages/core-back/src/domain/decorators/` holds eight decorators
  (`auditing`, `content-language`, `current-account`, `emit-event`, `gql-headers`, `gql-request`,
  `permissions`, `timezone`), exported through `index.ts` → `domain/index.ts` → `src/index.ts`.
- **The legacy source to port** lives outside this repo, read-only, at
  `/Users/carlos/Projects/aurora/aurora-back/src/@api/iam/shared/decorators/`. Four method decorators;
  only `tenant-constraint` and `tenant-policy` are in scope.
- **The query vocabulary differs.** The legacy uses `Operator` from `@aurorajs.dev/core` with BRACKETED
  tags (`"[overlap]"`, `"[or]"`). Catalyst uses bare keys from
  `packages/core-back/src/domain/persistence/query-dsl/operator.ts` (`WHERE_OPERATOR`:
  `iLike eq ne gt gte lt lte in notIn between isNull contains overlap`; `LOGICAL_OPERATOR`: `and or not`).
- **`Arr.contained` already exists** verbatim at `packages/core-back/src/domain/shared/arr.ts:35`.
- **`lodash` is already a dependency of `packages/core-back`** (`devDependencies` and
  `peerDependencies`), used at `drizzle.criteria.ts:16`. No dependency decision is pending.
- **The merge that makes the server's filter non-overridable** is
  `packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts:204-224`,
  `mergeQueryConstraintStatement`: it deep-merges, and when BOTH `query.where` and `constraint.where`
  are non-empty it replaces the merged `where` with `{ and: [query.where, constraint.where] }`. The
  caller's `where` becomes ONE operand of an AND — it can narrow, never cancel. `constraint` stays a
  separate argument from the handler down to the repository.
- **But the constraint argument is caller-supplied.** A generated resolver exposes it as
  `@Args('constraint')` (verified at
  `backend/src/@api/business-partner-portal/partner-contact/resolvers/business-partner-portal-paginate-partner-contact-tenant.resolver.ts:19`).
  Nothing makes it a server-side scope today. `@TenantConstraint()` is what will.
- **The live precedent for the predicate shape** is
  `backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts` — scalar → `= ANY($n)`, array →
  `&& $n`, `IS NULL OR …` when nullable, throw when the caller's tenant list is empty. Reference only;
  it emits raw SQL for report cubes, not DSL, so it is not reusable as-is.
- **Mode.** The defect is in the generator, so this is **Framework mode** work: `packages/cli/` and
  `packages/core-back/` are in scope by design, per HR-MODES-001's own prescription.

## Goals / Non-Goals

**Goals:**

- A `hasTenant: true` module compiles, and its reads and writes are actually scoped.
- The decorators stay DUMB: every positional index and every column fact arrives as an explicit
  argument the generator measured. No runtime discovery, no defaults standing in for knowledge the
  generator already has.
- The predicate a caller supplies can narrow the server's tenant predicate and never widen it, on both
  query inputs, including through a disjunction.
- ~~The first real consumer (`business-partner-portal/partner-contact`) ends the change green, with its
  hand-written BR-BPP logic intact.~~ — **Withdrawn, see D11.** Activation was attempted, measured, and
  reverted: the mechanism is correct, but `dTenants` freshness (a premise this goal never stated
  explicitly) is not, for this module, today. The change now ends green with the mechanism READY and
  UNACTIVATED; activation moves to Backlog task T-82.

**Non-Goals:**

- `AccountConstraint` / `AccountPolicy`. They scope by `account.id`, not by tenant, and no template
  emits them. Deferred deliberately; the reason is that porting an unused decorator adds a surface
  nobody exercises, which is how the current defect stayed invisible for so long.
- ~~A nullable tenant column~~ — no longer a non-goal: `blueprint/message/inbox.aurora.yaml` and
  `blueprint/message/message.aurora.yaml` both declare a nullable `tenantIds`, so the branch is now
  IMPLEMENTED (see D4).
- Enforcement below the transport layer (D6 — rejected, not deferred).
- Typechecking the generated output in CI (D9 — deferred follow-up, explicitly not work in this change).
- Any frontend, migration or Drizzle schema change.

## Decisions

### D1 — The decorators live in `packages/core-back/src/domain/decorators/`, reached through the package barrel

They go beside the existing eight and are re-exported through the barrel chain, so a consumer writes
`import { TenantConstraint } from '@aurorajs.dev/core-back'` — the specifier `backend/package.json:32`
maps to `workspace:*`, i.e. `packages/core-back`.

*Alternative considered:* recreate `backend/src/@api/iam/shared/` so the templates' current import path
resolves. Rejected — it would put a framework primitive inside a bounded context's API layer, make every
generated project depend on the `iam` BC existing, and leave the decorator free to import
`IamAccountResponse`, which is exactly the coupling D2 exists to prevent.

**HR-BARRELS-004 COMPLY**: consumers import through the package barrel, never by deep-path into
`packages/core-back/src/domain/decorators/*`.

### D2 — The account parameter is typed structurally; no IAM type crosses into the package

The decorators accept an account shaped `{ dTenants: string[] }`, exported from the package under a name
that says what it is for (e.g. `TenantScopedAccount`). They never import `IamAccount` or
`IamAccountResponse`.

*Alternative considered:* a generic parameter bound to the consumer's account type. Rejected — it buys
nothing here (the decorator reads one property) and pushes a type parameter into every emitted decorator
call, which the generator would then have to spell out 32 times.

**HR-PORTS-001 COMPLY.** Its `paths` do not literally glob `packages/core-back/**`, but the change is
squarely its subject: framework code needing something coupled to IAM. The structural shape is the same
answer `ReportTenantScoper` gives, citing the same rule, at
`backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:28`.

**HR-ACL-001 COMPLY**: a declared parameter type, not an `as unknown as` narrowing of an aggregate.

### D3 — The constraint slot is REPLACED with a newly built object that AND-combines; it is never `_.merge`d in place

The legacy does `args[constraintIndex] = _.merge(args[constraintIndex], { where: … })`. Two reasons that
cannot be carried over:

1. **`_.merge` merges arrays BY INDEX.** In the legacy SCALAR path the server contributes
   `where: { [Operator.or]: [ {tenantId: T1} ] }`. If the caller already sent
   `where: { or: [ {A}, {B}, {C} ] }`, lodash produces `or: [ {A, tenantId: T1}, {B}, {C} ]` — the
   tenant predicate lands on the FIRST operand only, and `{B}` and `{C}` are evaluated unscoped. That is
   a tenant leak, and after the default flips to scalar (see "What Changes") the scalar path is the
   DEFAULT path, so the bug would be the common case rather than the corner.
2. **Mutating either query argument in place is already an anti-pattern in this project**, stated twice
   in `backend/.claude/skills/catalyst-field-schema/references/query-statement.md` (the
   `queryStatement` vs `constraint` section and the backend anti-patterns list): treat both as read-only
   inputs, build a NEW object.

So the decorator builds a new statement:

- caller's constraint has no `where` → `{ ...callerConstraint, where: tenantWhere }`
- caller's constraint has a `where` → `{ ...callerConstraint, where: { and: [callerWhere, tenantWhere] } }`

and assigns it to `args[constraintIndex]`. The caller's `relations`, `order`, `limit` and `offset`
survive untouched; its `where` becomes one operand of a conjunction it cannot escape. The other query
input (`queryStatement`) is then AND-combined against this constraint downstream by
`mergeQueryConstraintStatement` (`drizzle.criteria.ts:204-224`), so both caller-controlled inputs end up
subordinate to the server's operand.

*Alternative considered:* overwrite the constraint argument entirely with the tenant statement. Rejected
— it would silently discard a legitimate server-side constraint composed by a hand-written flow upstream
of the decorator, turning a narrowing into a widening.

### D4 — The predicate is expressed in the Aurora DSL with bare keys; the scalar case uses `in`, not a disjunction

- **scalar** → `{ [targetProperty]: { [WHERE_OPERATOR.IN]: account.dTenants } }`
- **multi-valued** → `{ [targetProperty]: { [WHERE_OPERATOR.OVERLAP]: account.dTenants } }`

The legacy builds the scalar case as a list of `{ tenantId: <id> }` under `Operator.or`. `in` says the
same thing in one node, is what the DSL offers (`operator.ts`), and removes the array-shaped value that
made D3's lodash bug possible in the first place. Removing the array does not make `_.merge` safe — D3
stands on its own — but it does mean the emitted statement has no array for a future merge to corrupt.

**Nullable tenant column — IMPLEMENTED.** `business-partner-portal/partner-contact`'s column is `notNull`
(`business-partner-portal-drizzle-partner-contact.schema.ts:22`) — the module is not activated (see
D11), but the column shape is unaffected by that and remains the reference for the non-nullable branch.
Two OTHER `hasTenant` aggregates
already declare a nullable one: `blueprint/message/inbox.aurora.yaml:36` and
`blueprint/message/message.aurora.yaml:40` both declare `tenantIds` with `nullable: true`. Without a branch,
`NULL && ARRAY[...]` (and `NULL IN (...)`) evaluate to NULL in Postgres, not true, so every row with a
NULL tenant column would become invisible to every caller — silent data hiding, not a leak, but wrong.
`@TenantConstraint` therefore accepts a `nullable` option (default `false`, preserving the bare predicate
for every non-nullable column) and, when set, emits `{ or: [ { prop: { isNull: true } }, <tenant
predicate> ] }` — the same semantics `ReportTenantScoper.buildPredicate` already implements at
`backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:93-98,110-112` (NULL means "visible to
all tenants", a global record). `getTenantProperty` surfaces the column's `nullable` flag and every
template that emits `@TenantConstraint(...)` passes it through as an explicit argument, matching D5's
"the generator always emits explicitly" rule.

### D5 — Explicit positional indices, measured by the generator; the defaults are chosen from the real signatures

The legacy identifies the account by `arg.constructor.name === 'IamAccountResponse'`. That breaks under
any transpilation that renames classes, silently picks the wrong argument if two objects share a name,
and forces the IAM type to exist. It is replaced by an explicit `accountIndex`, the same shape as
`constraintIndex` / `payloadIndex`.

The defaults are read off the signatures the generator actually emits, per
`openspec/specs/backend-module-generator/spec.md`:

| Decorator          | Signature it sits on                                      | Defaults                                  |
| ------------------ | --------------------------------------------------------- | ----------------------------------------- |
| `TenantConstraint` | `main(account, queryStatement, constraint, meta)`          | `accountIndex: 0`, `constraintIndex: 2`   |
| `TenantPolicy`     | `main(payload, account, …)` (payload-first)                | `payloadIndex: 0`, `accountIndex: 1`      |

Note `TenantPolicy`'s `payloadIndex` default flips from the legacy `1` to `0`: the payload-first reorder
is exactly what invalidated the old default. `sum`/`max`/`min` put `field` at index 0, so their
`@TenantConstraint()` is emitted with `accountIndex: 1, constraintIndex: 3` — the generator emits the
numbers, the defaults only cover the common shape.

`targetProperty` defaults to `'tenantId'` and `isArray` to `false`, matching 4 of the 5 real tenant
columns in this repo. Defaults exist for a hand-written call site; the generator always emits explicitly.

### D6 — A repository-level tenant guard is REJECTED, not deferred

The tempting precedent is `masked-property-query-guard`, which enforces its rule deep in the stack. It
does not transfer, for one reason: **that guard is caller-AGNOSTIC and this one is caller-DEPENDENT.**
Masking enforces an invariant of the aggregate itself — a `secret` column is unqueryable for everyone,
always, and the repository has everything it needs to decide. Tenant scoping asks "who is asking?", which
is authorization, and authorization belongs to the application layer.

Concretely, implementing it there would mean adding a `principal` to `CQMetadata`
(`packages/core-back/src/domain/types/aurora.types.ts:48-53`) — a type whose four fields (`timezone`,
`repositoryOptions`, `meta`, `excludeMapModelToAggregate`) exist to carry PERSISTENCE metadata. Threading
an authenticated identity through it would make every repository call a potential authorization decision
and every internal service call a place where forgetting the principal is a silent leak.

The honest consequence is a coverage gap: an internal caller that bypasses the resolver or controller is
not scoped. The spec states that limitation explicitly rather than implying full coverage. If it ever
needs closing, the handler is the place — it has the principal and it is per-operation.

### D7 — Error shape follows core-back's existing translation convention; the legacy `error.107` key is not ported

Rejections are NestJS exceptions carrying the `{ message, translation, … }` shape this project already
uses. The translation key follows core-back's own namespace, not a backend one: the package already
throws `translation: 'Errors.UniqueConstraint'`
(`drizzle-base.repository.ts:948`) and `translation: 'Errors.MaskedPropertyNotQueryable'`
(`masked-property-query.error.ts:29`). The legacy's `translation: 'error.107'` is not carried over —
`backend/src/i18n/{en,es}/` contains only `iam.json` and `tools.json`, and no `107` key exists in either.
Porting a key that resolves to nothing would reproduce, in the error path, the same class of defect this
change is fixing in the import path.

Two distinct outcomes, deliberately not collapsed:

- **misconfiguration** (tenant scoping requested, no principal at the declared index) → a bad-request /
  server-side error naming the missing principal. This is a bug in the emitted code, not a caller error.
- **authorization** (principal present, payload out of scope, or an empty tenant scope) → an
  unauthorized outcome. The message names no tenant id the caller does not already possess.

**Multipart payload normalization is dropped.** The legacy `TenantPolicy` carries a `normalizePayload`
helper for a JSON-string payload arriving from a multipart request. No generated write template emits a
multipart endpoint (measured: zero matches for `FileInterceptor` / `multipart` / `@UploadedFile` under
`packages/cli/src/templates/codegen/backend/@api/`; the only multipart controller in the backend is the
hand-written `storage-account/file-manager` upload). Carrying the helper would be untested code guarding
a case the generator cannot produce.

### D8 — The generator resolves the tenant property with one pure predicate, and aborts elsewhere

`packages/cli/src/generator/domain/property-filters.ts` is a flat file of 16 small pure predicates,
already reachable from templates as `it.filters` (e.g. `getPrimaryKeyProperties` at line 214). One more
is added there, returning the aggregate's tenant property or `undefined`.

**The match must be by EXACT name, never by prefix.** Measured: `blueprint/message/message.aurora.yaml`
declares TWO properties starting with `tenant` — `tenantIds` (line 36) and `tenantRecipientIds`
(line 69) — and only the first is the aggregate's tenant column. A prefix match would resolve
non-deterministically to whichever came first in the list and could scope the whole BC by the wrong
column. The predicate looks for `tenantId` first, then `tenantIds`, and returns nothing otherwise; the
shape (`isArray`) is read from the property's declared `type`, not guessed from its name — `tenantIds`
in both `message` schemas is `type: array`, while `partner-contact.tenantId` is `type: id`.

The **abort** does NOT live in that predicate — a file of pure predicates that can throw stops being
one, and a template that calls it would fail mid-render with a half-written file on disk. The abort lives
in the generation step that composes the template data, BEFORE any file is written, so a `hasTenant: true`
module with no tenant property leaves the working tree untouched. The error names the bounded context,
the module, and the property that was looked for.

*Alternative considered:* emit the decorator bare and let the module fail at runtime. Rejected — that is
the present failure mode, one layer down: a filter over a column that does not exist either errors at
query time or, worse, is dropped and the read runs unscoped.

### D9 — Test strategy: TDD, three runners, one deferred idea

TDD is active. Every implementation step below is sequenced red → green → refactor in `tasks.md`: the
failing test is written and SEEN failing before the implementation.

| Subject                                   | Runner                                    | Location                                                              |
| ----------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------- |
| The two decorators                        | `pnpm --filter core-back test`            | `packages/core-back/src/domain/decorators/*.spec.ts`                  |
| The generator predicate, templates, abort | `pnpm cli:test` (from the repo root)      | `packages/cli/test/codegen/backend/`                                   |
| End-to-end tenant isolation               | the backend's acceptance runner           | `backend/test/acceptance/business-partner-portal/`                     |

`packages/cli` is deliberately NOT a pnpm workspace member, so `pnpm --filter` over it matches nothing
and exits 0 having run nothing — use `pnpm cli:test`, and run `pnpm --dir packages/cli install` once per
worktree first.

**Test quality bar** — each new test must FAIL if the logic it covers is broken. For the decorators that
means asserting the STATEMENT handed to the next layer, not that a mock was called: the `or`-disjunction
case of D3 is the specific test that would have caught the legacy bug, and it must be present.

**The CLI test stays minimal and inside the existing suite**: a plain string assertion that the emitted
import specifier equals `'@aurorajs.dev/core-back'`. No new test category, runner, typecheck harness or
module-resolution machinery — that would be a new architectural artifact requiring explicit human
consent it does not have.

**Deferred follow-up (NOT work in this change):** typechecking the generated output — rendering a
`hasTenant: true` module into a temp project and running `tsc --noEmit` over it. It is the only check
that would have caught all three broken imports at once, and it is exactly the kind of new harness that
the Architectural Artifact Gate says must be proposed to a human before it is built. Entry point if it is
ever taken up: `packages/cli/test/codegen/backend/`.

### D10 — The regeneration is its own phase, with a reconcile step and a verification step

Flipping `hasTenant` changes the argument order of every write endpoint of
`business-partner-portal/partner-contact`. Nine files in that module carry hand-written content the regen
will overwrite, and the module has NO `.origin` files today, so every one produced is new:

| File                                                                 | What it carries                                              |
| -------------------------------------------------------------------- | ------------------------------------------------------------- |
| `…/application/create/…-create-partner-contact.handler.ts`            | `#region customizations`; provisioning + `assertPrincipalUniqueness` (BR-BPP-003, BR-BPP-004) |
| `…/application/update/…-update-partner-contact-by-id.handler.ts`      | same, plus the `Obj.diffAtomic` delta (HR-PERSISTENCE-001)    |
| `…/application/delete/…-delete-partner-contact-by-id.handler.ts`      | deprovisioning (BR-BPP-003)                                    |
| `…/dto/…-create-partner-contact.dto.ts`                               | transient `password` field in `#region customizations`         |
| `…/dto/…-update-partner-contact-by-id.dto.ts`                         | same                                                           |
| `…/controllers/…-create-partner-contact.controller.ts`                | `@CurrentAccount()` forwarding `currentAccount` to `handlerMeta`, hand-added and flagged `MANUALLY MAINTAINED — re-apply after regen` (no `#region`) |
| `…/controllers/…-update-partner-contact-by-id.controller.ts`          | same                                                           |
| `…/resolvers/…-create-partner-contact.resolver.ts`                    | same                                                           |
| `…/resolvers/…-update-partner-contact-by-id.resolver.ts`              | same                                                           |

**Correction (measured during phase 7, superseding the original "NO customizations" claim below):**
the create/update-by-id resolvers and controllers do NOT regenerate cleanly. Each carries a
hand-maintained `@CurrentAccount()` parameter, added because `IamCreateAccountHandler`'s
permission-escalation guard needs the caller's `IamAccount` and there was no other way to thread it
into the handler — forwarded via `handlerMeta.currentAccount`, with a `MANUALLY MAINTAINED — re-apply
after regen` banner as the only record of the workaround. The generator's fix removes the need for it:
it emits `@CurrentAccount() account: IamAccount` as a native, structural parameter of every
tenant-scoped endpoint (positional on the handler, not stashed in `handlerMeta`) — but that parameter
only reaches the handler if the handler's OWN `#region customizations` are re-pointed to read it.
Reconciling the four transport files means ACCEPTING the generated shape and deleting the banner there;
reconciling the THREE HANDLERS additionally means editing their `#region customizations` to read the
new positional `account` parameter instead of `handlerMeta?.currentAccount` — the workaround is retired
on BOTH sides, not just the transport, or the account is never threaded at all. The five
`additionalApis` handlers (`…-partner-contact-tenant.handler.ts`) are empty TODO scaffolds and have
nothing to lose, but they too gain the account parameter.

**This step is not optional and is currently UNDONE on this branch.** Activation was reverted (D11),
which restored the three handlers to their pre-activation state — `#region customizations` reading
`handlerMeta?.currentAccount` (cast `as IamAccount`), exactly the workaround described above. When
Backlog task T-82 regenerates `partner-contact` again, accepting the regenerated controllers/resolvers
ALONE is not enough: their native positional `account` parameter stops populating `handlerMeta`, so a
handler still reading `handlerMeta?.currentAccount` silently loses the account and BR-BPP-003's
provisioning breaks. T-82 MUST also re-point the three handlers' `#region customizations` to the
positional `account` parameter, the same edit phase 7.4 made the first time.

Sequence, non-negotiable: **commit before regenerating** (an uncommitted edit that the regen overwrites
is unrecoverable), regenerate, reconcile each `.origin` by hand weighing relevance first (is this hunk
here BECAUSE of this change?) then authorship, delete the reconciled `.origin` files, and verify with the
BR-BPP-003 / BR-BPP-004 test suites named in
`blueprint/business-partner-portal/business-rules/partner-contact.md`. Never plan it as a side effect of
another task.

**HR-CODEGEN-001 COMPLY / HR-MODULES-001 COMPLY**: the generated module is edited in place and
reconciled; no parallel module is created to avoid touching it.

**Correction (round 2, judgment-day): this phase's regeneration was reverted — see D11.** The
activation this phase describes was carried out, measured against the dev database, and found to lock
out every account that could otherwise reach the module. `partner-contact` is back to its
pre-activation, `hasTenant: false` state, byte-identical to commit `9bd3832f0`. This section remains
as the accurate record of HOW to regenerate the module when T-82 re-activates it — the reconcile table,
the sequence, and the `@CurrentAccount()` correction are still the right procedure; only the outcome
("ends the change green, activated") no longer describes the present state.

### D11 — Activation on `business-partner-portal/partner-contact` was measured and withdrawn (round 2)

Measured with `pnpm db:query` against the dev database, after D10's regeneration flipped `hasTenant:
true` live: **0 of the 3 accounts** holding permission `businessPartnerPortal.partnerContact.create` had
the child tenant of either of the 2 seeded business partners in their `dTenants`.

**Root cause.** `dTenants` is written only when an account is CREATED or UPDATED. The token-issuance
recompute path (`backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts`, the
`refreshPermissions` option) recomputes `dPermissions` only, never `dTenants`. Every business partner
CREATES a brand-new child tenant (BR-BPP-001), so the tenant a partner-contact needs to be visible under
is, by construction, newer than every existing account's cached `dTenants` — no account can ever satisfy
the scope without a `dTenants` recompute the system does not perform anywhere.

This is the LOAD-BEARING premise the whole activation assumed and never verified: `@TenantConstraint` /
`@TenantPolicy` are correct exactly to the extent `account.dTenants` is fresh at request time. For this
module, today, it is not — the mechanism did its job correctly (deny access to a caller outside its
tenant scope); the data feeding it was stale for every caller, including the ones who should have had
access.

**Decision: revert activation, keep the mechanism.** `blueprint/business-partner-portal/partner-contact.aurora.yaml`
reverts to `hasTenant: false`; `backend/src/@{app,api}/business-partner-portal/partner-contact/**` and
`backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts`
(plus its `.spec.ts`) restore byte-identical to their pre-activation state (commit `9bd3832f0`); the
acceptance suite proving tenant isolation (`partner-contact-tenant-scoping.e2e-spec.ts`) is removed from
this branch — it remains recoverable at commit `b2c6bc081`. The provisioning guard added alongside
activation (`assertPartnerTenantInCallerScope`) is reverted too: it compared the partner's tenant against
that SAME stale `dTenants`, so it would reject the very administrators it was meant to allow, activation
or not.

The decorators (`packages/core-back/src/domain/decorators/tenant-*.decorator.ts`), the generator's
emission of them, and the generation-time validators (D8, `validateTenantRequiresOAuth`,
`validateTenantAwareNoConstraintOperationsExclusion`) are UNCHANGED and correct — the defect was never in
the mechanism; it was in treating `dTenants` freshness as a solved problem. Follow-up tracked as Backlog
task **T-82**: keep `dTenants` fresh (candidate: extend the token-issuance recompute path in
`iam-account-loader.adapter.ts` to also recompute `dTenants`, or write it eagerly wherever a tenant gains
a member), then re-flip `partner-contact` to `hasTenant: true` and restore the acceptance suite from
`b2c6bc081`.

*Alternative considered:* ship activation anyway, since the mechanism itself is correct and the gap is
"just" data freshness. Rejected — a security control that structurally cannot be satisfied by any
account today is worse than no control: it looks like coverage in the spec and the skill inventory while
silently locking every business-partner-portal administrator out of their own partner's contacts, which
is the kind of gap that gets rediscovered as a production incident, not a code review.

## Risks / Trade-offs

- **A silent tenant leak through the caller's disjunction** → the exact failure the legacy `_.merge`
  produces. Mitigated by D3 (build a new object, AND-combine) and by the specific `or`-disjunction test
  named in D9, which must be written first and seen failing.
- **The reconciliation loses hand-written BR-BPP logic** → five files, no `.origin` history, three of
  them implementing `blocking` business rules. Mitigated by D10's commit-first sequence and by running
  the rules' own suites as the phase's exit gate, not by eyeballing the diff.
- **The `hasTenant` flip changes behavior for existing callers** of `business-partner-portal/partner-contact`:
  a caller whose tenant scope does not include a row's tenant stops seeing it. That is the intent, but it
  is a behavior change, not a refactor. Mitigated by making it the last phase, after the mechanism is
  proven by its own tests, so a rollback is a one-line YAML revert plus a regen. **This risk materialized**
  — measured as ZERO callers in scope, not some — and the stated mitigation is exactly what D11 executed.
- **The coverage gap below the transport layer** → an internal caller is not scoped (D6). Mitigated by
  stating the limitation in the capability spec and in the skill, so no future reader mistakes it for a
  database-level guarantee. Not mitigated in code, deliberately.
- **32 templates edited by hand** → a missed one emits a broken import and nothing catches it, since the
  new CLI assertion covers the endpoints the suite renders, not all 32. Mitigated by a repository-wide
  check that the strings `@api/iam/shared` and `IamAccountResponse` appear in zero templates — cheap,
  exhaustive, and it is the assertion whose absence let the defect survive.
- **The generator abort is a new failure mode** → a schema that generated yesterday can stop generating
  today if it declares `hasTenant: true` with no tenant property. Measured blast radius: two schemas in
  the repo declare the flag (`blueprint/message/inbox.aurora.yaml`, `blueprint/message/message.aurora.yaml`),
  and both declare `tenantIds` (`type: array`), so both resolve — verified, not assumed. Neither BC is
  generated into the backend today, so the abort cannot break an existing build; it can only stop a
  future generation that was going to emit broken code anyway.

## Security-review residuals (measured, not fixed)

Three lower-severity observations from the `/security-review` pass (phase 12) that were deliberately
NOT fixed as part of closing VULN1/VULN2/VULN3 — recorded here so they are measured residuals rather
than forgotten findings. None blocked merge; none had a concrete request to expand scope for.

- **`constraintIndex` has no runtime sanity check, unlike `accountIndex`.** `resolveTenantScopedAccount`
  (`tenant-scope-account.ts`) validates the account it reads at `accountIndex` and fails closed
  (`TenantScopeMisconfiguredError`) if it is missing or malformed. `constraintIndex` has no equivalent
  check — `@TenantConstraint` reads `args[constraintIndex]`, defaults to `{}` if `undefined`, and
  proceeds; a wrong index would silently scope the wrong positional argument instead of failing loudly.
  Mitigated today by measurement, not code: every emitted index (across all read templates, the 4 core
  write operations, and the 2 `additionalApis` branches) was verified correct under every schema-option
  combination (scalar/array, nullable/non-nullable, the `sum`/`max`/`min` field-shifted signature) via
  the CLI's `render()`-based template tests. This is defence-in-depth the decorator does not have, not a
  live hole — the generator never emits a wrong index today, but nothing stops a future hand-authored
  template from doing so silently.
- **Many-to-many pivots default to `hasTenant: false`**, unconditionally, regardless of the parent
  aggregate's own `hasTenant` (`packages/cli/src/generator/domain/model.ts:387` — `hasTenant:
  pivot.hasTenant ?? false`). So a `hasTenant: true` aggregate with a many-to-many relationship emits a
  fully unscoped CRUD surface over its own join table: every tenant-scoping guarantee the mechanism adds
  to the parent's own endpoints stops at the pivot boundary. This default predates this change (D8 does
  not touch `model.ts`'s pivot defaults). While `partner-contact`'s activation stood, this change made
  the gap CONSEQUENTIAL for the first time — an aggregate's OWN endpoints were actually tenant-scoped,
  throwing the pivot's lack of scoping into relief by contrast. Activation is withdrawn today (D11), so
  no aggregate runs `hasTenant: true`, and the gap is latent again — it becomes consequential once more
  the moment Backlog task T-82 (or any future activation) flips one.
- **e2e coverage gaps**, measured at commit `b2c6bc081` while `partner-contact`'s activation stood
  (design.md D11) against the acceptance suite that proved isolation there
  (`partner-contact-tenant-scoping.e2e-spec.ts`) — that suite is not on this branch; it is recoverable at
  that commit: `delete-by-id` had zero test coverage (only `update-by-id`/bulk `update` were exercised
  for the row-takeover case); the REST controller transport had zero coverage (0 of 13 write/read
  controllers — the suite drove GraphQL exclusively, per its own header note that both transports share
  the identical decorator implementation, verified only at the template-assertion level in phase 6,
  never end-to-end); and none of the five `-tenant` additionalApis endpoints
  (`business-partner-portal-{create,update-by-id,delete-by-id,find,paginate}-partner-contact-tenant.*`)
  was exercised by any e2e test, despite three of them having carried the VULN2 fix's `@TenantConstraint`
  at that time. These gaps apply again once Backlog task T-82 restores the suite and re-activates the
  module.

If closing any of these turns out to be trivial while already in the file, it was flagged to the
orchestrator to decide rather than expanded on this task's own initiative — none of the three fixes
above required touching `constraintIndex` validation, pivot defaults, or new e2e coverage.

## Migration Plan

No data migration, no schema change, no deployment step. The change is source-only.
`business-partner-portal/partner-contact` carries no behavior change today — activation was measured
and withdrawn (D11), and the module is byte-identical to `main` — so there is nothing to roll back on
it. Rollback of the mechanism this change ships (the two decorators, the generator's emission in the
`.eta` templates, the generation-time validators) is reverting the branch, since nothing else consumes
them yet. When Backlog task T-82 re-activates `partner-contact`, its own rollback path is reverting
`hasTenant` to `false` in `blueprint/business-partner-portal/partner-contact.aurora.yaml` and
regenerating — the same procedure D11 already executed once.
