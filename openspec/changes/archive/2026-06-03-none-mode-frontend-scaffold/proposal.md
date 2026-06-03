## Why

A clean `catalyst new` install — no IAM, no o-auth bounded context — must compile and boot, by
design (the same none-mode contract the backend half already honours). Today the published frontend
scaffold does neither: it fails to compile with two unrelated breakages. First, a dependency drift —
`@apollo/client` is declared `^4.0.1`, so a fresh install resolves `4.2.0` (catalyst's lockfile pins
`4.1.9`); 4.2.0 introduced *declared default options for type safety*, gating `errorPolicy` /
`returnPartialData` behind an `ApolloClient.DeclareDefaultOptions` augmentation, so the existing
`apollo.factory.ts` defaults no longer type-check (`Type 'string' is not assignable to type
'undefined'`). Second, the frontend packager strips the IAM/o-auth bounded-context directories from
the scaffold but leaves dangling references to them in three wiring files, so the scaffold imports
modules that were never copied.

This is the frontend counterpart of the backend `none-mode-anonymous-account-loader` change: the
backend already wires a scaffold-only anonymous `ACCOUNT_LOADER`; the frontend needs the symmetric
treatment so the no-IAM scaffold builds and boots standalone.

## What Changes

- **Bump the catalyst frontend Apollo dependencies and adopt the 4.2 declared-default-options API.**
  Update `@apollo/client` to `^4.2.0` (resolves `4.2.0`) and `apollo-angular` to `^14.0.0` in the
  catalyst frontend `package.json` (the packager copies it into the scaffold, so source, scaffold and
  fresh installs build against the same types). Add a single framework-level module augmentation under
  `@aurora` declaring `errorPolicy` (and `returnPartialData` if a default sets it) for `watchQuery` /
  `query` defaults, so `apollo.factory.ts` type-checks under 4.2.x. **BREAKING** at the type level for
  any consumer that set default options without the augmentation (mitigated: the augmentation ships in
  `@aurora`); `apollo-angular` 13→14 is a major bump (peer deps unchanged) whose API changes, if any,
  are caught by the catalyst frontend build.
- **Add a framework-default `CurrentAccountService` adapter in `@aurora`** (mirror of the backend
  `AnonymousAccountLoaderAdapter`): returns an anonymous account (blank/anonymous signals, no-op
  `load()`), with zero `@app`/`@api`/BC coupling. It exists so the no-IAM scaffold can provide
  `CurrentAccountService` and the `provideAuthenticatedInitializer(() => inject(CurrentAccountService)
  .load())` wiring resolves at boot.
- **Complete the frontend packager's scaffold-stripping** in `scripts/packager/frontend/application.mjs`
  so the published scaffold has no dangling BC references:
  - extend `cleanAdminNavigation` to also remove the o-auth navigation import + spread from
    `navigation-data.ts` (today it only removes iam);
  - add a step that removes the per-BC icon imports + `provideIcons` spreads (`iamIcons`, `oAuthIcons`)
    from `nav-main.ts`;
  - add a step that removes the `CurrentAccountIamAdapter` import + provider from `aurora.provider.ts`
    and wires the framework-default anonymous adapter in its place (scaffold-only, sibling of the
    backend packager's `cleanAuthenticationModule`).
- **Republish** the frontend application template to `aurora-catalyst-cli` and **regenerate**
  `aurora-hub` to verify the clean scaffold compiles and boots.

## Capabilities

### New Capabilities

- `frontend-clean-scaffold-boot`: A clean frontend scaffold (no IAM, no o-auth) compiles under the
  pinned Apollo Client version and boots in none-mode, carrying no dangling bounded-context imports
  and resolving `CurrentAccountService` via a framework-default anonymous adapter.

### Modified Capabilities

- `frontend-current-user-display`: refines the current-account display so that, in the absence of an
  IAM bounded context, the shell resolves `CurrentAccountService` from a framework-default anonymous
  adapter (blank/anonymous identity) instead of the IAM-coupled adapter — the display degrades
  gracefully rather than failing to inject.

## Business rules affected

None.

## Harness rules applicable

- **HR-PORTS-001** — COMPLY (`blocking`). The new `AnonymousCurrentAccountAdapter` is a framework
  default implementing the `CurrentAccountService` port that already lives in `@aurora`; it imports
  only `@angular/core` + the port and has zero `@app`/`@api`/BC coupling. The Apollo augmentation is a
  pure framework type declaration in `@aurora`. No `@aurora → app` inversion is introduced.
- **HR-CODEGEN-001** — COMPLY (`blocking`). The cross-layer dependency in the scaffold's
  `aurora.provider.ts` (a `CurrentAccountService` implementation) is resolved by the prescribed
  port + adapter pattern (a framework default in `@aurora`), not by editing a generated file in
  parallel or spinning up a shadow module. The packager rewrites the scaffold's wiring files at
  publish time via ts-morph; it does not hand-edit `@aurora-catalyst-generated` output to dodge a port.
- **HR-MODES-001** — COMPLY (`informational`). The work is Framework-mode: the anonymous default is
  extracted into `@aurora` for reuse by every clean install, not inlined into app code.

## Impact

- **New file**: `frontend/src/@aurora/modules/authentication/.../anonymous-current-account.adapter.ts`
  (framework-default `CurrentAccountService`).
- **New/modified**: a module augmentation for `@apollo/client` declared default options under
  `frontend/src/@aurora/modules/graphql/` (alongside `apollo.factory.ts`).
- **Modified**: `scripts/packager/frontend/application.mjs` (extend `cleanAdminNavigation`; new
  `nav-main.ts` and `aurora.provider.ts` scaffold-strip + anonymous-wire steps); possibly
  `scripts/packager/lib/code-writer.mjs` if a new AST helper is needed.
- **Dependency**: catalyst frontend bumped to `@apollo/client@^4.2.0` (resolves `4.2.0`) and
  `apollo-angular@^14.0.0` (major 13→14; peer deps unchanged: Angular `^19||^20||^21`, `@apollo/client
  ^4.0.1` — Angular here is `21.2.x`). Propagates to the scaffold via the packager's `editPackageJson`.
- **Published scaffold** (consumer apps from `catalyst new`): compiles and boots clean with no IAM /
  o-auth; the shell shows an anonymous account until a real IAM BC is installed.
- **Out of scope** (follow-up): re-injecting the frontend IAM wiring when IAM is later installed onto
  a clean scaffold. Navigation and per-BC icons are already re-injected by the codegen
  (`registerBcAggregatorInNavMain` / `code-writer`); the `CurrentAccountService` provider swap
  (anonymous → `CurrentAccountIamAdapter`) in `aurora.provider.ts` is NOT performed by today's iam
  package installer (`installers/iam.ts` only patches backend) and must be addressed by a separate
  change before `catalyst install iam` restores the IAM-backed account display.
