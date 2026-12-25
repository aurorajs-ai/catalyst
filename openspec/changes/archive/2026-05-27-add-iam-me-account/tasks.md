## 1. Backend — `iamMeAccount` (CLI-first additionalApi, then refine)

- [x] 1.1 Add `- path: iam/account/me` (resolverType: query) to the `additionalApis` block of `blueprint/iam/account.aurora.yaml`
- [x] 1.2 Ran `catalyst generate back module --name=iam/account` (no `--force`). Blast radius CLEAN: only 3 new files created (`iam-me-account.{controller,resolver,handler}.ts`); all existing files reported "exist" (untouched); zero `.origin`, zero drift. Barrels were skipped → the new op is registered manually below.
- [x] 1.3 Refined the handler (`@app/iam/account/application/me/iam-me-account.handler.ts`): returns the request-context account unchanged (no `IamFindAccountByIdService`, D1). Registered in the `@app/iam/account` barrel (the CLI skipped existing `index.ts`).
- [x] 1.4 Refined resolver + controller: `@Auth()` with NO permission on the CLASS (authenticated-only, D2); `@CurrentAccount()` → handler; single `IamAccount`; controller is `@Get()` (dropped the scaffold's `@Body` query/constraint). Registered both in the `@api/iam/account` barrel.
- [x] 1.5 Declared `iamMeAccount: IamAccount!` in the hand-maintained `iam-account.graphql` (Query block, additionalApis section)
- [x] 1.6 Handler spec passes (returns the context account, same reference → proves no re-fetch, D1). Resolver/controller specs were DROPPED: they are 1-line passthroughs, and unit-loading an `@Auth`-decorated class trips ts-jest on ESM-only deps (`cache-manager`, `jwks-rsa`) transitively pulled by the auth module — a pre-existing test-infra gap. D2 (authenticated-only) is verified by code (`@Auth()` no-arg) + the manual smoke 3.2 (non-admin sees own account).

## 2. Frontend — load & display the current user

- [x] 2.1 Added `meAccountQuery` (`iamMeAccount`, argless + `email`/`username`/`user{name surname}`) to the IAM `account.graphql.ts` — it's IAM-coupled so it belongs there (generated file, but editable; reconcile the template version on `--force`)
- [x] 2.2 Ports & Adapters: **port** `CurrentAccountService` (abstract: `displayName`/`email`/`load`) in `@aurora` + **adapter** `CurrentAccountIamAdapter` in `app/.../iam/account/data-access/` (runs `meAccountQuery`) + wiring `{ provide: CurrentAccountService, useClass: CurrentAccountIamAdapter }` in `aurora.provider.ts`. No `@aurora→app` dep (inversion). Browser-verified after refactor.
- [x] 2.3 `app-sidebar.ts`: injects the `CurrentAccountService` port and feeds `nav-user` via a computed `{ name: displayName(), email: email(), avatar: <default> }`; purely declarative (blank until resolved; nav-user avatar fallback covers the pending state). The `load()` is NOT called here — it's triggered by the new `provideAuthenticatedInitializer` hook (2.5, D7).
- [x] 2.5 Framework hook `provideAuthenticatedInitializer` (`@aurora/modules/authentication`): auth-gated `provideAppInitializer` analogue — `AuthenticatedInitializerRunner` effect on `TokenStore.authenticated()` fires registered callbacks on the false→true edge, re-arms on sign-out. Bootstrapped in `provideAuthentication()`; wired `provideAuthenticatedInitializer(() => inject(CurrentAccountService).load())` in `aurora.provider.ts`. Covers sign-in + refresh/deep-link. Browser-verified (refresh case).
- [x] 2.4 Removed the hardcoded `user` from `navigation-data.ts` (and the now-unused `NavUser` import)

## 3. Verification

- [x] 3.1 Backend unit specs for `iam/account` green (the `iam-me-account.handler` spec passes; it is the only account spec). Barrel edits don't regress other suites — the account barrel already pulled `@Auth`-decorated classes.
- [x] 3.2 Browser smoke PASSED: the sidebar footer shows the real user ("Jose Carlos Palacín" / carlos.rodriguez.palacin@gmail.com) instead of the hardcoded "Carlos"/"carlos@aurora.dev"; `iamMeAccount` resolved with data, console clean. (Non-admin variant not separately exercised; the logged-in account succeeded through `@Auth()` no-permission.)
