# Tasks — extract-storage-account-azure-adapter

> TDD IS ACTIVE for this change (Framework mode). Follow
> `superpowers:test-driven-development` (red → green → refactor): the FAILING test comes BEFORE its
> implementation. Test runner, scoped to this BC:
> `pnpm --filter aurora-back test -- storage-account` (or the specific file under test) — never the
> whole suite. Moving a file with its existing spec is a pure relocation (no logic change): keep those
> specs green with updated import paths; do NOT rewrite them as new tests. The only genuinely NEW
> hand-written logic is the composition point (`@config/storage-account.providers.ts`), which is
> test-first.

## 1. Composition point (test-first)

- [x] 1.1 RED: write a failing unit test for the provider-binding factory
      (`@config/storage-account.providers.spec.ts`): asserts that with `STORAGE_ACCOUNT_PROVIDER`
      unset/`local` both tokens bind to the Local classes, with `=azure` both bind to the Azure
      classes, never a mixed pair, and that resolving the `local` bindings requires no Azure env.
- [x] 1.2 GREEN: create `@config/storage-account.providers.ts` exporting
      `storageAccountProviderBindings: Provider[]` (the two `useClass` bindings computed from the env
      var), and re-export it from `@config/index.ts`. Make 1.1 pass. (Depends on §2 for the Azure
      barrel path — sequence 1.1 first, then §2, then 1.2.)

## 2. Extract the Azure submodule (`@app/storage-account/azure/`)

- [x] 2.1 Create `@app/storage-account/azure/` and MOVE the two Azure services + the Azure-credential
      resolution function WITH their `.spec.ts` files:
      `infrastructure/storage-account-azure-file-manager.service.ts`,
      `infrastructure/storage-account-azure-shared-access-signature.service.ts`,
      `shared/functions/storage-account-resolve-azure-credentials.function.ts`.
- [x] 2.2 Update the moved files' import paths (ports via the BC feature `domain` barrels; Azure
      credential resolvers via the intra-submodule `../shared`; keep BC-level `@app/storage-account/shared`
      barrel imports for the non-Azure resolvers). Keep behavior identical (fail-closed constructor
      checks preserved).
- [x] 2.3 Add the Azure submodule barrels: `azure/index.ts` (re-exports `./infrastructure`, `./shared`),
      `azure/infrastructure/index.ts`, `azure/shared/index.ts`, `azure/shared/functions/index.ts`.
- [x] 2.4 Verify the relocated Azure/credential specs stay green with the new paths:
      `pnpm --filter aurora-back test -- storage-account/azure`.

## 3. Strip Azure from the BC core barrels (HR-BARRELS-001 COMPLY)

- [x] 3.1 Remove the Azure re-export from `file-manager/infrastructure/index.ts` (keep Local).
- [x] 3.2 Remove the Azure re-export from `shared-access-signature/infrastructure/index.ts` (keep Local).
- [x] 3.3 Remove `storage-account-resolve-azure-credentials.function` from `shared/functions/index.ts`
      (keep the non-Azure path resolvers).
- [x] 3.4 Assert (test or check) that importing the core barrels (`file-manager`,
      `shared-access-signature`, `shared`) does NOT pull `@azure/storage-blob` into the graph — the
      extraction invariant.

## 4. Rewire the BC module (HR-MODULES-001 COMPLY — edit in place)

- [x] 4.1 Edit `@api/storage-account/storage-account.module.ts`: delete the Azure imports and the two
      `useClass` ternaries; import `storageAccountProviderBindings` from `@config` and spread it into
      `providers`. Leave controllers, resolvers, the cross-BC adapters, and the seeder untouched.
- [x] 4.2 Complete 1.2 (green the composition-point test now that the Azure barrel exists).

## 5. Verify build and behavior

- [x] 5.1 Backend build passes: `pnpm --filter aurora-back build`. NOTE: the build shows 3 pre-existing
      TS2305 errors in `@app/business-partner-portal/supplier-document` (unrelated barrel drift,
      confirmed present BEFORE this change via `git stash`). Zero errors originate from
      storage-account/@config; the `@config`-bare-specifier issue this change hit (tsconfig only maps
      `@config/*`, not bare `@config`) was fixed by importing
      `from '@config/storage-account.providers'` directly in `storage-account.module.ts`.
- [x] 5.2 Storage-account test suite green (anchored under `src/` per the worktree-path gotcha —
      `pnpm --filter aurora-back test -- storage-account` would match the WORKTREE DIRECTORY NAME
      itself and run the full suite): `npx jest --testPathPatterns 'src/@(app|api)/storage-account'`
      → 18 suites / 114 tests passed.
- [x] 5.3 Sanity boot check: a live `nest start` was attempted but is not viable in this sandbox
      (no Postgres, and `.env` access is permission-gated here). Substituted with a targeted static
      check, per the documented fallback: (a) the `@config/storage-account.providers.spec.ts` test
      "resolving the local bindings requires no Azure env" directly constructs the LOCAL-bound
      classes with `STORAGE_ACCOUNT_PROVIDER` unset and `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING`
      deleted, asserting no throw; (b) `storage-account-azure-sdk-isolation.spec.ts` (task 3.4) proves
      the BC core barrels never reach `@azure/storage-blob`. NOTE: `require`-ing the full
      `@api/storage-account/storage-account.module` in Jest to simulate NestJS's module-decoration-time
      evaluation was ALSO attempted, but fails for an UNRELATED, pre-existing reason: `SharedModule` →
      `@aurora/modules/authentication` transitively imports `jwks-rsa`, which ships ESM ts-jest cannot
      transform (documented gotcha, `reference_jest_auth_esm_limitation`) — same limitation the
      `catalyst-backend-testing` skill flags for any `@Auth`-decorated class. This is orthogonal to the
      storage-account extraction and was reverted rather than worked around.

## 6. Living spec

- [x] 6.1 Confirm the delta at
      `openspec/changes/extract-storage-account-azure-adapter/specs/storage-account-provider-selection/spec.md`
      matches the implemented behavior; adjust if implementation revealed a discrepancy. (The spec is
      merged into `openspec/specs/storage-account-provider-selection/spec.md` at archive time.)

## 7. Document the pattern (Framework mode)

- [x] 7.1 Author a backend skill documenting the "provider composition by code" pattern (composition
      point at `@config`, intra-BC provider submodule, core barrels free of the provider SDK, static
      registration trade-off, why azure is intra-BC not cross-BC per HR-BRIDGES-001). Place under
      `backend/.claude/skills/<skill-name>/SKILL.md`.
- [x] 7.2 Invoke `catalyst-update-skill-registry` to regenerate `.claude/skills/REGISTRY.md` after
      creating the skill (mandatory sync rule).

## 8. Security review (surface-based — secrets + SAS signing)

- [x] 8.1 Run `/security-review` over the change's diff in FRESH context (NOT the implementer). The
      moved files read the Azure connection-string secret and derive the `StorageSharedKeyCredential`
      used to sign Blob SAS URLs; verify the relocation preserved the fail-closed checks, did not
      widen the credential/SDK surface (no core barrel re-exports the Azure submodule), and leaked no
      secret. Fix confirmed findings before the final gate.

## 9. Verification gate

- [x] 9.1 Run the tier's review in FRESH context (NOT the implementer) — `/code-review` for a Medium
      change (behavior-preserving relocation + one small composition file + barrels + skill doc).
      The review MUST judge test quality (would the composition-point test fail if the binding logic
      were broken?), not just presence. Fix confirmed findings before archive.
