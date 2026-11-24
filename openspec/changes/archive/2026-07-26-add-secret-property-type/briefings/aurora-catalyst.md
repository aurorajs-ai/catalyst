# Briefing — `aurora-catalyst`: consumer phase 2 (YAML + regen + guards)

Repo: `/Users/carlos/Projects/aurora/aurora-catalyst`. Runs AFTER core-back's handler exists and the CLI `dist/` is rebuilt (tasks §7). Solution-mode edits here — do NOT propose generator changes; the CLI already covers `secret`.

## 1. Schema edit — `blueprint/iam/user.aurora.yaml`

Change `type: varchar` → `type: secret` on exactly two properties (leave `maxLength`, `nullable`, `description` untouched):

- `twoFactorAuthenticationSecret` (currently L76–81, `maxLength: 32`, `nullable: true`).
- `rememberToken` (currently L82–91, `maxLength: 255`, `nullable: true`).

Do NOT touch `password` (stays `type: password`) or any other field.

## 2. Regenerate `iam/user`

Use the freshly built CLI `dist/`. Verify WHICH `catalyst` binary the checkout resolves — if unsure, invoke `node <aurora-catalyst-cli-path>/bin/run.js generate ...` directly rather than the linked `catalyst`.

```
catalyst generate back  module --name=iam/user --force
catalyst generate front module --name=iam/user --force
```

Review the `.origin` files the run produces (`catalyst origin list` / `diff`).

## 3. Verify the generated diff

- **Backend field-schema** `backend/src/@app/iam/user/domain/iam-user.field-schema.ts`: the two entries (currently L74–84) now read `type: 'secret'` instead of `type: 'varchar'`. `maxLength` unchanged (32 / 255).
- **Drizzle schema** `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.schema.ts`: diff against `HEAD` → **expect NO change** (secret emits the same `varchar` column; no DB migration — design D8).
- **Frontend fragment** `frontend/src/app/domains/admin/apps/iam/user/data-access/user.graphql.ts`: the regenerated `IamUserFields` fragment now OMITS `twoFactorAuthenticationSecret` and `rememberToken` (they were manually present at L56–57 today). The `// SECURITY password` trim (L58–59) is still the ONLY remaining manual divergence for this file — password stays a manual trim (it's `type: password`, not `secret`). Accept the regen; if any `.origin` re-adds the two secret fields, reject it.
- Confirm zero other consumers reference those two frontend fields (already verified: cero referencias) — nothing else to update.

## 4. Regression guard (REQUIRED) — field-schema pin spec

Add a spec mirroring `backend/src/@app/o-auth/application/domain/o-auth-application.field-schema.spec.ts` (which pins the OAuth `secret` field as `type: 'password'`). New file next to the user field-schema:

- Assert `IamUserFieldSchema.find(f => f.name === 'twoFactorAuthenticationSecret').type === 'secret'`.
- Assert `IamUserFieldSchema.find(f => f.name === 'rememberToken').type === 'secret'`.
- **Decorator-at-import gotcha:** the field-schema file imports `@app/iam/account` (for the `account` relation's lazy `target`), whose barrel transitively loads `@ApplySchema`-wrapped handlers that fire at class-definition time OUTSIDE any `TestingModule` and blow up. Mock it out exactly as the o-auth spec mocks `@app/o-auth/client`:
  ```ts
  jest.mock('@app/iam/account', () => ({ IamAccountFieldSchema: [] }));
  ```
- Purpose: a future edit that regresses either field back to `varchar` fails loudly instead of silently re-opening the leak (BR-IAM-USER-001).

## 5. e2e (OPTIONAL) — `backend/test/acceptance/iam/`

Per `catalyst-backend-testing`: a supertest e2e asserting `iamGetUsers` and `iamFindUserById` return `null`/absent for both fields under a valid `iam.user.get` grant. Seed `dPermissions.all` for the `@Auth`-protected endpoint. Keep it in `test/acceptance/iam/` (never loose in `test/`).

## 6. Smoke verification

- Boot the backend; run a real `iamGetUsers` (GraphQL) → both fields come back `undefined`.
- `pnpm --filter aurora-back test` green (includes the new pin spec).
- Frontend `pnpm --filter aurora-front build` and `graphql:types` green (the fragment no longer selects the removed fields).

## 7. Business rule (post-archive)

After this change is archived, run `/business-rules:promote` in this repo to crystallize **BR-IAM-USER-001** ("campos sensibles del user enmascarados en lectura; solo lectura cruda server-side vía repositorio"; mask-only analogue of BR-OAUTH-APPLICATION-001). It will create `blueprint/iam/business-rules/user.md` (only `account.md` exists today).
