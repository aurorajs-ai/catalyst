---
id: doc-4
title: T-21 ledger 3 - iam and o-auth
type: specification
created_date: '2026-09-13 14:55'
updated_date: '2026-09-13 14:55'
---
# T-21 phase 3 — `iam` and `o-auth` (backend scope)

Branch `task/T-21` (worktree `.claude/worktrees/T-21`). CLI: worktree binary `node packages/cli/bin/run.js`
(`dist` from `0b83f06c8`). Every regen: `generate back module --name=<bc>/<module> --force --noGraphQLTypes --no-review`.
Order agreed with the coordinators: iam → o-auth → hub → production-planning → BPP. Scope agreement unchanged
(inventory 10, regenerate 8, `support`/`whatsapp` N/A, `partner-address`/`legal-entity` not fabricated). No AC ticked.
Decisions carried over: pivot permissions appended to `<bc>.seed.ts` are KEEP/rejected (phase-2 ledger §3);
`row_id` identity only with DB evidence; equivalent hunks adopted after per-hunk evaluation.

Baseline = tree at `c2d3a8886`: tests 255/2241; drizzle pin 37/37; `tsc` EXIT 0 (6586 files); `graphql:types` EXIT 0,
`graphql.ts` unchanged; `hr:lint-barrels` EXIT 2 with 46 pre-existing findings (NOT green, pending at the end); `app.e2e` 1/1.
Diff direction: `-` current, `+` template proposal.

## 1. `iam` (7 modules; pivots `permission-role`, `role-account`, `tenant-account` emitted by their owners)

Artifacts: `/tmp/t21-iam/` — `logs/`, `diffs/` (as evaluated), `summary.txt` (hunks, +, -, file), `final-diffs/`,
`prettier/`, `seed-patch.diff`, snapshot `snap/blueprint-iam`. `blueprint/iam/*.aurora.yaml`: no comment lines.

### 1.1 Step coverage

| Module | EXIT | `.origin` | shared patches | `generated.` | partial |
| --- | --- | --- | --- | --- | --- |
| account | 0 | 41 | 1 (`iam.seed.ts`) | yes | none |
| bounded-context | 0 | 7 | 0 | yes | none |
| permission | 0 | 16 | 1 (`iam.seed.ts`) | yes | none |
| role | 0 | 129 | 0 | yes | none |
| tag | 0 | 15 | 0 | yes | none |
| tenant | 0 | 21 | 0 | yes | none |
| user | 0 | 7 | 0 | yes | none |

236 writes → 214 unique files (prediction 215). Writes without `.origin`:
- `backend/src/@app/iam/iam.seed.ts`: appends `iam.permissionRole.*`, `iam.roleAccount.*`, `iam.tenantAccount.*`
  (18 names, 6 actions each). KEEP/rejected (`git checkout`), per the agreed pivot-permission decision; recurs every regen.
  Seed at HEAD: 43 names, 0 duplicates.
- `blueprint/iam/.locks/back/role.lock.json` (125 integrities: role, permission-role, role-account files and `iam.seeder.ts`)
  and `tag.lock.json` (15). Same entry sets (163 / 41). ADOPT: the lock records the current template output.

### 1.2 Identical and whitespace-only proposals

115 proposals are byte-identical to the current file (`find /tmp/t21-iam/diffs -empty`; e.g.
`@app/iam/tag/application/create/iam-create-tag.handler.ts`: disk sha1 `07f326d…` = new lock integrity, HEAD lock had `5ad77aa…`).
Nothing to adopt; rejected. With the adopted role/tag locks they stop recurring.

8 proposals differ only by one blank line after `const dataToUpdate = Obj.diffAtomic(payload, <entity>);` in
`@app/iam/{bounded-context,permission,permission-role,role,role-account,tenant,tenant-account,user}/application/update/iam-update-*-by-id.handler.ts`.
First pass: rejected. Correction after the fresh review (it measured 115 + 8, not 123 identical): whitespace is equivalent,
so the blank line was removed by hand in the 8 files (ADOPT, same decision as `reporting-update-report-by-id.handler.ts`).
A further regen pass confirmed they no longer produce proposals.

### 1.3 ADOPT — whole file (47 files, `catalyst origin accept <file>` after every hunk was evaluated)

| Group | Files | Hunks | Evidence of equivalence |
| --- | --- | --- | --- |
| `return await this.repository.X(…)` → `const v = await …; return v;` | 36 find/find-by-id/get/paginate services of account, bounded-context, permission, permission-role, role, role-account, tenant, tenant-account, user | 1-2 each | scripted check: exactly one removed line, first added line = removed line with `return` → `const v =`, second = `return v;` (36/36) |
| barrel arrays moved to the end, identical content | `@app/iam/{bounded-context,permission-role,role-account,role,tenant-account,tenant}/index.ts` | 2 each | removed-line multiset = added-line multiset (0 non-move lines) |
| array order of `IamCountAccountController`/`Resolver` | `@api/iam/account/index.ts` | 4 | controllers use distinct `@Controller` prefixes (`iam/account/count`, `…/find`, `…/find/:id`, …), so registration order has no routing effect; resolver order irrelevant |
| Prettier line breaking | `@api/iam/{permission,role,tenant}/graphql/*.graphql` | 1-3 | `prettier --stdin-filepath` output of the current file is byte-identical to the proposal |
| import specifier order | `@api/iam/permission-role/controllers/iam-paginate-permissions-roles.controller.ts` | 1 | same (Prettier organize-imports) |

### 1.4 Mixed files (equivalent part applied, then `reject`)

| File | Hunk / part | Decision | Justification |
| --- | --- | --- | --- |
| `@api/iam/account/graphql/iam-account.graphql` | `hasAddChildTenants` removed from create/update inputs | KEEP | transient flag consumed by the create/update orchestration handlers (tenant tree expansion) |
| same | `iamMeAccount: IamAccount!` → `iamMeAccount(query, constraint): [IamAccount]!` | KEEP | public contract; `me` returns the principal |
| same | `iamCheckUnique{Username,Email}Account(value, avoid…): Boolean!` → generic `[IamAccount]!` | KEEP | public contract used by the account form |
| same | line breaking of `iamCheckPasswordMeAccount`, `iamUpdateAccountById` | ADOPT | Prettier output (proposal minus KEEP parts) |
| `@api/iam/role-account/graphql/iam-role-account.graphql` | removes field descriptions | KEEP | documentation content, not formatting |
| same | line breaking of find/find-by-id/paginate | ADOPT | Prettier output |
| `@app/iam/{bounded-context,role,tenant}/infrastructure/drizzle/*.schema.ts` | `.generatedByDefaultAsIdentity()` on `row_id` | KEEP | read-only DB: `iam_bounded_context`, `iam_role`, `iam_tenant` `is_identity=NO`, default `nextval(…)`; baseline migration `bigint NOT NULL` |
| same | unique-index array split over lines | ADOPT | Prettier output |
| `@app/iam/permission/index.ts` | drops `IamGetPermissionsWithoutRoleHandler` import/export/registration | KEEP | hand-written handler with its own spec (`iam-get-permissions-without-role.handler.spec.ts`), registered in the module; no transport consumer found — removing the registration is a functional change outside the sweep |
| same | arrays moved to the end | ADOPT | identical content |
| `@app/iam/user/index.ts` | drops `IamCreateUserService`, `IamCreateUsersService`, `IamFindUserByUsernamePasswordService` (`#region customizations`), `IamCountUserHandler`, `IamCreateUserHandler` | KEEP | used by `iam.module.ts`, `iam-bootstrap.seeder.ts` and `@bridges/iam/user/adapters/iam-credential-verifier.adapter.ts` (password credential verification) |
| same | arrays moved to the end | ADOPT | identical content |
| `@app/iam/account/index.ts` | drops `IamCreateAccountsService`, `IamCountAccountHandler`, `IamPaginateWithTenantConstraintAccountsHandler`; shortens the drizzle-kit import-order comment | KEEP | hand-written registrations; tooling constraint comment (arrays were already at the end) |

### 1.5 KEEP — whole file (rejected after evaluating every hunk)

| File(s) | Content | Justification |
| --- | --- | --- |
| `@app/iam/{account,permission,role,tenant}/infrastructure/drizzle/*.repository.ts` | adds `throw error` in pivot-link catch blocks (2-4 hunks) | changes error semantics (swallowed → propagated); not equivalent |
| `@app/iam/{account,permission,user}/infrastructure/drizzle/*.schema.ts` | identity on `row_id` only | `is_identity=NO` for `iam_account`, `iam_permission`, `iam_user`; baseline `bigint NOT NULL` |
| `@app/iam/tenant/domain/iam-tenant.field-schema.ts` | adds `import { IamTenantFieldSchema } from '@app/iam/tenant/domain'` | self-import: the file declares `IamTenantFieldSchema` (line 12) and references itself for the parent relation (line 29); the import conflicts with the local declaration and cycles through its own barrel. Generator observation (self-relation not excluded in field-schema imports); KEEP works, recurs |
| `@api/iam/role-account/dto/*.dto.ts` (4) | curated descriptions → `roleId [input here api field description]` placeholders | documentation content |
| `@api/iam/tenant-account/dto/*.dto.ts` (4), `@api/iam/tenant-account/graphql/iam-tenant-account.graphql` | hand-edited descriptions → YAML text | documentation content; a wording change belongs in the YAML, not in a drift sweep |
| `@app/iam/account/application/iam-account.payload-types.ts` | comment reverted to an older statement | the current comment states the real usage (handlers assign server-computed values) |
| `@api/iam/account/dto/iam-{create,update}-account*.dto.ts` | removes `hasAddChildTenants` | same as the SDL input |
| `@api/iam/account/{controllers,resolvers}/iam-create-account.*`, `…/iam-update-account-by-id.*` | removes `@CurrentAccount()` forwarding to the handler | the handlers use the principal (tenant scoping, audit); security surface |
| `@api/iam/account/{controllers,resolvers}/iam-me-account.*` | `@Auth()` → `@Auth('iam.account.get')`, principal → generic query | `me` must work for any authenticated account; security surface |
| `@api/iam/account/{controllers,resolvers}/iam-check-unique-{email,username}-account.*` | `(value, avoid…) → Boolean` → generic query returning accounts | public contract; the proposal would expose account rows |
| `@app/iam/account/application/check-unique-{email,username}/*.handler.ts` | implementation → scaffold | business logic |
| `@app/iam/account/application/me/iam-me-account.handler.ts` | returns principal → scaffold | business logic |
| `@app/iam/account/application/create/iam-create-account.handler.ts` | 181 lines (user creation, tenant expansion, types) → scaffold | business logic (`@rule BR-IAM-ACCOUNT-003` derived columns read-only, cited in both handlers) |
| `@app/iam/account/application/update/iam-update-account-by-id.handler.ts` | 183 lines → scaffold | same |
| `@app/iam/account/application/update/iam-update-accounts.handler.ts` | removes `stripWindowingKeys` + count guard | data integrity: bulk update must not honour client windowing keys |

### 1.6 Idempotence

Second pass over the 7 modules: EXIT 0, no partial emission; seed patch recurred (18 names) and was reverted; tracked diff
byte-identical before/after (`cmp`); 52 recurring proposals = 44 rejected files with content hunks + the 8 whitespace-only update-by-id
handlers; 0 recurring among the 47 adopted files. Third pass after adopting the 8 blank-line hunks: EXIT 0, no partial emission,
seed patch reverted again, tracked diff unchanged apart from those 8 lines, 44 recurring = exactly the rejected content-hunk files.
All rejected; 0 `.origin` on disk. `prettier --check` on changed files: pass; `tsc` EXIT 0; `jest src/@app/iam src/@api/iam` re-run below.

### 1.7 Verification against baseline

| Check | Baseline (`c2d3a8886`) | `iam` tree |
| --- | --- | --- |
| `pnpm --filter aurora-back test` | 255 / 2241 | 255 / 2241 |
| `aurora-drizzle-schema.spec.ts` | 37/37 | 37/37 |
| `tsc --noEmit` | EXIT 0, 6586 files | EXIT 0, 6586 files |
| `graphql:types` (0 `.origin`) | EXIT 0, `graphql.ts` unchanged | EXIT 0, `graphql.ts` unchanged |
| `hr:lint-barrels` | EXIT 2, 46 findings | EXIT 2, identical 46 findings — NOT green |
| `prettier --check` on 54 changed backend files | — | pass |
| `app.e2e` | 1/1 | 1/1 |

Changed files: 64 (47 accepted, 5 Prettier-applied mixed files, 2 barrels with moved arrays, 8 update-by-id handlers with one blank line removed, 2 locks). No `@Auth`,
`@CurrentAccount`, guard, tenant constraint, permission or secret line changed.
- `npx jest src/@app/iam src/@api/iam` after the blank-line adoption: 10 suites / 87 tests passed. Fresh-context review (read-only, opus): no defects, no security-relevant change; its only finding (115 + 8 instead of 123 identical) is corrected above.

## 2. `o-auth` (7 modules; pivot `application-client` emitted by its owner)

Artifacts: `/tmp/t21-oauth/` — `logs/`, `diffs/`, `summary.txt` (hunks, `+` lines incl. header, `-` lines incl. header, file),
`final-diffs/`, `prettier/`, `seed-patch.diff`, `accept-list.txt`, snapshot `snap/blueprint-o-auth`. YAML: no comment lines.
Note: a first loop passed the module list as one `--name` value (zsh word splitting); the CLI rejected it with EXIT 1
before writing anything (`git status` empty). The run was repeated with an explicit list.

### 2.1 Step coverage

| Module | EXIT | `.origin` | shared patches | `generated.` | partial |
| --- | --- | --- | --- | --- | --- |
| access-token | 0 | 5 | 0 | yes | none |
| application | 0 | 17 | 1 (`o-auth.seed.ts`) | yes | none |
| authorization-code | 0 | 10 | 0 | yes | none |
| client | 0 | 17 | 0 | yes | none |
| credential | 0 | 5 | 0 | yes | none |
| refresh-token | 0 | 3 | 0 | yes | none |
| scope | 0 | 31 | 0 | yes | none |

88 writes → 74 unique files (prediction 77; the 3 without `.origin` are `AVOID_OVERWRITING_FILES`). Writes without `.origin`:
- `backend/src/@app/o-auth/o-auth.seed.ts`: appends `oAuth.applicationClient.{access,get,create,update,upsert,delete}`. KEEP/rejected
  (agreed pivot-permission decision); recurs every regen.
- `blueprint/o-auth/.locks/back/scope.lock.json`: 31 integrities (`@app/o-auth/scope`, `@api/o-auth/scope`, `@api/o-auth/o-auth.seeder.ts`),
  42 entries before and after. ADOPT (lock records template output).

22 proposals are byte-identical (0 hunks): rejected, nothing to adopt; they do not recur.

### 2.2 ADOPT — whole file (35 files, `accept` after every hunk was evaluated)

| Group | Files | Evidence |
| --- | --- | --- |
| return shape | 20 find/find-by-id/get/paginate services of application, application-client, authorization-code, client, scope | scripted check 20/20 (same rule as iam) |
| blank line after `Obj.diffAtomic(...)` | `@app/o-auth/{application,application-client,authorization-code,scope}/application/update/o-auth-update-*-by-id.handler.ts` | only hunk is one removed blank line |
| barrel arrays moved to the end | `@app/o-auth/{application,application-client,authorization-code,client,credential,scope}/index.ts` | removed-line multiset = added-line multiset |
| array position of `OAuthCountAccessTokenController`/`Resolver` | `@api/o-auth/access-token/index.ts` | distinct `@Controller` prefixes (`o-auth/access-token/count`, `…/find`, `…/delete`, `o-auth/access-tokens/…`) |
| Prettier line breaking | `@api/o-auth/{access-token,authorization-code,client,scope}/graphql/*.graphql` | Prettier output of the current file = proposal |

### 2.3 Mixed files (equivalent part applied, then `reject`)

| File | Part | Decision | Justification |
| --- | --- | --- | --- |
| `@api/o-auth/application/graphql/o-auth-application.graphql` | `secret` field description text | KEEP | current text documents the bcrypt/one-time exposure contract (BR-HUB-APP-003 context); documentation content |
| same | line breaking | ADOPT | Prettier output |
| `@app/o-auth/{application,scope}/infrastructure/drizzle/*.schema.ts` | identity on `row_id` | KEEP | `o_auth_application`, `o_auth_scope` `is_identity=NO`, default `nextval(…)` |
| same | unique-index array split | ADOPT | Prettier output |
| `@api/o-auth/o-auth.seeder.ts` | removes `keyValues` import, `TOOLS_KEY_VALUE_SEEDER` injection and the impersonation deny-list key seeding | KEEP | security configuration seeded at boot (`o-auth.seed.ts:317` `IMPERSONATION_PRIVILEGE_DENYLIST_KEY`), value never overwritten |
| same | `conflictTarget` before `conflictUpdateFields` (x2) | ADOPT | equivalent object literal |
| `@app/o-auth/client/application/update/o-auth-update-client-by-id.handler.ts` | removes `#region customizations` that forces `scopeOptions` into `dataToUpdate` | KEEP | functional customization of the update delta |
| same | blank line after `Obj.diffAtomic` | ADOPT | whitespace |
| `@app/o-auth/access-token/index.ts` | drops `OAuthCreateAccessTokenService`, `OAuthCountAccessTokenHandler`, `OAuthCreateAccessTokenHandler` | KEEP | used by the token issuance flows (`flows/application/create-token/services/o-auth-create-token-*.service.ts`) |
| same | arrays moved to the end; `OAuthCountAccessTokenService` position in the services array | ADOPT | identical content / provider order |
| `@app/o-auth/refresh-token/index.ts` | drops `OAuthCreateRefreshTokenService` | KEEP | used by `o-auth-create-token-refresh.service.ts` |
| same | arrays moved to the end | ADOPT | identical content |

### 2.4 KEEP — whole file (rejected after evaluating every hunk)

| File | Content | Justification |
| --- | --- | --- |
| `@app/o-auth/authorization-code/infrastructure/drizzle/o-auth-drizzle-authorization-code.repository.ts` | removes `consumeCode(id)` (conditional `UPDATE … WHERE is_used = false`) and its `and, eq` import | BR-OAUTH-AUTHCODE-001: single-use authorization code; security surface |
| `@app/o-auth/{application,client}/infrastructure/drizzle/*.repository.ts` | adds `throw error` in pivot-link catch blocks | error semantics change; not equivalent |
| `@app/o-auth/credential/infrastructure/drizzle/o-auth-drizzle-credential.repository.ts` | removes the write-once audit-log comment; adds `OAuthUpdateCredentialByIdInput`/`OAuthUpdateCredentialsInput` generics | credential rows are a write-once log with no update surface (mask-oauth-token-columns) |
| `@app/o-auth/credential/application/create/o-auth-create-credential.service.ts` | `import { type OAuthCreateCredentialInput }` → value import | changes the emitted JS import (type-only elision); not strictly equivalent |
| `@app/o-auth/{access-token,authorization-code,client,credential,refresh-token}/infrastructure/drizzle/*.schema.ts` | identity on `row_id` only | all `o_auth_*` tables `is_identity=NO`; baseline `bigint NOT NULL` |

### 2.5 Idempotence

Second pass over the 7 modules: EXIT 0, no partial emission; seed patch recurred (6 names) and was reverted; tracked diff byte-identical
before/after (`cmp`); 17 recurring proposals = exactly the rejected files with content hunks (74 − 35 adopted − 22 identical);
0 recurring among adopted or identical files. All rejected; 0 `.origin` on disk.

### 2.6 Verification against baseline

| Check | Baseline (`91484533b`, iam) | `o-auth` tree |
| --- | --- | --- |
| `pnpm --filter aurora-back test` | 255 / 2241 | 255 / 2241 |
| `aurora-drizzle-schema.spec.ts` | 37/37 | 37/37 |
| `tsc --noEmit` | EXIT 0, 6586 files | EXIT 0, 6586 files |
| `graphql:types` (0 `.origin`) | EXIT 0, `graphql.ts` unchanged | EXIT 0, `graphql.ts` unchanged |
| `hr:lint-barrels` | EXIT 2, 46 findings | EXIT 2, identical 46 findings — NOT green |
| `prettier --check` on changed backend files | — | pass |
| `app.e2e` | 1/1 | 1/1 |

Changed files: 43 (35 accepted, 3 Prettier-applied mixed files, client update handler, seeder key order, 2 barrels, scope lock).
No `@Auth`, `@CurrentAccount`, guard, token/secret handling, impersonation, permission or seed line changed.

## 3. Generator observations (not implemented; no substantive generator change needed for T-21)

- Field-schema imports do not exclude a self-relation: `iam-tenant.field-schema.ts` would import `IamTenantFieldSchema` from its own
  domain barrel (conflict with the local declaration). KEEP handles it; the proposal recurs.
- Pivot seed permissions are appended although the project seeds none for pivots (reporting, iam, o-auth). Decision KEEP recorded.

Fresh-context review (read-only, opus): no defects, no security-relevant change, conformity confirmed for all checked claims.
