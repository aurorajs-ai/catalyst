## Context

`backend-authentication` already mandates `none` as the default `OAUTH_STRATEGY` ("a clean install boots without a configured provider") and defines `IAccountLoader` as a cross-BC port whose adapter lives in the IAM supplier. The two requirements collide in the one configuration the source repo never exercises: a clean scaffold with **no IAM**. There, `LocalProviderAdapter` is still instantiated at boot — it is a plain provider of `AuthenticationModule` *and* it is in the `inject: []` of `authenticationStrategyProvider` — and its constructor declares `@Inject(ACCOUNT_LOADER)` as a hard dependency. NestJS resolves every constructor parameter eagerly at module init, before any request, so the `none`-mode guard short-circuit (which uses `createAnonymousAccount()`) never gets a chance to matter. Result: `Nest can't resolve ... Symbol(ACCOUNT_LOADER) ... in AuthenticationModule`.

The fix must satisfy the no-IAM scaffold without weakening the IAM-present full install, under HR-MODGRAPH-001 (`AuthenticationModule` is a leaf) and HR-PORTS-001 (no app-coupled code in `@aurora`).

## Goals / Non-Goals

**Goals:**
- A clean `catalyst new` backend boots under `OAUTH_STRATEGY=none` (and unset) with no IAM bounded context.
- The fix is the framework's existing "disabled adapter" idiom (`AuthenticationDisabledAdapterGuard`, `AuditingRunnerDisabledImplementationService`), keeping the `IAccountLoader` contract non-nullable.
- Zero behavior change for full installs and JWT modes (`aurora-hub`, `local-provider`): the IAM bridge keeps providing `ACCOUNT_LOADER`.

**Non-Goals:**
- `CREDENTIAL_VERIFIER` (not injected by `LocalProviderAdapter`; only `o-auth` consumes it; absent from a clean scaffold).
- Changing the `none`-mode request path (guard short-circuit + anonymous account) — that part already works.
- Refactoring why `LocalProviderAdapter` is eagerly instantiated (lazy/conditional strategy construction is a larger redesign, out of scope).

## Decisions

### D1 — Anonymous adapter, not `@Optional()`
Bind `ACCOUNT_LOADER` to a real `AnonymousAccountLoaderAdapter implements IAccountLoader` whose `loadById()` returns `createAnonymousAccount()`. **Alternative considered:** `@Optional() @Inject(ACCOUNT_LOADER)` in `LocalProviderAdapter` (one line). Rejected: it makes the port nullable for *every* mode, so a misconfigured `local-provider`-without-IAM would boot and fail at request time instead of loud at boot; it also contradicts the framework's established Disabled-adapter idiom and weakens a typed contract. The adapter approach fails loud on genuine misconfiguration and reuses the existing `createAnonymousAccount()` domain function.

### D2 — Provide in the scaffold only, via the packager (not in catalyst source)
Insert `{ provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter }` into the **published scaffold's** `authentication.module.ts` with a new packager step in `scripts/packager/backend/application.mjs`, sibling to `cleanBridgesModule()` / `cleanAuthGuard()`. The catalyst **source** module is untouched. **Alternative considered:** register the default directly in the source `AuthenticationModule.providers`. Rejected under the working assumption that **module-scoped providers take precedence over `@Global` ones** (NestJS resolves the host module's own providers before traversing global modules): in a full install the module-scoped anonymous default would shadow the IAM bridge's `@Global` `ACCOUNT_LOADER`, so `local-provider`/`aurora-hub` would silently authenticate everyone as the anonymous account — a security hole. Scaffold-only placement guarantees the two providers never coexist in the source repo. (This placement is safe under *both* precedence directions; see R1.)

### D3 — `useExisting`, not `useClass`
Register `AnonymousAccountLoaderAdapter` as a class provider and alias the token with `useExisting`, mirroring `accountLoaderBridge` (`{ provide: ACCOUNT_LOADER, useExisting: IamAccountLoaderAdapter }`). Keeps token-to-implementation aliasing uniform across the bridge and the default.

### D4 — Adapter lives in `@aurora`, never `@bridges/`
The class file goes under `@aurora/modules/authentication/infrastructure/strategies/local-provider/`. It is a framework-internal default with no supplier BC, so HR-BRIDGES-001 (cross-BC adapters live in `@bridges/`) does not apply — placing it in `@bridges/` would misclassify it.

## Risks / Trade-offs

- **R1 — The precedence assumption (D2) is unverified.** → Mitigation: a dedicated micro-test registers a module-scoped and a `@Global` provider for the same token and asserts which wins, run before finalizing. The scaffold-only design is **safe under both outcomes**: if module-wins, scaffold-only avoids the shadow; if global-wins, the source module would also have worked but scaffold-only is merely more conservative. No correctness regression either way.
- **R2 — `catalyst add backend iam` interaction.** A scaffold that later adds IAM will have the module-scoped anonymous provider *and* the new `@Global` IAM bridge for `ACCOUNT_LOADER`. If module-wins (R1), the anonymous default would shadow the freshly added IAM loader → auth silently stays anonymous after enabling IAM. → Mitigation: the IAM add-flow MUST remove the anonymous provider from `authentication.module.ts` when it wires the bridge (mandatory if module-wins; harmless cleanup if global-wins). Captured as a task; verify current add-flow behavior and close the gap.
- **R3 — Packager ts-morph injection brittleness.** Inserting a provider + import is more invasive than the existing `remove*` steps. → Mitigation: follow the established `code-writer.mjs` helpers, and add a test that asserts the *published* scaffold's `authentication.module.ts` compiles in a `TestingModule` under `none` with no `ACCOUNT_LOADER` override.

## Migration Plan

1. Land the adapter in `@aurora` source + the packager step.
2. Re-publish the backend application template (`node scripts/packager/backend/application.mjs`) so the global CLI template carries the fix; future `catalyst new` boots clean.
3. Existing scaffolds already generated (e.g. `aurora-hub`) keep their hand-applied fix — scaffold files are init-only and not regenerated.
4. Rollback: revert the packager step and the adapter file; no runtime artifact in the source repo changes, so full-install behavior is unaffected at every step.

## Open Questions

- Does `catalyst add backend iam` (or the IAM package install flow) already reconcile providers for tokens that the scaffold pre-declared? (Drives whether R2 needs new code here or only verification.)
- Confirm the empirical precedence result (R1) and correct the inline comment that the consumer-side `aurora-hub` adapter currently carries (it asserts the inverted direction).
