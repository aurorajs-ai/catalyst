---
name: catalyst-nestjs-primitives
description: >
  Catalog and guide for NestJS primitives in the Aurora Catalyst backend: custom decorators, guards,
  interceptors, pipes, filters. Documents the seven catalyst-authored primitives (`@Auth` composite
  decorator, `AuthenticationJwtGuard`, `AuthorizationPermissionsGuard`, `@TenantConstraint`,
  `@TenantPolicy`, the request-context middleware, `@WithSystemContext`), references upstream primitives from `@aurorajs.dev/core-back` (`@Timezone`,
  `@Auditing`, `@CurrentAccount`, `@ContentLanguage`, `Permissions`), the dual REST/GraphQL
  context pattern via `Api.getRequestFromExecutionContext()`, and the `dPermissions.all` convention
  on IamAccount. Trigger: writing or reasoning about a guard, interceptor, pipe, filter, or custom
  decorator; protecting an endpoint with auth and permission checks; composing a custom composite
  decorator with `applyDecorators`; scoping a module by tenant; understanding why every catalyst
  guard overrides `getRequest`; understanding how `user.dPermissions.all` is read at guard time;
  deciding between `@Auth` and a custom guard. Fires even if the user says only "add auth to this
  endpoint" or "I need a guard for X". Does NOT apply to field-level validation (use
  `catalyst-field-schema`) and does NOT replace full-module audits (use `catalyst-review-module`).
license: MIT
metadata:
  author: aurora
  version: '1.0'
---

## Step 0 — Reuse-first Gate (Read Before Anything Else)

Before writing a new primitive, answer: **"is a custom primitive actually needed?"** In most cases
it is not — catalyst offers an upstream decorator, an `@Auth` composite, or a `FieldSchema` rule
that covers the intent. Primitives are hand-written (unlike handlers or field-schemas, which the CLI
generates), so the gate here is NOT "do not bypass the generator" but **"do not duplicate an
existing primitive or reinvent `@Auth`"**.

Route every primitive task through one of these four branches.

```
Need a NestJS primitive?
  │
  ├── Does `@aurorajs.dev/core-back` already export it?   ───→ REUSE IT
  │   (@Timezone, @Auditing, @CurrentAccount, @ContentLanguage — genuinely
  │    upstream; @TenantConstraint, @TenantPolicy also resolve from this
  │    specifier but are catalyst-authored, see the tables below — the
  │    specifier is not proof of origin)
  │
  ├── Is the task "protect an endpoint with auth +       ───→ USE @Auth('<pkg>.<mod>.<op>')
  │   permission checks"?                                    (composite: Permissions +
  │                                                           AuthenticationJwtGuard +
  │                                                           AuthorizationPermissionsGuard)
  │
  ├── Is it actually field-level validation / formatting?───→ catalyst-field-schema
  │   (maxLength, nullable, enum, timezone, password            (@ApplySchema, @Format,
  │    hashing, format masking, …)                              @Sanitize, `rules`)
  │
  └── Truly new primitive needed?                         ───→ references/minimum-templates.md
       (domain-specific orchestration, a cross-cutting          (and the dual-context
        concern not covered above)                              override is non-negotiable
                                                                for guards / interceptors)
```

Only when the first three branches do NOT apply does the fourth branch fire — and even then, the
template you copy must respect catalyst's dual REST/GraphQL context pattern (see below).

## When to Use

- Writing a new guard, interceptor, pipe, exception filter, or custom decorator in catalyst backend.
- Reasoning about an existing primitive (`@Auth`, `AuthenticationJwtGuard`,
  `AuthorizationPermissionsGuard`) or deciding whether to extend it vs write a new one.
- Choosing between `@Auth('<permission>')` and a handcrafted `@UseGuards(...)` — the answer is
  always `@Auth`, and this skill explains why.
- Understanding the `dPermissions.all` shape consumed by permission-aware guards.
- Understanding why catalyst guards override `getRequest()` and what breaks when they do not.

This skill is **REFERENCE / CATALOG** — it inventories what exists, routes creation through a
reuse-first gate, and provides templates only as a last resort.

## Inventory — Catalyst-authored primitives

| Primitive                       | Type                | Purpose                                                                                                                                                                                                                                                                                                 | Path                                                                            |
| ------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `@Auth(...permissions)`         | Composite decorator | Protects an endpoint via `Permissions(...)` metadata + `UseGuards(AuthenticationJwtGuard, AuthorizationPermissionsGuard)`. Canonical endpoint-protection decorator used on every resolver / controller.                                                                                                 | `backend/src/@aurora/decorators/auth.decorator.ts`                              |
| `AuthenticationJwtGuard`        | Guard               | Extends passport's `AuthGuard('jwt')`. Overrides `getRequest()` via `Api.getRequestFromExecutionContext(context)` so it works in both REST (HTTP context) and GraphQL (execution context). Throws `UnauthorizedException` with `statusCode: 401` when the JWT is missing or invalid.                    | `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.ts`        |
| `AuthorizationPermissionsGuard` | Guard               | Reads the `permissions` reflection metadata set by `Permissions(...)` (i.e., by `@Auth(...)`) and checks if the authenticated user's `dPermissions.all` intersects the required set via `Arr.intersects`. Same dual-context pattern. Throws `ForbiddenException` (HTTP 403) on mismatch; a missing or invalid token is rejected earlier by `AuthenticationJwtGuard` with 401. | `backend/src/@aurora/modules/authentication/infrastructure/guards/authorization-permissions.guard.ts` |
| `@TenantConstraint(...)`        | Method decorator    | Scopes a READ operation to the caller's tenant list: replaces the caller-supplied `constraint` argument with a server-composed one, AND-combined with whatever the caller sent, after rejecting (400) every relation path the aggregate did not declare traversable. Fails closed. See "Tenant scoping" below.                                                                              | `packages/core-back/src/domain/decorators/tenant-constraint.decorator.ts`      |
| `@TenantPolicy(...)`            | Method decorator    | Rejects a WRITE whose payload targets a tenant outside the caller's scope, before the wrapped method runs. Fails closed. See "Tenant scoping" below.                                                                                                                                                   | `packages/core-back/src/domain/decorators/tenant-policy.decorator.ts`         |
| Request-context middleware      | Express middleware  | Opens the per-request `RequestContext` (actor, impersonator, tenants, correlation id) for every REST and GraphQL request, adopting or generating `x-correlation-id`. Registered by `RequestContextModule`; how a new worker, cron or gateway opens its own context is in the README. | `backend/src/@aurora/modules/request-context/request-context.middleware.ts` (recipes: `packages/core-back/src/domain/request-context/README.md`) |
| `@WithSystemContext(id)`        | Method decorator    | Runs a `@Cron` / `@Interval` method inside a new context with a declared system actor, no tenants and a new correlation id per run. Reaches consumers through `@aurorajs.dev/core-back` (workspace package, not upstream). Recipes in the request-context README. | `packages/core-back/src/domain/request-context/with-system-context.decorator.ts` (recipes: `packages/core-back/src/domain/request-context/README.md`) |

That is the entire catalyst-authored primitive surface on disk today: one composite decorator, two
guards, two tenant-scoping decorators, the request-context middleware and `@WithSystemContext`. No
custom pipes, interceptors or filters exist in the repo. If a new pattern needs expressing, it is more likely a FieldSchema concern or
belongs behind `@Auth` than a fresh primitive.

**`@TenantConstraint`/`@TenantPolicy` reach consumers through the `@aurorajs.dev/core-back`
specifier, exactly like the upstream primitives below — but they are NOT upstream.** That specifier
resolves to the workspace package `packages/core-back` (`backend/package.json`'s dependency is
`workspace:*`), and these two decorators are catalyst's own addition to that package. Being
reachable under an `@aurorajs.dev` import path does not make a primitive upstream; only the source
directory does, which is why both rows above point at `packages/core-back/src/domain/decorators/`,
never at an upstream release note.

## Inventory — Upstream primitives (`@aurorajs.dev/core-back`)

> **Snapshot as of change-archival time.** This is a catalog, not documentation. Upstream semantics
> may evolve; the canonical reference is the source package. When creating any custom primitive,
> re-check the upstream package index first — a new decorator may have landed since this snapshot.

| Primitive               | Purpose (one line)                                                                                                                                                                   | Source                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| `@Timezone()`           | Param decorator — extracts timezone from the request headers / context.                                                                                                              | `@aurorajs.dev/core-back` (`decorators`) |
| `@Auditing()`           | Param decorator — extracts auditing metadata (user id, timestamp, correlation id).                                                                                                   | `@aurorajs.dev/core-back` (`decorators`) |
| `@CurrentAccount()`     | Param decorator — extracts the authenticated account object from the request.                                                                                                        | `@aurorajs.dev/core-back` (`decorators`) |
| `@ContentLanguage()`    | Param decorator — extracts the content-language preference from the request.                                                                                                         | `@aurorajs.dev/core-back` (`decorators`) |
| `Permissions(...names)` | Metadata decorator — sets the `permissions` reflection key read by `AuthorizationPermissionsGuard`. Rarely used directly; prefer `@Auth(...)` composite which wires it consistently. | `@aurorajs.dev/core-back` (`decorators`) |

`@TenantPolicy` and `@TenantConstraint` do NOT belong in this table: they do not exist in the
upstream `@aurorajs.dev/core-back` release, only in this monorepo's own `packages/core-back` — see
the catalyst-authored table above and the "Tenant scoping" section below.

Everything not listed here that a catalyst resolver / controller uses (`@Args`, `@Body`,
`@Mutation`, `@Query`, `@Resolver`, `@Controller`, `@Post`, `@Get`, `@Put`, `@Delete`, …) is
standard NestJS and covered by the NestJS documentation. Do not duplicate NestJS docs here.

## Tenant scoping — `@TenantConstraint` and `@TenantPolicy`

Two method decorators in `packages/core-back/src/domain/decorators/` scope a generated module's
reads and writes to the authenticated caller's tenant list. This section states the contract a
consumer needs; the full behavioral contract (narrow-never-widen, the disjunction case, bulk-write
rejection, both column shapes) is the `tenant-scope-decorators` capability spec — read it there, it
is not restated here. That spec's path is state-dependent, so resolve it by which copy of this
skill you are reading:

- **This monorepo** — before the `add-tenant-scope-decorators` change archives, it lives at
  `openspec/changes/add-tenant-scope-decorators/specs/tenant-scope-decorators/spec.md`; after
  archive, the same capability moves to `openspec/specs/tenant-scope-decorators/spec.md`. If
  neither resolves, search `openspec/` for the `tenant-scope-decorators` capability.
- **A scaffolded project (`catalyst init`)** — this file is a packager-generated mirror
  (`scripts/packager/`) and ships with NO `openspec/` directory at all, so neither path above will
  EVER resolve there. **As of this writing, no PUBLISHED `@aurorajs.dev/core-back` release contains
  these decorators** — the scaffold's `package.json` pins `^2.3.0`
  (`packages/cli/src/templates/backend/application/package.json`), and the newest published version
  that range resolves to (`2.4.0`, verified via `npm pack @aurorajs.dev/core-back@2.4.0` and
  inspecting the tarball) ships no `tenant-policy.decorator.ts` / `tenant-constraint.decorator.ts`
  at all. A scaffolded project's `node_modules/@aurorajs.dev/core-back` is therefore NOT an
  authoritative source for this contract yet — pointing there leads nowhere. Until a future
  core-back release publishes the decorators, treat `@TenantConstraint`/`@TenantPolicy` as
  UNAVAILABLE in a scaffolded project and consult the monorepo source directly instead —
  `packages/core-back/src/domain/decorators/tenant-policy.decorator.ts` and
  `tenant-constraint.decorator.ts` — as the interim reference.

**Arguments.** Both decorators take the tenant property name, the column shape, and the positional
indices of the arguments they operate on. A generated module receives every one of these filled in
explicitly by the generator — never relying on the defaults below, which exist only for a
hand-written call site:

| Decorator            | Options                                                                          | Required / defaults (hand-written call site only) |
| --------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------- |
| `@TenantConstraint()` | `fieldSchema`, `queryStatementIndex`, `allowedRelations`, `aggregateFieldIndex`, `accountIndex`, `constraintIndex`, `targetProperty`, `isArray`, `nullable` | REQUIRED, no default: `fieldSchema`, `queryStatementIndex` (a `number`, or `null` when the signature has no query argument). Optional: `allowedRelations` (default `[]`: every relation rejected), `aggregateFieldIndex` (only `sum`/`max`/`min`). Defaults: `accountIndex: 0`, `constraintIndex: 2`, `targetProperty: 'tenantId'`, `isArray: false`, `nullable: false` — matches `main(account, queryStatement, constraint, meta)` |
| `@TenantPolicy()`     | `payloadIndex`, `accountIndex`, `targetProperty`, `isArray`, `requireProperty`    | `payloadIndex: 0`, `accountIndex: 1`, `targetProperty: 'tenantId'`, `isArray: false`, `requireProperty: true` — matches the payload-first `main(payload, account, meta?)`. `requireProperty: false` opts out of `TenantScopeMissingPropertyError` for a payload that omits the tenant property — the generator uses it on UPDATE (the row is already scoped by its existing tenant value), never on CREATE. |

The generator emits different indices where the signature differs — `sum`/`max`/`min` put `field`
at index 0, so their `@TenantConstraint(...)` carries `accountIndex: 1, queryStatementIndex: 2,
constraintIndex: 3, aggregateFieldIndex: 0`. `find-by-id` (`main(account, id, constraint)`), `update-by-id`
and `delete-by-id` have none (`queryStatementIndex: null`).

**Relation contract of `@TenantConstraint`.** Before composing the tenant predicate it classifies
the caller's query statement (`queryStatementIndex`), the client `constraint` (`constraintIndex`)
and, on `sum`/`max`/`min`, the aggregated `field` argument (`aggregateFieldIndex`) against
`fieldSchema`, and throws `TenantScopeQueryRejectedError` (400, `Errors.TenantScopeQueryRejected`,
`params.path` = the offending path in the caller's input, never a tenant id or stored value) on the
first violation. The wrapped method is never called; nothing is stripped.

- A scalar key is allowed. A relation is allowed only if its name is in `allowedRelations`, and
  then ONE hop: inside it only the target's own scalars work in `where`, `order` and `relations`.
- The rule covers a relation key in `where` (at any `and`/`or`/`not` depth), the `relations`
  block, a dotted `order`, a dotted `aggregation.fields[].field` / `groupBy`, the aggregated
  `field` argument and the `constraint`. An unknown key or a malformed statement is rejected too.
- A module that declares nothing rejects every relation. A relation reaches `allowedRelations`
  only from `relationship.traversableInTenantScope: true` in the YAML; the generator never infers
  it. A declared relation is NOT tenant-scoped at its target.
- A hand-written call site passes `fieldSchema` and `queryStatementIndex` itself; omitting either
  fails type-checking.

**The account is typed structurally.** Both decorators accept `{ dTenants: string[] }`
(`TenantScopedAccount`, exported from `packages/core-back/src/domain/decorators/tenant-scope-account.ts`),
never an IAM type. `packages/core-back` MUST NOT import IAM (HR-PORTS-001) — any object shaped like
`{ dTenants: string[] }` satisfies the decorator, whatever the concrete account class the consuming
backend actually passes (in this repo, `IamAccount` from `@api/graphql`).

**Both fail closed.**

- No principal at the declared `accountIndex` → an error naming the misconfiguration; the wrapped
  method is NEVER invoked. This is a bug in the emitted code, not a caller mistake.
- An account present with an EMPTY `dTenants` → NOT treated as "unrestricted". A read's predicate
  matches no row (`in: []` / `overlap: []`); a write is rejected the same as any out-of-scope
  payload.

**The enforcement boundary is the transport layer, not the persistence layer.** Both decorators
wrap a resolver/controller method — an internal caller that reaches the aggregate's application
service or repository by another route (a cross-BC port, a hand-written flow that skips the
generated endpoint) is **NOT** scoped by them. This is a deliberate design choice (design D6 of
`add-tenant-scope-decorators`): tenant scoping is caller-DEPENDENT authorization, and the
persistence layer has no caller to authorize. **Do not describe this mechanism as a persistence- or
database-level guarantee** — it is not one, and documentation that implies otherwise misleads the
next reader into trusting an internal call path these decorators never touch.

### Inventory — every `hasTenant: true` module in this repository

Measured directly against `blueprint/*/*.module.yaml` and, where generated, the module's own
`infrastructure/drizzle/*.schema.ts` — not recalled from memory.

One generated module runs with `hasTenant: true`:

| Bounded context          | Module            | Tenant property | Declared traversable relations (`allowedRelations`) | Generated decorators |
| ------------------------ | ----------------- | ---------------- | ----------------------------------------------------- | ----------------------- |
| `business-partner-portal` | `partner-contact` | `tenantId` (`uuid`, NOT NULL) | `tenant`, `businessPartner`, `account` (`blueprint/business-partner-portal/partner-contact.module.yaml`) | `@TenantConstraint` on every endpoint but create, `@TenantPolicy` on the writes, under `backend/src/@api/business-partner-portal/partner-contact/` |

`business-partner-portal/supplier-document` declares `hasTenant: false` but carries four
hand-placed `@TenantConstraint` decorators on its `-tenant` reads (`find-by-id` and `paginate`, REST
and GraphQL). They pass `fieldSchema` and `queryStatementIndex` and declare no `allowedRelations`;
the BC keeps one rule on top, `businessPartnerPortalAssertTenantReadStatement` (the internal
`notes` column cannot be filtered, sorted or aggregated).

Two more modules declare the flag but are not generated into the backend at all, so the decorators
never run for them either:

| Bounded context          | Module          | Tenant property | YAML type                          | Drizzle column                                              | Generated into backend? |
| ------------------------ | --------------- | ---------------- | ------------------------------------ | -------------------------------------------------------------- | -------------------------- |
| `message`                | `inbox`          | `tenantIds`     | `array` (`arrayOptions.type: id`), `nullable: true` | — (not generated)                                              | No — `backend/src/@app/message` does not exist |
| `message`                | `message`        | `tenantIds`     | `array` (`arrayOptions.type: id`), `nullable: true` | — (not generated)                                              | No — `backend/src/@app/message` does not exist |

**A tenant COLUMN and the `hasTenant` SWITCH are independent — do not conflate them.** Several
aggregates carry a tenant-shaped column while declaring `hasTenant: false`, so the generator emits
no `@TenantConstraint`/`@TenantPolicy` for them even though the column exists (`supplier-document`
is the one hand-decorated exception, above):

| Bounded context          | Module              | Tenant column                        | Generated into backend?                                                                                  |
| ------------------------ | -------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `reporting`              | `report`             | `tenantId`, nullable                   | Yes — `backend/src/@app/reporting/report/infrastructure/drizzle/reporting-drizzle-report.schema.ts:34` (`uuid('tenant_id')`, nullable) |
| `business-partner-portal` | `business-partner`   | `tenantId`, NOT NULL                   | Yes — `backend/src/@app/business-partner-portal/business-partner/infrastructure/drizzle/business-partner-portal-drizzle-business-partner.schema.ts:20` (`uuid('tenant_id').notNull()`) |
| `business-partner-portal` | `supplier-document`  | `tenantId`, NOT NULL                   | Yes — `backend/src/@app/business-partner-portal/supplier-document/infrastructure/drizzle/business-partner-portal-drizzle-supplier-document.schema.ts:26` (`uuid('tenant_id').notNull()`) |
| `business-partner-portal` | `partner-address`    | `tenantId`, NOT NULL                   | No — `backend/src/@app/business-partner-portal/partner-address` does not exist                              |

Except for `supplier-document`'s four hand-placed reads, a schema in this second table is not
scoped by these decorators — its column is plain data, filtered (if at all) by hand-written
application logic, not by the generator's tenant mechanism.
Flipping one of these to `hasTenant: true` requires its tenant property to resolve under the
generator's exact-name predicate (`tenantId` then `tenantIds` — see D8 of
`add-tenant-scope-decorators`), and regenerating the module.

## Dual REST/GraphQL Context Pattern (Catalyst-specific)

Catalyst exposes every module over both REST and GraphQL. A guard, interceptor, or param decorator
that reads the request MUST work in both contexts. NestJS's default behavior in `CanActivate` /
`NestInterceptor` / `createParamDecorator` assumes an HTTP execution context and returns the wrong
object (or throws) under GraphQL.

The fix is a single helper from `@aurorajs.dev/core-back`:

```typescript
Api.getRequestFromExecutionContext(context: ExecutionContext): Request
```

It inspects the context type and returns the correct request object for either REST or GraphQL.
Every catalyst guard overrides `getRequest()` to call it. The shape, abridged from
`backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.ts`
(read the file for the `none`-mode short-circuit in `canActivate`):

```typescript
@Injectable()
export class AuthenticationJwtGuard extends AuthGuard('jwt') {
  getRequest<Request>(context: ExecutionContext): Request {
    return Api.getRequestFromExecutionContext(context);
  }

  handleRequest<AccountResponse>(
    err: unknown,
    user: AccountResponse,
    info: unknown,
    context: ExecutionContext,
  ): AccountResponse {
    // Infrastructure failures surface as such, never as a 401.
    if (err && !(err instanceof InvalidTokenError)) throw err;
    if (err || !user) {
      // RFC 6750 §3: fixed body + WWW-Authenticate on HTTP. passport's `info.message` is never
      // echoed (it discloses internals such as the expected audience).
      if (context.getType() === 'http') {
        context.switchToHttp().getResponse().setHeader('WWW-Authenticate', 'Bearer error="invalid_token"');
      }
      throw new UnauthorizedException({
        statusCode: 401,
        error: 'invalid_token',
        error_description:
          err instanceof InvalidTokenError ? err.description : 'The access token is missing or invalid.',
      });
    }
    return user;
  }
}
```

The frontend recovers a session on `statusCode === 401 && error === 'invalid_token'`, never on the
message text.

`AuthorizationPermissionsGuard` follows the same pattern (see its path above). Any NEW custom guard
or interceptor in catalyst MUST include the override — otherwise the primitive silently works in one
API style and breaks in the other. This is the single most important rule in this skill.

## `dPermissions.all` Convention (Catalyst-specific)

Permission-aware guards in catalyst read the authenticated user's permissions from a pre-computed
array on the `IamAccount` entity:

```typescript
const accountPermissions = this.getRequest(context).user.dPermissions.all;
```

**Shape** — `dPermissions` is a jsonb field on IamAccount (`iam-account.field-schema.ts`:
`{ name: 'dPermissions', type: 'jsonb', nullable: false }`). Its Drizzle schema column
(`@app/iam/account/infrastructure/drizzle/iam-drizzle-account.schema.ts`) declares it as
`jsonb('d_permissions').notNull()` with no `.$type<T>()` narrowing, so Drizzle infers it as
`unknown`, not a concrete shape; at runtime the shape is `{ all: string[] }` where `.all` is the
flattened array of every permission string the account has.

**Why the `d` prefix** — stands for **denormalized**. The field caches permissions derived from the
account's roles so permission-aware guards can read it in O(1) without traversing relations at guard
time. How `dPermissions` is populated is an iam/account concern (sagas, role-change event handlers)
and out of scope for this skill.

**How guards consume it** — `AuthorizationPermissionsGuard` reads `user.dPermissions.all` and
compares against the required permissions via `Arr.intersects(required, user.dPermissions.all)` from
`@aurorajs.dev/core-back`. Any custom permission-aware primitive you write MUST follow the same
pattern. Do not traverse roles. Do not read a different field. Use `Arr.intersects` for the check —
it handles edge cases (empty arrays, non-array inputs) consistently.

## Anti-patterns

1. **Writing a pipe for field-level validation.** → Use `@ApplySchema({ schema, operation })` from
   `catalyst-field-schema`. The schema's `maxLength`, `nullable`, `enumOptions`, and `rules` already
   enforce what a pipe would re-implement. A pipe duplicates the check and drifts from the
   declarative contract.

2. **Writing an interceptor for audit logging.** → Use the upstream `@Auditing()` decorator on the
   resolver / controller parameter. It extracts user id, timestamp, and correlation id consistently;
   an interceptor has to reinvent that extraction and reconcile with
   `HandlerMeta.repositoryOptions.auditing`.

3. **Writing a guard for authentication / authorization.** → Use `@Auth('<pkg>.<mod>.<op>')`
   composite. It applies `Permissions(...)` metadata + both guards in the correct order. A
   hand-rolled guard skips the metadata hook and breaks permission checks silently.

4. **Writing a custom guard or interceptor WITHOUT overriding `getRequest()` via
   `Api.getRequestFromExecutionContext(context)`.** → The primitive silently works in only one API
   style. If it reads from the HTTP request, it fails on GraphQL queries; vice versa. Every catalyst
   guard / interceptor that touches the request MUST override.

5. **Hardcoding permission strings in `@UseGuards(...)` directly.** → Use `@Auth('<permission>')`
   composite so `Permissions(...)` metadata + both guards are wired consistently. Manually wiring
   `@UseGuards(AuthenticationJwtGuard, AuthorizationPermissionsGuard)` + `Permissions(...)`
   separately is noise that drifts across files.

6. **Re-documenting upstream decorators inside this skill's references.** → The upstream catalog
   above is a SNAPSHOT with source pointers, not inline documentation. Upstream semantics may
   evolve; re-documenting creates drift. When a new upstream decorator is worth knowing about, add a
   ROW to the catalog — do not copy its implementation notes.

## Naming Conventions

| Primitive type             | File name pattern       | Placement                                                                              |
| -------------------------- | ----------------------- | -------------------------------------------------------------------------------------- |
| Guard                      | `<name>.guard.ts`       | `@app/<bc>/<mod>/guards/` (module-specific) or `@aurora/guards/` (cross-cutting, rare) |
| Interceptor                | `<name>.interceptor.ts` | `@app/<bc>/<mod>/interceptors/` or `@aurora/interceptors/`                             |
| Pipe                       | `<name>.pipe.ts`        | `@app/<bc>/<mod>/pipes/` or `@aurora/pipes/`                                           |
| Exception filter           | `<name>.filter.ts`      | `@aurora/filters/` (exception filters are typically cross-cutting)                     |
| Custom composite decorator | `<name>.decorator.ts`   | `@aurora/decorators/` (cross-cutting — see `@Auth`)                                    |
| Custom param decorator     | `<name>.decorator.ts`   | `@aurora/decorators/` (cross-cutting) or module-specific as needed                     |

The dot-type suffix is the NestJS convention and aligns with how `catalyst-review-module` audits
naming coherence.

## Cross-references

- **`catalyst-handler-composer`** — where `@Auth`, `@Timezone`, `@Auditing` land (on resolvers and
  controllers). Handler-composer references this skill back; the two are complementary.
- **`catalyst-field-schema`** — the destination for any "pipe for field validation" redirection. If
  the task is about a field's `maxLength`, `nullable`, `enumOptions`, or `rules`, go there.
- **`catalyst-project-structure`** — where new primitive files go physically (`@aurora/decorators/`
  for cross-cutting composites, `@app/<bc>/<mod>/guards/` for module-scoped guards, etc.).
- **`catalyst-backend-testing`** — testing guards and interceptors including the dual-context
  pattern: test doubles MUST fake both `'http'` and `'graphql'` execution context types to exercise
  the `Api.getRequestFromExecutionContext()` override in both branches. Covers `TestingModule`
  setup, mocking request shape, and the e2e supertest + seeded `dPermissions.all` pattern for
  `@Auth`-protected endpoint tests.
