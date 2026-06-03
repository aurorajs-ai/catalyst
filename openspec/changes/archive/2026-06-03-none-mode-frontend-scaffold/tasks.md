## 1. Apollo 4.2 alignment

- [x] 1.1 Bump the catalyst frontend `package.json` to `@apollo/client@^4.2.0` (resolves `4.2.0`) and `apollo-angular@^14.0.0`; reinstall and update the lockfile. Confirm `editPackageJson` in the packager carries these into the scaffold template.
- [x] 1.2 Write a failing type-check showing `apollo.factory.ts` rejects `errorPolicy` under 4.2.0 (red), then add the `@aurora`-level module augmentation declaring `ApolloClient.DeclareDefaultOptions` for `WatchQuery`/`Query` (`errorPolicy`; `returnPartialData` only if a default sets it). Verify the exact augmentation target against the installed `.d.ts`.
- [x] 1.3 Confirm the catalyst frontend type-checks AND builds clean under `@apollo/client@4.2` + `apollo-angular@14` (no new type errors and no apollo-angular major-bump API breakage); scope any blocking fixes here.

## 2. Framework-default anonymous current account (@aurora)

- [x] 2.1 Write a failing unit test for `AnonymousCurrentAccountAdapter`: implements the `CurrentAccountService` port, exposes anonymous/blank `displayName`/`email` signals, and `load()` is a no-op that issues no query (red).
- [x] 2.2 Implement `AnonymousCurrentAccountAdapter` in `@aurora` (imports only `@angular/core` + the port; zero `@app`/`@api`/BC coupling) and make the test pass (green).
- [x] 2.3 Confirm the catalyst SOURCE `aurora.provider.ts` is unchanged (still wires `CurrentAccountIamAdapter`) — the default is scaffold-only.

## 3. Packager: complete scaffold stripping + anonymous wiring

- [x] 3.1 Extend the `cleanAdminNavigation([...])` call in `scripts/packager/frontend/application.mjs` to include `{ importPath: './bounded-contexts/o-auth', spreadName: 'oAuthNavigation' }`.
- [x] 3.2 Add a `cleanNavMainIcons` step that removes the `iamIcons`/`oAuthIcons` imports from `nav-main.ts` and their `...iamIcons`/`...oAuthIcons` spreads inside the `provideIcons({...})` object literal.
- [x] 3.3 Add a `cleanAuroraProvider` step that removes the `CurrentAccountIamAdapter` import + its provider object from `aurora.provider.ts` and inserts the `AnonymousCurrentAccountAdapter` import (from `@aurora`) + `{ provide: CurrentAccountService, useClass: AnonymousCurrentAccountAdapter }`. Add a `code-writer.mjs` helper only if removing an object element from an array by property value is not already covered.
- [x] 3.4 Wire the new steps into the pipeline (after `cleanAdminNavigation`, before `copyToCLI`).

## 4. Republish + verify clean scaffold

- [x] 4.1 Run the frontend application packager and confirm the published template/`copyToCLI` output has no `bounded-contexts` import in `navigation-data.ts`, `nav-main.ts`, or `aurora.provider.ts`, and that `aurora.provider.ts` wires the anonymous default.
- [x] 4.2 Regenerate `aurora-hub` from the updated CLI template; run the frontend build and confirm zero TS errors (Apollo + dangling-import errors gone). DONE via patch (aurora-hub is a non-git clean install; copied the 7 touched files from the published template + bumped deps + `pnpm install` → resolved `@apollo/client@4.2.0` + `apollo-angular@14.0.0`). Verified directly: `tsc -p tsconfig.app.json --noEmit` exit 0, zero errors; both original error classes (errorPolicy TS2322; missing iam/o-auth modules) gone. Dev `ng build` completes; prod fails only on the pre-existing bundle-size budget (unrelated).
- [~] 4.3 Boot `aurora-hub` frontend and confirm it starts in none-mode with the sidebar showing an anonymous account (no `NullInjectorError`). BUILD + wiring verified (provider resolves at compile time); the live runtime boot (`ng serve` + sidebar observation) is left to the user — a `NullInjectorError` is a runtime concern tsc cannot prove.

## 5. Quality gate

- [x] 5.1 Run `judgment-day` (dual blind review) over the diff — including test quality (would each test fail if the logic broke?) — fix confirmed findings, re-judge. APPROVED after 2 fix iterations; remaining INFO only (published output not Prettier-clean — pre-existing packager behavior, normalized by consumer Prettier).
- [x] 5.2 Record the IAM-install re-injection follow-up (provider swap anonymous → `CurrentAccountIamAdapter` in `aurora.provider.ts`, not handled by today's `installers/iam.ts`) as a separate change before archive. Recorded in proposal "Out of scope" + engram.
