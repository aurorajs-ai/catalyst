## Context

See `proposal.md` — Why. The design-relevant state, all measured on this branch:

- **One choke point, not three.** The three grant types reach the account through the SAME port with the
  SAME option object: `o-auth-create-token-password.service.ts:61`,
  `o-auth-create-token-refresh.service.ts:90`, `o-auth-create-token-authorization-code.service.ts:108`,
  each calling `this.accountLoader.loadById(id, { refreshPermissions: true })`. There is no
  `CLIENT_CREDENTIALS` grant in this codebase; the third grant is `AUTHORIZATION_CODE`.
  `o-auth-create-impersonate-token.service.ts` is a fourth caller and passes `'strict'`.
- **The pattern to mirror already exists**, in `iam-account-loader.adapter.ts`: an opt-in recompute,
  change detection with `Obj.diff`, a write only when the snapshot changed, fail-soft by default and
  fail-closed under `'strict'`. Its `mapToAuthenticatedAccount` reads `dTenants` straight off the stored
  row with no recompute at all — that single line is the defect.
- **`hasAddChildTenants` is not persisted.** It is absent from `blueprint/iam/account.aurora.yaml` and from
  `iam-drizzle-account.schema.ts`. It exists only as a transient DTO field
  (`iam-create-account.dto.ts:97-103`, banner: "Transient flag (not persisted)") and a GraphQL input,
  read once at `iam-create-account.handler.ts:136` and `iam-update-account-by-id.handler.ts:165`.
- **The descendant expansion is duplicated verbatim** at `iam-create-account.handler.ts:133-150` and
  `iam-update-account-by-id.handler.ts:160-180`. Both fetch the WHOLE tenant table via
  `IamGetTenantsService.main()` and walk it with `Obj.getNestedObjectsFromParentId`
  (`packages/core-back/src/domain/shared/obj.ts:276`). There is no dedicated service.
- **The revert to undo** is commit `beffb8686`. The provisioning guard is recoverable at
  `b2c6bc081:backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts`
  (lines 623-645) and the isolation suite at
  `b2c6bc081:backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts`
  (651 lines, 4 describe groups). Neither exists in the tree today.
- **The regeneration procedure is already written**, in the archived
  `add-tenant-scope-decorators/design.md` D10, including its correction: the regenerated transports emit
  `@CurrentAccount() account: IamAccount` as a native positional parameter and STOP populating
  `handlerMeta.currentAccount`, so a handler still reading `handlerMeta?.currentAccount` silently loses
  the account.
- **Mode.** Framework mode is active, but this change stays on the solution side: it consumes the
  generator and does not modify `packages/cli/`.

## Goals / Non-Goals

**Goals:**

- `account.dTenants` is fresh at the moment a token is issued, for every flow that issues one.
- The derivation of `dTenants` has exactly ONE definition, so the account handlers and the loader cannot
  drift apart.
- `hasAddChildTenants` survives the request that set it, so a later recompute can honour it.
- `business-partner-portal/partner-contact` runs `hasTenant: true` with its isolation suite green, and a
  caller cannot reach a foreign tenant by naming a foreign `businessPartnerId`.

**Non-Goals:**

- Eager `dTenants` maintenance when a tenant gains or loses a member. The archived D11 named it as an
  alternative candidate; it is not taken here (see D2's alternative).
- Refreshing `dTenants` on request-time JWT validation. That path (`local-provider.adapter.ts`,
  `anonymous-account-loader.adapter.ts`) runs on every request and passes no refresh option; the tenant
  recompute reads the whole tenant table and does not belong there.
- Closing the many-to-many pivot residual recorded in the archived design's security section. Activation
  makes it consequential again; it is surfaced under Risks, not fixed here.
- Any frontend change. `hasAddChildTenants` keeps its existing input name and shape.
- Any change to `packages/cli/` or to the generation contract.

## Decisions

### D1 — The recompute lives in `IamAccountLoaderAdapter.loadById`, beside the permission refresh

Every token-issuing flow already funnels through that one method. Putting the recompute there reaches all
of them with no change to the composite handler and no change to the grant services beyond passing a
flag, and it keeps the logic inside IAM's bridge slice where `HR-BRIDGES-001` requires it — o-auth passes
a boolean through the port and imports no IAM internals.

*Alternative considered:* recompute inside each grant service. Rejected — three copies of the same logic,
and the next grant added to the codebase inherits the bug by default. The reason this defect existed at
all is that `dTenants` had no single owner at load time.

### D2 — A NEW `refreshTenants` option, not a widening of `refreshPermissions`

`refreshTenants` takes the same three-value shape (`true` | `'strict'` | absent) and is read
independently. Absent means exactly today's behaviour: no extra query, stored snapshot returned.

Two reasons not to simply make `refreshPermissions` also refresh tenants:

1. **The costs differ.** The permission refresh queries the account's OWN roles; the tenant refresh reads
   the ENTIRE tenant table (that is what `Obj.getNestedObjectsFromParentId` needs). Binding them means a
   caller that wants one always pays for the other.
2. **The strictness is a per-denormalization decision.** The impersonation flow uses `'strict'` for
   permissions because its privilege veto depends on the refresh having actually happened. Whether the
   same flow wants to refuse a token over a stale TENANT scope is a separate judgement, and one flag
   cannot express both.

The two refreshes are also independent in failure: one throwing MUST NOT suppress the other.

*Alternative considered:* a single `refreshDenormalizations` option superseding both. Rejected — it
rewrites a published port contract and four call sites for no behavioural gain, and collapses the
strictness choice D2.2 exists to keep open.

*Alternative considered (from the archived D11):* maintain `dTenants` eagerly, writing it wherever a
tenant gains a member. Rejected for this change — every business partner creates a tenant, so the write
fan-out is every account that could ever see that partner, computed at partner-creation time against a
membership that may change again before anyone logs in. Recomputing at token issuance is O(1) writes per
login and is correct by construction, because the token is exactly the artifact the scope is stamped onto.

**The honest cost of D2**: a future call site can forget the flag, which is the same class of omission
that caused this defect. It is mitigated by evidence, not by hope — every token-issuing call site is
updated in this change, and a test asserts each grant service passes the option.

### D3 — Impersonation is included, though the acceptance criterion enumerates only three grants

Acceptance criterion #2 names password, refresh and authorization-code. The task's own "Hecho cuando"
states the goal more broadly: `dTenants` is recomputed when a token is issued. Impersonation issues a
token, through the same port, and leaving it out would hand an impersonated session precisely the stale
tenant scope this change exists to remove — a security control applied to three of four doors.

It is one added argument at one call site. It is recorded here, and in the task notes, as a deliberate
extension beyond the literal enumeration so it is visible and trivially revertible.

### D4 — The derivation is extracted to one shared function in IAM's own slice

Today the expansion exists twice; the loader would make three. It is extracted to a single pure function
under `backend/src/@app/iam/shared/functions/`, which is not a new location but the exact one its twin
already occupies: `iam-create-permissions-from-roles.function.ts` lives there, and the loader ALREADY
imports it for the permission refresh. The tenant derivation becomes its sibling, so the adapter reads one
function per denormalization from one directory. Scope is BC-wide rather than module-wide because the
bridge adapter consumes it from outside the `account` module, which is precisely the case
`catalyst-project-structure` routes to `@app/<bc>/shared/functions/`.

This is not a new architectural artifact: it is a file in an existing directory, following the pattern the
file beside it already establishes.

The function takes the tenant list and the flag as arguments and returns the resolved ids; fetching the
tenants stays with the caller, so the function is pure and testable without a database.

*Alternative considered:* a `IamExpandChildTenantsService` injected into all three. Rejected — the logic
is a pure array computation over data the caller already holds. A Nest provider would add DI wiring and a
lifecycle to something with neither state nor dependencies, and pure helpers are exactly what
`catalyst-project-structure` routes to `shared/functions/`.

### D5 — `hasAddChildTenants` is declared in the YAML and reaches the database through a generated migration

It is added to `blueprint/iam/account.aurora.yaml` as a non-nullable boolean defaulting to `false`, so every
existing row gets a defined value and today's behaviour (no expansion unless asked) is preserved. The
column arrives through `pnpm db:generate`, never through a hand-edited `.sql`: an edited migration without
a regenerated `snapshot.json` is a verified failure mode of this repo's drizzle workflow.

The field keeps its existing public name, so the DTO and GraphQL input surface do not change shape for any
client — the transient field simply becomes a stored one, and the handlers that read it keep reading it.

This is the change's only irreversible step and the only one the previous tenant work did not have to take.

### D6 — Test placement is decided by what the DECLARED command can actually discover

`backend/package.json` pins Jest to `rootDir: "src"` with `roots: ["<rootDir>", "<rootDir>/../scripts"]`,
so the task's declared command `pnpm --filter aurora-back test` never discovers `backend/test/acceptance/`.
The declared command is the task's contract and is not changed. The consequence for design is where each
proof lives:

| Proof | Location | Runs under the declared command |
| ----- | -------- | ------------------------------- |
| The shared derivation (direct-only, with descendants, empty scope) | `…/shared/functions/*.spec.ts` | yes |
| The loader's tenant refresh: recompute, write-only-if-changed, fail-soft, `'strict'` rethrow, independence from the permission refresh | `iam-account-loader.adapter.spec.ts` | yes |
| Each grant service passes `refreshTenants` | the three `*-create-token-*.service.spec.ts` | yes |
| The provisioning guard on create and on a `businessPartnerId` change | `business-partner-portal-iam-provisioning.service.spec.ts` | yes |
| End-to-end tenant isolation over the real transports | `backend/test/acceptance/…/partner-contact-tenant-scoping.e2e-spec.ts` | **no** — `test:e2e` |

Acceptance criteria #1, #2, #3, #5 and #6 are therefore provable by the declared command. Criterion #4
names the recovered acceptance suite explicitly and can only be proven by the e2e runner; its result is
reported as separate, named evidence rather than folded into the declared command's output.

**Test quality bar**: every new test must FAIL if the logic it covers is broken. The load-bearing ones are
the write-only-if-changed assertion (a test that only checks the returned value passes even if the loader
writes on every login) and the `businessPartnerId`-change rejection (it must assert the row is unchanged,
not merely that an error was thrown).

### D7 — TDD is active, and the regeneration phases are deliberately exempt

Tier is Complex, so every hand-written step is sequenced red → green → refactor: the failing test is
written and SEEN failing first. The exemption is CLI-generated output carrying the
`@aurora-catalyst-generated` header — never write a test over a file the next `catalyst generate`
overwrites. The regenerated behaviour is proven end-to-end by the acceptance suite instead.

### D8 — Two modules regenerate, and the second one is new blast radius

The archived D10 regenerated `partner-contact` only. This change also edits `blueprint/iam/account.aurora.yaml`,
so `iam/account` regenerates too — a core module whose handlers carry hand-written content (the
permission-escalation guard, the expansion block this change is extracting). Its `.origin` set has never
been measured.

Sequence, non-negotiable, for EACH module: commit everything first (an uncommitted edit the regen
overwrites is unrecoverable), regenerate, then reconcile each `.origin` by hand weighing relevance first
(is this hunk here BECAUSE of this change?) and authorship second, then delete the reconciled `.origin`
files. **If the produced `.origin` set differs from what was expected, stop and re-measure before
reconciling** — that is exactly the signal that caught the missing `@CurrentAccount()` forwarding last
time.

For `partner-contact` specifically, accepting the regenerated transports alone is NOT enough: the three
handlers' `#region customizations` must be re-pointed from `handlerMeta?.currentAccount` to the native
positional `account` parameter, or BR-BPP-003's provisioning silently loses the account. This also removes
an `as IamAccount` cast, which is why the change improves rather than strains `HR-ACL-001`.

## Risks / Trade-offs

- **A forgotten `refreshTenants` at a future call site** re-opens the staleness hole quietly (D2). Mitigated
  by updating every token-issuing site now and asserting it per grant in tests. Not mitigated structurally
  — that would require the coupling D2 rejects.
- **Regenerating `iam/account` is unmeasured blast radius** (D8). It is a core module, and its create
  handler holds a permission-escalation guard. Mitigated by the commit-first sequence and by treating an
  unexpected `.origin` set as a stop condition, not a reconciliation detail.
- **The acceptance suite needs a live database**, and this repo's dev database is shared across worktrees
  with migrate-on-boot enabled. Booting the suite applies the new column there. The column is additive and
  defaulted, so the blast radius is a sibling worktree seeing a column it does not know about — benign for
  an additive column, but it is a shared-state side effect and not a private one.
- **The many-to-many pivot residual becomes consequential again.** A `hasTenant: true` aggregate's pivot
  CRUD is generated unscoped (`packages/cli/src/generator/domain/model.ts:387`). While no module was
  activated the gap was latent; activating `partner-contact` un-latents it. Surfaced, not fixed — fixing it
  is a generator change, which is a different change's scope.
- **The whole-tenant-table read per token issuance** is a real cost at login volume. It is the cost the
  create and update handlers already pay per write, and the refresh is opt-in, so it never touches
  request-time validation. If it becomes a problem the fix is a scoped descendants query, which does not
  change the contract this design states.
- **Activation is again a behaviour change, not a refactor.** A caller whose scope excludes a row stops
  seeing it. The difference from last time is that the scope is now satisfiable; the rollback path is
  unchanged — revert `hasTenant` in the YAML and regenerate.

## Migration Plan

One additive schema step: a non-nullable `has_add_child_tenants` boolean on `iam_account`, defaulted to
`false`, produced by `pnpm db:generate` and applied by the boot migrator. Existing rows keep today's
behaviour, because `false` is exactly "do not expand descendants", which is what an absent transient flag
already meant.

No data backfill is needed: `dTenants` self-heals on the next token issuance for every account that logs
in, which is the whole point of the change. An account that never logs in keeps its stored scope and is
not reachable anyway.

Rollback is two independent steps, in this order: revert `hasTenant` to `false` in
`blueprint/business-partner-portal/partner-contact.aurora.yaml` and regenerate (this alone restores today's
behaviour), and only if necessary drop the column. The refresh itself is safe to leave in place — with no
tenant-scoped aggregate it simply keeps a denormalized field accurate.
