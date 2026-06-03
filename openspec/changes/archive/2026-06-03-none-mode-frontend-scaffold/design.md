## Context

The frontend is published to `aurora-catalyst-cli` as two layers: a baseline **application scaffold**
(everything except the IAM/o-auth bounded contexts) and installable **BC packages** (`iam`, `o-auth`).
`scripts/packager/frontend/application.mjs` produces the scaffold by copying `frontend/` minus the BC
directories, then rewriting the wiring files (routes, navigation, environments) via `ts-morph` to drop
the references to the now-absent BCs. The catalyst dev repo always has IAM + o-auth present, so the
scaffold's dangling references are invisible there — they only surface in a clean install (`aurora-hub`).

Two regressions accumulated since the scaffold stripper was last aligned:

1. **Apollo 4.2 type drift.** `apollo.factory.ts` (in `@aurora`) sets `errorPolicy` on
   `DefaultOptions.watchQuery` / `.query`. `@apollo/client` is declared `^4.0.1`; the catalyst lockfile
   pins `4.1.9`, but a fresh install resolves `4.2.0`. 4.2.0 shipped *declared default options for type
   safety*: `errorPolicy` / `returnPartialData` for default options are now gated behind the
   `ApolloClient.DeclareDefaultOptions` augmentation. Without declaring them, their type collapses to an
   optional error-message literal, so a plain `'ignore'` / `'all'` is rejected (`string` not assignable
   to `undefined`).

2. **Incomplete scaffold stripping.** As frontend features landed (the `add-iam-me-account`
   `CurrentAccountService` adapter, per-BC icon providers, o-auth navigation), new BC references were
   added to three wiring files but the packager's strip steps were never extended:
   - `navigation-data.ts` — `cleanAdminNavigation` is called with the iam entry only; `oAuthNavigation`
     (import + spread) survives.
   - `nav-main.ts` — no strip step exists; `iamIcons` / `oAuthIcons` (imports + `provideIcons` spreads)
     survive.
   - `aurora.provider.ts` — no strip step exists; `CurrentAccountIamAdapter` (import + `{ provide:
     CurrentAccountService, useClass: CurrentAccountIamAdapter }`) survives, and the
     `provideAuthenticatedInitializer(() => inject(CurrentAccountService).load())` line depends on a
     `CurrentAccountService` provider being present.

This change is the frontend mirror of `none-mode-anonymous-account-loader` (backend), which added a
scaffold-only anonymous `ACCOUNT_LOADER` so `AuthenticationModule` boots without IAM.

## Goals / Non-Goals

**Goals:**

- A clean scaffold (no IAM, no o-auth) **compiles** against the resolved Apollo version.
- A clean scaffold **boots**: `CurrentAccountService` is provided by a framework default so the
  authenticated initializer resolves; the shell shows an anonymous identity.
- The packager produces a scaffold with **zero dangling BC references** across `navigation-data.ts`,
  `nav-main.ts`, and `aurora.provider.ts`.
- Source and fresh installs build against the **same Apollo types** (lockfile aligned).

**Non-Goals:**

- Re-injecting frontend IAM wiring when IAM is installed onto a clean scaffold. Navigation + icons are
  already re-injected by the codegen; the `CurrentAccountService` provider swap (anonymous →
  `CurrentAccountIamAdapter`) in `aurora.provider.ts` is NOT handled by today's iam installer and is a
  documented follow-up (separate change).
- Touching the backend none-mode wiring (already shipped).
- Changing the IAM-coupled `CurrentAccountIamAdapter` behaviour or the `iamMeAccount` query.

## Decisions

### D1 — Adopt the Apollo 4.2 declared-default-options API (not pin to 4.1.x)

Add a single module augmentation in `@aurora` declaring the default options the factory actually sets:

```ts
import { ErrorPolicy } from '@apollo/client';

declare module '@apollo/client' {
  namespace ApolloClient.DeclareDefaultOptions {
    interface WatchQuery {
      errorPolicy: ErrorPolicy;
    }
    interface Query {
      errorPolicy: ErrorPolicy;
    }
  }
}
```

(`returnPartialData` is declared only if the factory sets it; the factory currently sets only
`fetchPolicy` + `errorPolicy`, and `fetchPolicy` is not gated.) The exact augmentation path will be
verified against the resolved `@apollo/client` typings during apply — Apollo's `DeclareDefaultOptions`
is re-exported through the `ApolloClient` namespace, so the augmentation target may need adjustment.

Bump the catalyst frontend `package.json` to `@apollo/client@^4.2.0` (resolves `4.2.0`) and
`apollo-angular@^14.0.0` so the dev repo and fresh installs share the same Apollo major. The packager's
`editPackageJson` copies `frontend/package.json` into the scaffold, so this single bump propagates to
every generated app. Verified compatibility: `apollo-angular@14` peer deps are identical to `@13`
(`@angular/core ^19||^20||^21`, `@apollo/client ^4.0.1`); catalyst runs Angular `21.2.x`, so no peer
conflict.

**Why over pinning to `~4.1.9`:** pinning is a band-aid — the disease is a loose range with no shipped
lock, so the next install would drift to the next type change. Adopting the 4.2 API is the
forward-compatible, framework-correct fix and is the pattern Apollo prescribes. Trade-off: the
augmentation couples the code to 4.2+ (it does not type-check on 4.1.x), which is acceptable once the
dependencies are bumped. **Why bump `apollo-angular` to 14 in the same change:** it is the current
release aligned with `@apollo/client@4.2`; keeping the Apollo transport one major behind invites the
same drift problem in reverse. The 13→14 bump is the user's explicit scope decision.

### D2 — Framework-default anonymous `CurrentAccountService` adapter in `@aurora`

Add `AnonymousCurrentAccountAdapter` implementing the existing `CurrentAccountService` port (abstract
class in `@aurora` exposing `displayName: Signal<string>`, `email: Signal<string>`, `load(): void`).
It returns an anonymous/blank identity and a no-op `load()`, with zero `@app`/`@api`/BC coupling —
imports only `@angular/core` and the port. This is the exact analogue of the backend
`AnonymousAccountLoaderAdapter`.

**Why:** the scaffold's `provideAuthenticatedInitializer(() => inject(CurrentAccountService).load())`
must resolve a provider at boot. Removing the IAM adapter without a replacement would leave a
`NullInjectorError` (compiles, crashes at runtime when the authenticated initializer fires — and
none-mode does establish an anonymous session). A framework default keeps the scaffold self-sufficient
and the shell honest (anonymous identity, not a fabricated one). **Alternative considered:** strip the
provider AND the initializer line entirely. Rejected — it loses the "load account on auth" wiring from
the scaffold, diverging from the backend's "provide a default" approach and complicating the eventual
IAM-install swap.

### D3 — The default is wired by the packager (scaffold-only), never in source

The catalyst SOURCE `aurora.provider.ts` keeps wiring `CurrentAccountIamAdapter` (the dev repo has IAM).
The packager's new step rewrites the published scaffold's `aurora.provider.ts`: remove the IAM import +
provider, add the import for `AnonymousCurrentAccountAdapter` (from `@aurora`) and the provider
`{ provide: CurrentAccountService, useClass: AnonymousCurrentAccountAdapter }`.

**Why:** identical reasoning to the backend change — registering the anonymous default in source would,
in a full IAM install, create two providers for `CurrentAccountService`; the scaffold (no IAM) and the
full repo (IAM) placements must never coexist. Scaffold-only wiring keeps both worlds correct.

### D4 — Complete the packager strip steps symmetrically

In `scripts/packager/frontend/application.mjs`:

- Extend the `cleanAdminNavigation([...])` call to include
  `{ importPath: './bounded-contexts/o-auth', spreadName: 'oAuthNavigation' }` (the function already
  supports a list; only the call site is missing the entry).
- Add a `cleanNavMainIcons` step that removes the `iamIcons` / `oAuthIcons` imports from `nav-main.ts`
  and their `...iamIcons` / `...oAuthIcons` spread entries inside the `provideIcons({...})` object
  literal in the component `providers` array.
- Add a `cleanAuroraProvider` step that removes the `CurrentAccountIamAdapter` import + its provider
  object from `aurora.provider.ts` and inserts the anonymous default import + provider (D3). Reuse the
  existing `code-writer.mjs` AST helpers; add a new helper only if removing an object element from an
  array-of-providers by a property value is not already covered.

**Why:** mirrors the existing `cleanAppRoutes` / `cleanAdminNavigation` / `cleanEnvironments` pipeline
and the backend `clean*` family. Each new wiring reference in a scaffold file needs a symmetric strip
step or the clean install breaks — that invariant is the real lesson here.

### D5 — Verify by republish + regenerate

After the packager change, republish the application template to
`../aurora-catalyst-cli/src/templates/frontend/application` (the packager's `copyToCLI` does this) and
regenerate `aurora-hub`. Acceptance: `aurora-hub` frontend builds with no TS errors and boots with an
anonymous account in the sidebar.

## Risks / Trade-offs

- **[Apollo augmentation path is version-sensitive]** → the `DeclareDefaultOptions` namespace is
  re-exported through `ApolloClient`; the augmentation target string may differ from the naive guess.
  Mitigation: verify against the installed `.d.ts` during apply and confirm with a clean type-check; the
  TDD step asserts `apollo.factory.ts` compiles.
- **[IAM-install regression for the account display]** → stripping the IAM adapter means a clean
  scaffold that later installs IAM will keep showing the anonymous account until the provider swap is
  added to the iam installer. Mitigation: documented as an explicit out-of-scope follow-up; navigation +
  icons are unaffected (codegen re-injects them). This change does not make `catalyst install iam` worse
  than today in the dev repo (which never strips), only on the clean-scaffold→install path, which is not
  yet exercised.
- **[Apollo bump side effects]** → moving catalyst to `@apollo/client@^4.2.0` could surface other 4.2
  type changes beyond `errorPolicy`, and `apollo-angular` 13→14 is a **major** bump that may carry
  breaking API changes (e.g. `provideApollo`, `Apollo`/`Query`/`Mutation` services, link wiring) that
  affect `apollo.factory.ts` / `aurora.provider.ts`. Mitigation: run the catalyst frontend
  type-check + build after the bump and fix breakages within this change; review the apollo-angular 14
  changelog before apply if the build surfaces API removals.
- **[Packager AST fragility]** → `nav-main.ts` keeps icons inside a `provideIcons({...})` call nested in
  a component `providers` array; removing spreads there is more involved than the flat-array cases.
  Mitigation: target the `ObjectLiteralExpression` argument of the `provideIcons` call specifically;
  cover with a packager-level assertion that the published `nav-main.ts` has no `bounded-contexts` import.

## Migration Plan

1. Add the Apollo augmentation in `@aurora` + align the lockfile; confirm catalyst frontend builds.
2. Add `AnonymousCurrentAccountAdapter` in `@aurora`.
3. Extend `application.mjs` strip/wire steps (D4) + any `code-writer.mjs` helper.
4. Republish the application template to the CLI; regenerate `aurora-hub`; verify build + boot.
5. Rollback: revert the packager + `@aurora` commits and restore the previous lockfile pin; the CLI
   template republish is regenerable, so rollback is a re-run of the previous packager.

## Open Questions

- Exact `@apollo/client` augmentation target for `DeclareDefaultOptions` under 4.2.0 (resolve during
  apply against the installed typings).
- Whether `returnPartialData` must also be declared — depends on whether any `@aurora` default options
  set it; the current factory does not.
