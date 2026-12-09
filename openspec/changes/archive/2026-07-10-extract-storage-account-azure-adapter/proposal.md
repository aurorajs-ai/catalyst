## Why

Today the `storage-account` BC core is hard-coupled to Azure: `storage-account.module.ts`
computes `STORAGE_ACCOUNT_PROVIDER === 'azure'` and hardcodes two `useClass` ternaries over the
concrete Azure classes, while the core barrels (`file-manager/index.ts`,
`shared-access-signature/index.ts`, `shared/functions/index.ts`) `export *` the Azure services and
the Azure-credential resolvers. Because a barrel executes in full at import time, `@azure/storage-blob`
is pulled into the module graph at boot **even when `provider=local`**. Adding a third provider
(AWS, GCP) tomorrow would mean editing the BC core again and smearing yet another SDK across its
public surface. The concrete-provider knowledge belongs at a single composition point, not inside
the bounded context.

## What Changes

- **Extract** the Azure implementation out of the `storage-account` BC core into a self-contained,
  provider-scoped submodule `@app/storage-account/azure/` (the two Azure services +
  the Azure-credential resolution function + its own barrel). It is **never** re-exported by the
  core barrels, so importing `@app/storage-account/file-manager` (or the SAS module) no longer drags
  `@azure/storage-blob` into the graph.
- **Introduce a code composition point** `@config/storage-account.providers.ts` (a hand-written
  provider-binding factory, `@config`-style, alongside the existing `bullmq` / `drizzle` / `mailer`
  config). It is the ONLY place that statically imports both the Azure submodule and the Local
  services, reads `STORAGE_ACCOUNT_PROVIDER`, and produces the `Provider[]` that binds each abstract
  token to its selected implementation. **Static** registration (static imports, no lazy
  `await import()`) — the deliberate, decided trade-off.
- **Slim down** `storage-account.module.ts`: it drops its Azure imports and its two `useClass`
  ternaries, and instead spreads the binding array from the composition point. The BC core stops
  knowing any concrete provider.
- **Local stays put.** The Local file-manager and Local SAS services remain in the BC core — they
  are the zero-dependency default and carry no SDK.
- **Behavior is identical**: same env var name `STORAGE_ACCOUNT_PROVIDER`, same default `local`,
  same fail-closed Azure credential check (missing connection string throws at construction), same
  unified single-connection-string credential source. This is a relocation + rewiring, not a
  behavior change.
- **`@azure/storage-blob` stays** a regular `package.json` dependency (decided). The SDK is not
  removed; it is confined to the provider submodule.
- **Document the resulting "provider composition by code" pattern as a backend skill** (Framework
  mode) — this change establishes the pattern; there is no prior precedent in the repo.

**Non-goals**: no lazy/dynamic import; no removal of the Azure SDK; no change to the cross-BC
adapters (`StorageAccountFileManagerAdapter`, `StorageAccountSignedUrlAdapter`) nor their consumers
— they keep injecting the ABSTRACT tokens and are untouched.

## Capabilities

### New Capabilities

<!-- none -->

### Modified Capabilities

- `storage-account-provider-selection`: the concrete provider binding is no longer built inside
  `StorageAccountModule`'s own provider factory. It is produced by a code composition point that the
  module consumes, and the Azure implementation lives in an extractable provider submodule reached
  ONLY by that composition point (not by the BC core barrels). Adds the extensibility guarantee that
  swapping or adding a provider touches ONLY the composition point + the provider module. The
  "all four implementations are registered directly in `StorageAccountModule`" assertion is
  superseded. Default-`local`, fail-closed-Azure, and unified-credential behavior are unchanged, and
  `@azure/storage-blob` remains a declared dependency.

## Business rules affected

None. The `storage-account` BC has no business-rules catalog (`blueprint/storage-account/business-rules/`
does not exist) and `blueprint/business-rules-index.json` contains zero rules whose `bounded_contexts`
include `storage-account`.

## Harness rules applicable

- **HR-BRIDGES-001** (blocking) — **COMPLY**. The Azure adapter is NOT cross-BC: it `extends` the
  `storage-account` domain ports and imports `@app/storage-account/{domain,shared}`. Placing it as a
  separate top-level BC (`@app/storage-account-azure/`) would make its `infrastructure/**` import
  from a different `bc` segment — a cross-`@app` import the boundaries linter blocks. Keeping it as
  an INTRA-BC submodule (`@app/storage-account/azure/`) keeps every import same-BC and the linter
  green. The existing cross-BC adapters under `@bridges/storage-account/**` are untouched and keep
  injecting the abstract tokens.
- **HR-MODULES-001** (blocking) — **COMPLY**. `storage-account.module.ts` is edited IN PLACE; no
  parallel/shadow module is created. (The module is hand-written, not `@aurora-catalyst-generated`;
  only the seeder + seed carry that header and are not touched here.)
- **HR-BARRELS-001** (informational) — **COMPLY**. Every cross-module import goes through a barrel:
  the new Azure submodule exposes its own `index.ts`; the core barrels stop re-exporting Azure; the
  composition point imports the Azure submodule via its barrel. No deep-path imports are introduced.
- **HR-CODEGEN-001** (blocking) — **COMPLY**. No `@aurora-catalyst-generated` file is fenced or
  shadowed; the only generated files in the BC (seeder, seed) are not modified.
- **HR-FLOWS-001** (blocking) — **COMPLY**. No protocol flow is added or altered; the existing
  file-manager signature-gated GET flow keeps its barrel-and-spread registration.
- **HR-ACL-001** (blocking, content-guarded) — **COMPLY**. No `as unknown as` double cast is
  introduced.
- **HR-MODES-001** (informational) — **COMPLY**. Framework mode: the extracted pattern is generalized
  and documented as a reusable backend skill.

No blocking rule is VIOLATED; no halt.

## Impact

- **Code moved** (behavior-preserving relocation, specs move with them):
  - `@app/storage-account/file-manager/infrastructure/storage-account-azure-file-manager.service.ts`
    (+ spec) → `@app/storage-account/azure/…`
  - `@app/storage-account/shared-access-signature/infrastructure/storage-account-azure-shared-access-signature.service.ts`
    (+ spec) → `@app/storage-account/azure/…`
  - `@app/storage-account/shared/functions/storage-account-resolve-azure-credentials.function.ts`
    (+ spec) → `@app/storage-account/azure/…`
- **Barrels edited**: `file-manager/infrastructure/index.ts`, `shared-access-signature/infrastructure/index.ts`,
  `shared/functions/index.ts` (drop the Azure re-exports); new `azure/` barrels added.
- **New file**: `@config/storage-account.providers.ts` (composition point) + its unit test; likely a
  re-export from `@config/index.ts`.
- **Edited**: `@api/storage-account/storage-account.module.ts` (consume the binding array; drop Azure
  imports + ternaries).
- **APIs / runtime**: none. No public API, endpoint, GraphQL, or env-var contract changes.
- **Dependencies**: `@azure/storage-blob` unchanged (stays). `@azure/identity` is not a dependency
  and is unused — nothing to do.
- **Living spec**: `openspec/specs/storage-account-provider-selection/spec.md` updated via delta.
- **Docs**: new backend skill documenting the provider-composition-by-code pattern; skill registry
  regenerated.
- **Security surface**: TOUCHED — the moved files read the Azure connection-string secret and derive
  the `StorageSharedKeyCredential` used to SIGN Blob SAS URLs. A `/security-review` task is included
  (see tasks), surface-based per `openspec/config.yaml`.
