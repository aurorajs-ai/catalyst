## 1. Confirm the pivotal fact (precedence)

- [x] 1.1 Write a throwaway micro-test (or a documented `TestingModule` experiment) that registers a module-scoped provider AND a `@Global` module provider for the SAME token, then asserts which one the host module resolves. Record the result (module-wins vs global-wins) in the change folder.
  - **Result: MODULE-WINS** — the host module's own provider takes precedence over the @Global provider. Both assertions in `nestjs-provider-precedence.spec.ts` pass (2/2).
- [x] 1.2 Update the design's R1/D2 note with the confirmed direction, and correct the inverted inline comment carried by the consumer-side `aurora-hub` `anonymous-account-loader.adapter.ts`.
  - Fixed: the comment now correctly states "NestJS resolves module-scoped providers BEFORE falling back to @Global ones (module-wins)".

## 2. Framework-default adapter (TDD: red → green)

- [x] 2.1 RED: add `anonymous-account-loader.adapter.spec.ts` asserting `AnonymousAccountLoaderAdapter.loadById('any')` resolves to `createAnonymousAccount()` (and that the method ignores its argument). See it fail (class does not exist yet).
- [x] 2.2 GREEN: create `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/anonymous-account-loader.adapter.ts` — `@Injectable()`, `implements IAccountLoader`, `loadById()` → `createAnonymousAccount()`, imports only from `@aurora` domain (the port + `createAnonymousAccount`). No `@app`/`@api`/BC imports. Run the spec green (3/3).
- [x] 2.3 Re-export the adapter from the appropriate barrel if neighboring adapters are exported; match the existing file-header/comment convention. No barrel exists for `local-provider/` — adapters are imported directly by the module. No barrel update needed.

## 3. Scaffold-only wiring via the packager

- [x] 3.1 Add a `cleanAuthenticationModule()` step to `scripts/packager/backend/application.mjs`, sibling to `cleanBridgesModule()`/`cleanAuthGuard()`. Also added `addDecoratorPropertyItem()` helper to `scripts/packager/lib/code-writer.mjs`.
- [x] 3.2 Catalyst SOURCE `authentication.module.ts` is untouched — confirmed by grep (no ACCOUNT_LOADER binding present).
- [x] 3.3 New step wired into the pipeline between `cleanBridgesModule()` and `cleanAuthGuard()`.

## 4. Verification (RED → GREEN at the scaffold level)

- [x] 4.1 RED/GREEN: scaffold scenario tests added to `authentication.module.spec.ts`. Uses a `ScaffoldAuthenticationModuleMirror` test module that carries the exact same wiring the packager injects (`AnonymousAccountLoaderAdapter` + `ACCOUNT_LOADER` binding). Tests verify: (a) module boots without DI error, (b) `ACCOUNT_LOADER` resolves to `AnonymousAccountLoaderAdapter`. Both pass.
- [x] 4.2 Regression: source module tests with explicit `overrideProvider(ACCOUNT_LOADER)` continue to pass (3/3). Added assertion that source `providers` array has no `ACCOUNT_LOADER` binding. All green.
- [x] 4.3 Full auth scope: 53 tests / 9 suites, all green. Command: `pnpm test --testPathPatterns="authentication|anonymous-account-loader|nestjs-provider-precedence|jwt-signer"`.
- [x] 4.4 **Hardened (code-review follow-up)**: `ScaffoldAuthenticationModuleMirror` now includes `LocalProviderAdapter` — the actual crash consumer of `ACCOUNT_LOADER`. Added `CacheModule.register({isGlobal:true})` to satisfy `CACHE_MANAGER`. New assertions: (a) `LocalProviderAdapter` is instantiated (b) `ACCOUNT_LOADER` resolves to `AnonymousAccountLoaderAdapter`. Mutation-verified: removing the `ACCOUNT_LOADER` binding from the mirror fails 3/4 scaffold tests with the original Nest DI error. Full scope: 60 tests / 10 suites green. Command: `pnpm test --testPathPatterns="authentication|anonymous-account-loader|nestjs-provider-precedence|jwt-signer|add-decorator-property-item"`.
- [x] 4.5 **packager helper coverage (revised after review)**: the first attempt re-implemented the helper inline in `backend/src/add-decorator-property-item.spec.ts` (false coverage — tested a copy, would not fail if the real helper broke). Replaced with `scripts/packager/lib/code-writer.test.mjs` that imports the REAL `addDecoratorPropertyItem` from `code-writer.mjs` and runs under Node's built-in runner (`node --test`, ESM-native — sidesteps the Jest/CJS `.mjs` limitation). Added root script `test:packager`. 6 tests (identifier append, object-literal append, combined, idempotency × 2, AST integrity) — all green against the real helper. Orphan spec under `backend/src/` deleted.

## 5. add-IAM lifecycle (R2)

- [x] 5.1 **Finding**: `catalyst add backend iam` does NOT exist as a flow in `BACK_PACKAGES` (`config.ts` lists only `authorization-code`). The `iam.mjs` packager copies IAM files to the template directory but does not modify `authentication.module.ts`. The `iam.ts` installer exists but is not registered.
- [x] 5.2 Since MODULE-WINS and there is no automated `catalyst add backend iam` flow, the R2 gap cannot be triggered via the CLI today. Documentation: if a developer manually wires an IAM bridge into a scaffold that already has the anonymous provider, they MUST remove `AnonymousAccountLoaderAdapter` and its `ACCOUNT_LOADER` binding from `authentication.module.ts` before enabling IAM authentication. This is a manual migration step, not a CLI responsibility at this time.

## 6. Publish & close

- [x] 6.1 Re-published the backend application template (`node scripts/packager/backend/application.mjs`). Verified: the generated scaffold's `authentication.module.ts` carries `AnonymousAccountLoaderAdapter` + `{ provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter }` and stays a leaf; `bridges.module.ts` ships with empty `providers`/`exports` (no orphan tokens). Output landed in `../aurora-catalyst-cli/src/templates/backend/application`.
- [x] 6.2 `/code-review` (Medium gate, fresh context) run over the diff. Findings: (1+2) test-quality — scaffold test omitted the real `LocalProviderAdapter` consumer and the packager transform had no real coverage → both fixed (tasks 4.4, 4.5), mutation-verified. (3) cleanup — `addDecoratorPropertyItem` duplicates `addDecoratorPropertyAdapter`; declined (blast-radius on Angular packager paths, out of scope). Packager transform + adapter logic reviewed clean.
