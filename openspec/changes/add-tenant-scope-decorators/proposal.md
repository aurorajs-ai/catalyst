## Why

The CLI's `hasTenant: true` branch emits code that cannot compile. Across 32 `.eta` templates under
`packages/cli/src/templates/codegen/backend/@api/__module_name__/{resolvers,controllers}/` it pushes
three imports that resolve to nothing in this repo:

- `TenantConstraint` from `@api/iam/shared` — that directory does not exist (`backend/src/@api/iam/`
  holds `account`, `bounded-context`, `permission`, `permission-role`, `role`, `role-account`, and no
  `shared`).
- `TenantPolicy` from the same path — the decorator exists nowhere: not in
  `packages/core-back/src/domain/decorators/`, not in the installed `@aurorajs.dev/core-back`.
- `IamAccountResponse` from `@app/iam/account` — zero matches in all of `backend/src`.

Only `@CurrentAccount` resolves. The defect has never broken a build because no `hasTenant: true`
module has ever been generated into the backend: 2 of 93 `*.aurora.yaml` declare the flag
(`cliter/message/inbox.aurora.yaml:7`, `cliter/message/message.aurora.yaml:7`) and
`backend/src/@app/message` does not exist. The CLI tests do not catch it either — they assert rendered
TEXT only (`packages/cli/test/codegen/backend/aggregation-api-layer.test.ts:99`:
`expect(out).to.contain('@TenantConstraint()')`); no test asserts an emitted import SPECIFIER.

The consequence is that multi-tenant scoping — the most security-sensitive capability the generator
advertises — is a documented promise with no implementation behind it. Three documents state it works
today and are wrong (see Impact). Closing the gap now, before a real module needs it, is cheaper than
closing it under a tenant-leak incident.

## What Changes

- **New Catalyst-authored primitives.** `TenantConstraint` and `TenantPolicy` become method decorators
  in `packages/core-back/src/domain/decorators/`, beside the existing eight, re-exported through the
  barrel chain (`domain/decorators/index.ts` → `domain/index.ts` → `src/index.ts`) so they reach
  consumers as `@aurorajs.dev/core-back` (`backend/package.json:32` maps that specifier to
  `workspace:*`). They are ported from `aurora-back`'s `@api/iam/shared/decorators/`, NOT copied:
  - **Defaults flip to the common case**: `targetProperty: 'tenantId'`, `isArray: false`. Measured — 4
    of the 5 real tenant columns in this repo are scalar `uuid('tenant_id')` (`business-partner`,
    `partner-contact`, `supplier-document`, `reporting/report`, plus `iam/tenant-account`); the only
    array-shaped ones live in the ungenerated `message` BC.
  - **No duck-typing.** The legacy scans `args` for `arg.constructor.name === 'IamAccountResponse'`.
    Replaced by an explicit `accountIndex` option, the same shape as `constraintIndex` / `payloadIndex`.
  - **No IAM types inside core-back.** The account parameter is typed STRUCTURALLY
    (`{ dTenants: string[] }`), following the live `ReportTenantScoper` precedent
    (`backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:28`).
  - **Aurora Query DSL, not the legacy `Operator` enum.** Bare keys (`overlap`, `in`) from
    `packages/core-back/src/domain/persistence/query-dsl/operator.ts`, never the bracketed
    `"[overlap]"` tags of `@aurorajs.dev/core`.
  - **BREAKING vs the legacy semantics**: the constraint slot is REPLACED with a newly built object
    that AND-combines the caller's `where` with the server's, instead of `_.merge`-ing into it in
    place. Rationale in design.md (D3) — lodash merges arrays BY INDEX, so the legacy scalar path
    silently leaves every `or` operand past the first unscoped.
- **The generator emits measured arguments.** One pure predicate is added to
  `packages/cli/src/generator/domain/property-filters.ts` (a flat file of 16 small pure predicates
  already reachable from templates as `it.filters`, e.g. `getPrimaryKeyProperties` at line 214) to
  resolve the aggregate's tenant property. The 32 templates then emit
  `@TenantConstraint({ targetProperty: '<name>', isArray: <bool>, ... })` and import all three symbols
  from `@aurorajs.dev/core-back`. The `IamAccountResponse` parameter type is replaced by the structural
  account type exported from the same package.
- **The generator fails loudly.** A module declaring `hasTenant: true` with NO tenant property aborts
  generation with a named error, instead of emitting a filter over a column that does not exist.
- **First real consumer.** `cliter/business-partner-portal/partner-contact.aurora.yaml:7` flips
  `hasTenant: false` → `true`, and the module is regenerated. Its tenant column is scalar and `notNull`
  (`backend/src/@app/business-partner-portal/partner-contact/infrastructure/drizzle/business-partner-portal-drizzle-partner-contact.schema.ts:22`),
  so the emitted filter needs no `isNull` branch. **BREAKING** for that module's write endpoints: the
  flag changes their argument order to payload-first per
  `openspec/specs/backend-module-generator/spec.md`.
- **One new CLI test, minimal shape**: a plain string assertion inside the EXISTING suite that the
  emitted import specifier equals `'@aurorajs.dev/core-back'`. No new test category, runner, or
  module-resolution machinery.
- **Three documents stop lying** (see Impact).
- **Explicitly out of scope, deliberately deferred**: `AccountConstraint` / `AccountPolicy` (they scope
  by `account.id`, not by tenant, and no template emits them); a repository-level tenant guard
  (rejected, not deferred — reason in design.md D6); and typechecking the generated output in CI
  (recorded as a follow-up, not as work).

## Capabilities

### New Capabilities

- `tenant-scope-decorators`: the runtime contract of the two decorators — what the read decorator
  injects into the constraint slot, what the write decorator rejects, how both fail closed when the
  account is absent or its `dTenants` is empty, and the guarantee that a caller's own `where` can narrow
  the server's tenant predicate but never cancel it.

  *Why a new capability and not a requirement on an existing one:* `catalyst-nestjs-primitives` is a
  SKILL-CONTENT capability — every one of its requirements is about what `SKILL.md` and
  `references/minimum-templates.md` must say. `backend-module-generator` is about what the generator
  EMITS. Neither can carry "a caller whose `dTenants` belong to another tenant reads nothing", which is
  runtime behavior. The closest shape in the repo is `masked-property-query-guard`, also a
  security-behavior capability over the Query DSL, and it is its own spec for the same reason.

### Modified Capabilities

- `backend-module-generator`: its tenant-aware scenarios (Requirements at lines 6-90 and 237-254)
  currently specify `@TenantConstraint()` emitted with NO arguments and `account: IamAccountResponse` as
  the parameter type. Both change: the decorator carries measured arguments, the type becomes the
  structural account type, the import specifier becomes `@aurorajs.dev/core-back`, and a new requirement
  makes a `hasTenant: true` module with no tenant property a hard generation failure.
- `catalyst-nestjs-primitives`: the requirement "SKILL.md inventories catalyst-authored and upstream
  primitives" names `@TenantPolicy` and `@TenantConstraint` in the UPSTREAM table
  (`backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md:95-96` lists them with
  `Source: @aurorajs.dev/core-back`). After this change they exist there, but as Catalyst-authored
  primitives in a Catalyst-owned workspace package, not upstream ones. The catalyst-authored table's
  "exactly 3 rows" requirement and the upstream table's minimum list both change.
- `catalyst-field-schema`: `references/query-statement.md:35` states that `constraint` is "server-side
  scope (tenant isolation, permission filter), forwarded unchanged". That is false today — generated
  resolvers expose it as `@Args('constraint')`, so it is CLIENT-supplied (verified:
  `backend/src/@api/business-partner-portal/partner-contact/resolvers/business-partner-portal-paginate-partner-contact-tenant.resolver.ts:19`).
  A new requirement fixes the section: `constraint` is a client input UNTIL a server-side mechanism
  claims it, and `@TenantConstraint()` is that mechanism. The file is duplicated verbatim at
  `packages/cli/src/templates/backend/application/.claude/skills/catalyst-field-schema/references/query-statement.md`
  (byte-identical, 262 lines each); both copies must move together.

## Business rules affected

- **BR-IAM-ACCOUNT-003** — `mantiene`. `dTenants` stays client-read-only. Both decorators only READ
  `account.dTenants` server-side, from the authenticated principal; neither adds it to any public write
  contract. No tension.
- **BR-BPP-003** — `mantiene`. The `isUser` lifecycle lives in the three partner-contact handlers that
  the regeneration overwrites (create, update-by-id, delete-by-id). Nothing about the rule's semantics
  changes; the reconcile phase must preserve the hand-written provisioning calls, and the rule's own
  tests are the verification.
- **BR-BPP-004** — `mantiene`. Same files, same reason: `assertPrincipalUniqueness` is invoked from the
  create and update handlers and must survive the regen unchanged.
- **BR-BPP-001** / **BR-BPP-002** — `mantiene`. They provision and deprovision the `IamTenant` whose id
  BR-BPP-003 forces onto every partner-contact. Referenced because the new write check reads exactly
  that column, but neither rule's statement changes.

### Nuevas

- BR-BPP en `business-partner-portal/partner-contact` — El `tenantId` del payload se valida contra el
  alcance de la cuenta ANTES de que el servicio lo fuerce desde el partner padre

  *Why this is a genuinely new invariant, not a restatement:* `@TenantPolicy()` sits on the resolver /
  controller `main()`, so it runs BEFORE the handler. BR-BPP-003 forces `payload.tenantId` from the
  parent business-partner INSIDE the provisioning service
  (`backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:296`),
  i.e. AFTER. The two now compose in a fixed order, and that order is observable: a caller must supply a
  `tenantId` within its own `dTenants` to get past the transport, even though the value it supplies is
  subsequently overwritten. The rule records that ordering and what it rejects.

## Harness rules applicable

- **HR-CODEGEN-001** (`blocking`) — **COMPLY**. The regeneration of `partner-contact` edits the
  generated module IN PLACE and reconciles the `.origin` files the regen leaves behind. No file is
  forked to dodge the header.
- **HR-MODULES-001** (`blocking`) — **COMPLY**. No parallel module is created. The tenant behavior lands
  in the existing generated module and in the existing core-back decorators folder.
- **HR-FLOWS-001** (`blocking`) — **COMPLY**. No hand-written protocol flow is added. The five existing
  `additionalApis` (`cliter/business-partner-portal/partner-contact.aurora.yaml:186-201`) keep their
  Cliter-convention structure; only their generated signatures change.
- **HR-PERSISTENCE-001** (`blocking`) — **COMPLY**. The update handler's `Obj.diffAtomic` call is
  untouched; the tenant check is a transport-level guard and computes no persistence delta. The reconcile
  phase must verify the call survived the regen, since the template is what emits it.
- **HR-ACL-001** (`blocking`, content-blocked via `detect`) — **COMPLY**. The structural account type is
  a declared parameter type on the decorator's own options, not an `as unknown as` narrowing of an
  aggregate. No double cast is introduced anywhere.
- **HR-BARRELS-002** (`blocking`) — **COMPLY**. Nothing under `backend/src/@bridges/` is touched.
- **HR-BARRELS-004** (`informational`) — **COMPLY**. The decorators are consumed through the package
  barrel `@aurorajs.dev/core-back`, never by deep-path into `packages/core-back/src/domain/decorators/*`.
- **HR-MODES-001** (`informational`) — **COMPLY**, and the mode is the point: the defect is in the
  generator, so the fix is **Framework mode** (a change to `packages/cli/` and to the core package),
  exactly the route the rule prescribes instead of a defensive workaround replicated per handler.
- **HR-PORTS-001** (`blocking`) — **COMPLY**. Its `paths` are `backend/src/@aurora/**` and
  `frontend/src/@aurora/**`, so it does not literally glob `packages/core-back/**`; it is declared
  because the change sits squarely on its subject — framework code needing something coupled to IAM. The
  structural `{ dTenants: string[] }` parameter honors it: no IAM type, no IAM query, nothing beyond a
  shape, enters the package. `ReportTenantScoper` cites the same rule for the same reason
  (`backend/src/@aurora/modules/report-engine/report-tenant.scoper.ts:28`).

No `blocking` rule is VIOLATED, so proposal generation does not halt.

## Impact

**Code**

- `packages/core-back/src/domain/decorators/` — two new decorator files plus their `.spec.ts`, and two
  lines in `index.ts`. `lodash` is already a dependency here (`packages/core-back/package.json`, both
  `devDependencies` and `peerDependencies`, used at `drizzle.criteria.ts:16`), so no new dependency is
  added whichever way D3 lands.
- `packages/cli/src/generator/domain/property-filters.ts` — one added pure predicate.
- `packages/cli/src/templates/codegen/backend/@api/__module_name__/{resolvers,controllers}/*.eta` — 32
  files: import specifiers and decorator arguments.
- `packages/cli/test/codegen/backend/aggregation-api-layer.test.ts` — the import-specifier assertion.
- `cliter/business-partner-portal/partner-contact.aurora.yaml:7` — `hasTenant` flips to `true`.
- `backend/src/@{app,api}/business-partner-portal/partner-contact/**` — regenerated. Five files carry
  hand-written content that the regen will overwrite and leave `.origin` files for: the three handlers
  (create, update-by-id, delete-by-id — each with a `#region customizations` block and a
  `BusinessPartnerPortalIamProvisioningService` import) and two DTOs (create, update-by-id — each with a
  transient `password` field inside `#region customizations`). No `.origin` file exists in that module
  today, so every one produced is new. The create / update-by-id resolvers and controllers carry NO
  customizations (40-52 lines, plain generated) and regenerate cleanly — but their signatures change,
  which is the point of the phase. The five `additionalApis` handlers are empty TODO scaffolds
  (`.../application/paginate/business-partner-portal-paginate-partner-contact-tenant.handler.ts`), so
  they have nothing to lose but will also gain the `account` parameter.

**APIs**

- Every write endpoint of `business-partner-portal/partner-contact` changes its argument order to
  payload-first and gains an `account` parameter. The GraphQL / REST wire shape is unchanged; the
  in-process handler signature is not.
- Reads on that module become tenant-scoped. A caller whose `dTenants` do not include the row's
  `tenant_id` stops seeing it. This is the intended behavior and it is a behavior change for any
  existing caller relying on cross-tenant visibility.

**Documents corrected**

- `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md:95-96` — moves the two decorators from the
  upstream table to the catalyst-authored one.
- `openspec/specs/backend-module-generator/spec.md` — tenant-aware scenarios.
- `backend/.claude/skills/catalyst-field-schema/references/query-statement.md` AND its verbatim template
  copy under `packages/cli/src/templates/backend/application/` — the `queryStatement` vs `constraint`
  section.
- `.claude/skills/REGISTRY.md` is regenerated if and only if a `SKILL.md` or a new `references/*.md`
  changes shape (per the root `CLAUDE.md` sync rule).

**Dependencies** — none added.

**Not touched** — no migration, no Drizzle schema change, no frontend change. The
`bpp_partner_contact_tenant_id` index already exists
(`...-drizzle-partner-contact.schema.ts:46`).
