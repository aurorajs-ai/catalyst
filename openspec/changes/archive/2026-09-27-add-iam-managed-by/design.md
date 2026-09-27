## Context

See proposal.md (Why) and the delta specs for the required behavior. Current state that shapes the approach:

- The portal writes IAM through two supplier-territory write ports, `IIamAccountProvisioner` and `IIamTenantWriter` (`backend/src/@bridges/iam/{account,tenant}/`). Their adapters call the SAME `@app/iam` handlers the IAM REST controllers and GraphQL resolvers call (`IamCreate/Update…ById/Delete…ById` for account and tenant). The only other IAM-side writer of accounts, the token-issuance recompute in `iam-account-loader.adapter.ts`, calls `IamUpdateAccountByIdService` directly and never reaches a handler.
- `HandlerMeta` (`packages/core-back/src/domain/types/aurora.types.ts`) carries `meta?: Record<string, unknown>`. Every IAM controller/resolver builds `HandlerMeta` server-side as `{ timezone, repositoryOptions: { auditing } }`; none sets `meta` (measured in `iam-update-account-by-id.controller.ts`).
- `readOnly: true` on a YAML property already implements "never supplied by a client, written server-side": it removes the key from every create/update input and DTO and from the generated form, `sanitizeRecord` rejects it with `400` on any operation, and the generator emits `<module>.payload-types.ts` with the key as an optional member so a handler can assign it before calling the service (the BR-IAM-ACCOUNT-003 mechanism). `iam/tenant` has no `readOnly` property today, so it has no payload-types file yet.
- The bulk account update already solves "one offender aborts the whole batch" robustly: the verdict comes from `IamCountAccountService` (compiles WHERE only, so no caller pagination can hide a row), then a separate `limit: 1` read with the caller's windowing keys stripped describes the offender (`iam-update-accounts.handler.ts`). `iam/tenant` declares `count` in `excludedOperations`, so it has no count service.
- `account.columns.ts` and `account-detail.component.ts` are hand-written overrides (in `excludedFiles`); `tenant.columns.ts`, both `*-list-actions-cell.component.ts` and the tenant list/dialog are generated and hand-edited.

## Goals / Non-Goals

**Goals:**
- One field, one invariant, enforced in the layer every writer shares (the `@app` handler).
- The IAM transports can never claim a managing identity.
- The portal owns and passes its own identity; IAM code never names the portal.

**Non-Goals:**
- Authenticating in-process code. `meta.managedBy` protects against the transport channel, not against server code that calls a handler directly.
- Protecting `IamUser`, the tenant-account pivot, the role-account pivot, or `iam/role`. Adding or removing a role link on a managed account leaves no orphan, so the role-account write handlers stay unguarded.
- A generic "managed records" framework feature in `packages/core-back` or the generator. The guard is IAM business logic.

## Decisions

### D1 — One nullable `managedBy` varchar(64), declared `readOnly: true`
Both YAMLs gain `managedBy` (`type: varchar`, `maxLength: 64`, `nullable: true`, `readOnly: true`, no `defaultValue`, no index), placed before `createdAt`, with a description that states the invariant (null = IAM-managed; a value = only that module updates/deletes). The value is a bounded-context name, so 64 fits the byte-optimized scale. No index: the column is read on single rows already fetched by id, and in the bulk verdict together with the caller's own filter.

`readOnly` is the existing mechanism that says "not client-writable" (see Context); nothing new is invented and there is no open question left on this point. `createOnly` does not fit: it lets the CLIENT supply the value at creation, and here the client never supplies it. `readOnly` + `nullable: true` is safe: a row with no declared identity simply stays `null`.

Rejected: `isChild` boolean + `parentName` varchar — two fields allow contradictory states, the boolean is derivable as `managedBy IS NOT NULL`, and "child/parent" collides with the tenant hierarchy (`parentId`) and `hasAddChildTenants`. Rejected name `origin` — it says where a row came from, not who governs it.

### D2 — New convention: `HandlerMeta.meta.managedBy` is the caller's managing identity (owner consent recorded in T-201)
This is the first protected-record write guard in the repo and the first semantic key in `HandlerMeta.meta`. Contract for future readers:

- **What belongs in it:** a stable string naming the module that owns the rows being written — in practice the owning bounded-context name (`business-partner-portal`). It is set ONLY by server-side code that writes on behalf of that module: a `@bridges/<supplier-bc>/…/adapters/*.adapter.ts` that receives it explicitly from its consumer.
- **What does not belong in it:** anything derived from the request (headers, body, arguments, JWT claims); user or permission identity (that is `@Auth` / `dPermissions` / `currentAccount`); tenant scope (`dTenants`); any value a REST controller or GraphQL resolver computes. A transport NEVER sets `meta.managedBy`.
- **How it is read:** only through one shared IAM function that narrows `unknown` to `string | undefined` (a type check, no cast — HR-ACL-001). Handlers never read `handlerMeta.meta.managedBy` inline.
- **Where the next reader finds this:** the JSDoc of the shared guard function (canonical statement), the JSDoc of both write ports, a pointer in `backend/.claude/skills/catalyst-handler-composer/references/update-handler.md` (section "`HandlerMeta` flow"), and the two business rules promoted after archive.

### D3 — Guard inside the 8 `@app` handlers (option B), through shared functions in `@app/iam/shared/functions/`
One file `iam-managed-by.function.ts` (plus its spec) exports:
- `iamCallerManagedBy(handlerMeta)` → `string | undefined`.
- `iamAssertManagedRecordWritable(record, handlerMeta)` → throws `ConflictException` (`409`, translation `iam.error.managedRecordLocked`, placeholder `managedBy`) when `record.managedBy != null && record.managedBy !== iamCallerManagedBy(handlerMeta)`.
- `iamForeignManagedWhere(handlerMeta)` → the WHERE clause matching offenders: `{ managedBy: { isNull: false } }` when the caller declares nothing, otherwise `{ and: [{ managedBy: { isNull: false } }, { managedBy: { ne: <caller> } }] }`.
- `iamStripWindowingKeys(statement)` — extracted from `iam-update-accounts.handler.ts` (existing code, now needed by the tenant handlers too).

By-id handlers (`IamUpdateAccountByIdHandler`, `IamDeleteAccountByIdHandler`, `IamUpdateTenantByIdHandler`, `IamDeleteTenantByIdHandler`) call `iamAssertManagedRecordWritable` right after the existing find/`NotFoundException` and BEFORE every other guard and write, so a managed record never reaches the type-immutability (BR-IAM-ACCOUNT-002) or tenant-scope (BR-IAM-ACCOUNT-004) checks. Each handler cites the new rule with `@rule` once promoted.

Rejected A — guard in `@api` controllers/resolvers: 16 entry points to keep in sync, and a business rule in the transport layer. Rejected C — portal calls IAM services under the handler: it would bypass every handler rule (uniqueness, type immutability, `dPermissions`/`dTenants` recompute, child-tenant expansion, role/tenant escalation guards).

### D4 — Bulk update/delete: WHERE-only verdict, whole operation fails
Offender filter = the caller's `queryStatement.where` AND `iamForeignManagedWhere(handlerMeta)`. The check runs first in `IamUpdateAccountsHandler`, `IamDeleteAccountsHandler`, `IamUpdateTenantsHandler`, `IamDeleteTenantsHandler`, before any read or write. On an offender: `ConflictException` `409`, translation `iam.error.managedRecordLockedBulk` (placeholders `id`, `managedBy`); nothing is written. No silent narrowing of the filter (golden rule "no safety net over a visible problem").

- **Account:** verdict with `IamCountAccountService` (already injected in the bulk update; injected into the bulk delete), then the `limit: 1` describe read with `iamStripWindowingKeys(constraint)` — the existing type-immutability pattern.
- **Tenant:** `count` is excluded, so the verdict IS the handler-owned bounded read `getService.main({ where: offenderWhere, limit: 1 }, iamStripWindowingKeys(constraint))`. Stripping `limit`/`offset`/`order`/`aggregation` from `constraint` leaves the handler's own `limit: 1` as the only window and no offset, so caller pagination cannot hide an offender; `where` is kept because the write honors it too. Rejected: removing `count` from tenant `excludedOperations` — it would publish new REST/GraphQL count endpoints and permissions only to serve an internal guard.

### D5 — `managedBy` is written only at single-record create, from the caller identity
`IamCreateAccountHandler` adds `managedBy: iamCallerManagedBy(handlerMeta) ?? null` to its existing `enrichedPayload` (`IamCreateAccountPayload`). `IamCreateTenantHandler` builds an `IamCreateTenantPayload` (from the newly generated `iam-tenant.payload-types.ts`) with the same assignment and passes it to the service. The write services carry no sanitizing decorator, so the server-side value is persisted while a client value was already rejected by `@ApplySchema` before `main()` (same path as BR-IAM-ACCOUNT-003). Update handlers never assign it. `IamCreateTenantsHandler` (create-many, IAM API only) is untouched: its rows stay `null`.

### D6 — The portal owns its identity and passes it through the ports
Every method of `IIamAccountProvisioner` (`provision`, `syncAccount`, `deprovision`) and `IIamTenantWriter` (`create`, `update`, `deleteById`) gains a REQUIRED trailing parameter `managedBy: string`. The adapters forward it as `handlerMeta.meta = { managedBy }` to every handler they call (including `IamDeleteUserByIdHandler`, where it is inert). The literal lives in the portal: a constant `BPP_MANAGED_BY = 'business-partner-portal'` beside the other BPP constants in `business-partner-portal-iam-provisioning.service.ts` (its only consumer), passed on all six call sites. No default value: a caller that forgets the argument fails to compile at the change that broke it. Complies with HR-BRIDGES-002 (wiring stays in `@bridges/`) and HR-BARRELS-002 (contracts in `ports`, adapters in their sub-barrel).

Rejected: the constant inside `@bridges/iam` adapters — IAM would hardcode a consumer's identity. Rejected: an optional parameter with a default — a silent net that turns a forgotten identity into a runtime `409` far from its cause.

### D7 — Frontend: show origin, offer View instead of Edit/Delete, lock the detail read-only
- Owner-approved extension: a managed row must still be viewable — the detail was previously only reachable through Edit, so hiding Edit made a managed record unreachable from the UI. Both action cells now offer a single **View** action for a managed row (in place of Edit and Delete) that opens the SAME detail surface, in read-only mode; the surface's lock is derived from the loaded record's `managedBy`, not from how it was opened.
- Tenant: the regenerated `tenant.columns.ts` carries the `managedBy` column (reconciled from `.origin`). `tenant-list-actions-cell.component.ts` gains `isManaged = computed(() => row.managedBy != null)`; a managed row's menu offers View (reusing the same `onRequestEdit` callback the Edit action uses, since View opens the identical dialog), never Edit or Delete. `tenant-form.component.ts` gains a `locked` input wired to `disabled()` on every field of its Signal Forms schema (not `readonly()` — silently dropped on non-native controls), and the dialog in `tenant-list.component.ts` shows the same "managed by <module>" notice and hides Save when the dialog's loaded record is managed; in that same state its Cancel button reads the global `Back` key instead of `Cancel`.
- Account: `account.columns.ts` (hand-written) gains the `managedBy` column by hand. `account-list-actions-cell.component.ts` offers View (reusing `onRequestEdit`, same route) instead of Edit/Delete for managed rows; Impersonate keeps its own independent gating (`canImpersonate`), unaffected by `managedBy`. `account-form.component.ts` gains the same `locked` input/`disabled()` wiring as the tenant form. `account-detail.component.ts` in edit mode with a non-null `managedBy` shows the "managed by <module>" notice, renders no Save button, disables every form field, and titles itself (and its breadcrumb) with `View` instead of `Edit`; its Cancel button reads the global `Back` key instead of `Cancel` in that same state.
- The list/detail GraphQL field sets include `managedBy`. New label keys `iam.account.ManagedBy` / `iam.tenant.ManagedBy` and the notice text (`ManagedNoticeTitle`/`ManagedNoticeDescription`, both scopes) in `frontend/public/i18n/iam/{en,es}.json`; the global `View` key already exists. The backend error keys live in `backend/src/i18n/{en,es}/iam.json`.
- The UI is convenience; the handler guard is the rule (same split as BR-IAM-ACCOUNT-002).

### D8 — Regeneration and migration
`pnpm cli:build`, then `catalyst generate back module --name=iam/account --force` and `--name=iam/tenant --force`, then the same for `front`. Regenerating `iam/account` is mostly drift: for each `.origin`, restore the file to HEAD and hand-apply only the `managedBy` hunks (HR-CODEGEN-001); revert the BC-scope files (`iam.seed.ts`, `iam.navigation.ts`, `iam-icons.providers.ts`) unless a hunk is proven to belong here. Then `pnpm db:generate --name add-iam-managed-by` (one migration adding `managed_by` to `iam_account` and `iam_tenant`), review the SQL, and `pnpm db:check`.

### D9 — Test strategy (TDD, hand-written logic only)
Runner: `pnpm --filter aurora-back test src/@app/iam/` for the IAM handlers and shared function; `pnpm --filter aurora-back test src/@bridges/iam/ src/@app/business-partner-portal/shared/` for adapters and the portal service; `pnpm --filter aurora-back test:e2e test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts` for the end-to-end scenario; frontend `npx ng test --include='src/app/domains/admin/apps/iam/account/**/*.spec.ts' --watch=false` from `frontend/`. Every guard test must fail if the comparison is inverted or removed: cover null record, same identity, different identity, no declared identity, and for bulk the `constraint: { limit: 0 }` / large `offset` cases. New `.spec.ts` files sit beside the four delete handlers and the tenant create handler where none exists. Generated scaffolding (DTOs, schemas, field schemas, columns) is not TDD'd.

## Risks / Trade-offs

- [Any server-side code can declare any identity] → Accepted by design (Non-Goals). The identity is set only in `@bridges` adapters; security review verifies no transport forwards request data into `meta`.
- [A future windowing key in the Query DSL would escape `iamStripWindowingKeys` on the tenant path] → The strip list lives in one shared function, next to its spec; a new key is added there once.
- [`.origin` drift adopted by accident during the regen] → Restore-to-HEAD + hand-apply only `managedBy` hunks; the fresh-context review compares the diff against HEAD.
- [The portal's delete of its own tenant now needs the identity on every call path] → The required port parameter makes a missing identity a compile error, and the existing BPP e2e scenarios (create, rename, cascade delete) run against a real database.

## Migration Plan

Additive, nullable column on two tables; no backfill (nothing deployed). Deploy applies the drizzle-kit migration at boot as usual. Rollback: revert the change and drop `managed_by` with a follow-up migration; no data depends on it outside this feature.
