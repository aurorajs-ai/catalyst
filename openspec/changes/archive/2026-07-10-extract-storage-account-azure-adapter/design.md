## Context

The `storage-account` BC exposes two abstract ports used as NestJS DI tokens (both abstract classes):

- `StorageAccountFileManagerService` — `@app/storage-account/file-manager/domain/`
- `StorageAccountSharedAccessSignatureService` — `@app/storage-account/shared-access-signature/domain/`

Each has a Local and an Azure concrete. The Local concretes carry no third-party SDK; the Azure
concretes import `@azure/storage-blob`. Selection happens today in
`@api/storage-account/storage-account.module.ts`:

```ts
const isAzureProvider = process.env.STORAGE_ACCOUNT_PROVIDER === 'azure';
providers: [
  { provide: StorageAccountFileManagerService,        useClass: isAzureProvider ? Azure… : Local… },
  { provide: StorageAccountSharedAccessSignatureService, useClass: isAzureProvider ? Azure… : Local… },
  …
]
```

Two problems: (1) the BC core owns concrete-provider knowledge, so adding a provider re-touches the
core; (2) the core barrels `export *` the Azure services and the Azure-credential resolvers, so
`@azure/storage-blob` is imported at boot even when `provider=local` (a barrel runs in full).

Constraints already decided (do not reopen): **static** registration (static imports at the
composition point, no lazy `await import()`); `@azure/storage-blob` stays a regular dependency; done
via OpenSpec; Framework mode → the pattern is documented as a backend skill.

Verified grounding: the Azure symbols are consumed only by the Azure files themselves, their specs,
and `storage-account.module.ts`. The cross-BC adapters under `@bridges/storage-account/**` inject the
ABSTRACT tokens and are out of scope. `blueprint/storage-account/` has no YAML — the BC is fully
hand-written except the generated `storage-account.seeder.ts` / `storage-account.seed.ts`.

## Goals / Non-Goals

**Goals:**

- The BC core (`@app/storage-account/` reachable through its public barrels, plus
  `storage-account.module.ts`) no longer imports `@azure/storage-blob`.
- Concrete-provider binding lives at a single code composition point; adding/swapping a provider
  touches ONLY that composition point + the provider module.
- Preserve behavior exactly: env var, default `local`, fail-closed Azure credential check, unified
  single-connection-string credential source.
- Establish and document a reusable "provider composition by code" backend pattern.

**Non-Goals:**

- Lazy/dynamic import of the provider (explicitly rejected — static was chosen).
- Removing or replacing `@azure/storage-blob`.
- Touching the cross-BC adapters, their tokens, or their consumers.
- Any change to the SAS signing algorithm, credential source, or env-var contract.

## Decisions

### D1 — Azure lives as an INTRA-BC submodule `@app/storage-account/azure/`, NOT a top-level `@app/storage-account-azure/`

The prompt suggested mirroring the legacy `storage-account-azure/` top-level naming. That is
**rejected** because it would violate the blocking rule **HR-BRIDGES-001**, enforced by
`eslint-plugin-boundaries` in `backend/eslint.config.mjs`:

```js
{ type: 'app-behavioral', pattern: 'src/@app/*/**/{application,infrastructure}/**', capture: ['bc'] }
// from: ['app-behavioral'] disallow importing app-behavioral/app-other where bc != from.bc
```

The `bc` is captured from the FIRST `@app/*` segment. A top-level `@app/storage-account-azure/`
would capture `bc = storage-account-azure`; its Azure service (`infrastructure/`, i.e.
`app-behavioral`) imports the abstract ports from `@app/storage-account/…/domain` and helpers from
`@app/storage-account/shared` — `bc = storage-account` — a cross-`@app` import the linter blocks.

The Azure adapter is **not another bounded context**: it is an alternative INFRASTRUCTURE
implementation of `storage-account`'s OWN ports (it literally `extends
StorageAccountFileManagerService`). Its correct home is inside the BC. As an intra-BC submodule every
import is same-`bc` and the linter stays green. The legacy top-level dir was dead code (never wired),
so it never hit the linter — mirroring it live would be wrong. This is a placement decision the
cross-BC skill + boundaries config settle; no escalation.

**Structure** (`@app/storage-account/azure/`), mirroring the BC's own layer conventions at
provider-module scope:

```
@app/storage-account/azure/
├── index.ts                                                        ← Azure module barrel (re-exports ./infrastructure, ./shared)
├── infrastructure/
│   ├── index.ts
│   ├── storage-account-azure-file-manager.service.ts               (+ .spec.ts)
│   └── storage-account-azure-shared-access-signature.service.ts    (+ .spec.ts)
└── shared/
    ├── index.ts                                                    ← re-exports ./functions (two-barrel rule)
    └── functions/
        ├── index.ts
        └── storage-account-resolve-azure-credentials.function.ts   (+ .spec.ts)
```

The Azure services' import of `../domain` becomes `@app/storage-account/<feature>/domain` via barrel
(or a relative reach that stays within the BC); their import of the Azure credential resolvers
becomes the intra-submodule `../shared`. Their import of `@app/storage-account/shared` (for the Azure
container/connection resolvers currently living there) is preserved as an intra-BC barrel import.

> Note: the Azure credential resolvers (`storageAccountResolveAzureConnectionString`,
> `…ContainerName`, `…PrivateContainerName`, `storageAccountParseAzureConnectionString`,
> `storageAccountResolveAzureSharedKeyCredential`) currently live in
> `@app/storage-account/shared/functions/storage-account-resolve-azure-credentials.function.ts` and
> are consumed ONLY by the two Azure services. They move WITH the Azure submodule
> (`azure/shared/functions/`) so the BC-level `shared/` barrel stops carrying Azure-specific,
> SDK-importing helpers. The non-Azure path helpers (`…resolve-private-path-within-root`,
> `…resolve-public-path-within-root`) stay in the BC-level `shared/functions/`.

### D2 — Composition point at `@config/storage-account.providers.ts`

A hand-written provider-binding factory, alongside the existing `@config/{bullmq,drizzle,mailer}`
infra config. It is the ONLY file that statically imports BOTH the Azure submodule
(`@app/storage-account/azure`) and the Local services, reads `STORAGE_ACCOUNT_PROVIDER`, and exports:

```ts
export const storageAccountProviderBindings: Provider[] = [
  { provide: StorageAccountFileManagerService,        useClass: isAzureProvider ? Azure… : Local… },
  { provide: StorageAccountSharedAccessSignatureService, useClass: isAzureProvider ? Azure… : Local… },
];
```

`storage-account.module.ts` imports `storageAccountProviderBindings` (via `@config`) and spreads it
into `providers`, deleting its own Azure imports and ternaries.

**Why `@config` and not `@api/storage-account/` or `@bridges/`**:

- It is NOT the BC composition root — that stays `@api/storage-account/storage-account.module.ts`
  per `catalyst-project-structure`. The binding factory is infra config consumed BY that root, so it
  does not contradict the "BC module lives in `@api/<bc>`" convention.
- `@config` is NOT governed by the boundaries linter (`files: ['src/@app/**/*.ts']`) nor by any HR
  `byPath` glob, so it may legitimately import concrete provider classes from `@app` — exactly the
  concentration of concrete knowledge we want, in one ungoverned composition seam.
- It is NOT `@bridges/`: bridges is for CROSS-BC ports; this is intra-BC provider selection. Routing
  a BC's own provider choice through `@bridges` would abuse that layer (HR-BRIDGES-001 spirit).

Consumed via the `@config` barrel (`@config/index.ts` re-exports it) so the import is barrel-form,
consistent with the existing `bullmq`/`drizzle`/`mailer` exports.

### D3 — `useClass` conditional preserved verbatim (static, both classes referenced)

Static registration means the composition-point file statically imports both concretes; `useClass`
picks one. This is identical to today's selection semantics — only its HOME moves from the BC core to
the composition point. Nest instantiates ONLY the selected class, so a `local` deployment still never
constructs the Azure services (a missing Azure connection string cannot break a `local` boot). The
eager-import of the SDK is now confined to the composition point + Azure submodule, out of the BC
core's public barrels. Adding a provider = add its module + one more branch here.

Alternative considered: lazy `await import()` to keep the SDK entirely out of the boot graph unless
`azure`. Rejected by decision (static chosen) — it complicates the provider factory (async module
setup) for a marginal boot-time win, and the SDK is a declared dependency anyway.

### D4 — Barrel surgery (HR-BARRELS-001 COMPLY)

- `file-manager/infrastructure/index.ts` — drop `export * …azure-file-manager.service`; keep Local.
- `shared-access-signature/infrastructure/index.ts` — drop the Azure SAS export; keep Local.
- `shared/functions/index.ts` — drop `export * …resolve-azure-credentials.function`.
- New: `azure/index.ts`, `azure/infrastructure/index.ts`, `azure/shared/index.ts`,
  `azure/shared/functions/index.ts`.
- The Azure submodule barrel is NEVER re-exported by any core barrel — that is the invariant that
  keeps `@azure/storage-blob` out of the BC core graph.

## Risks / Trade-offs

- **[A barrel accidentally re-exports the Azure submodule]** → re-introduces the eager SDK load and
  defeats the extraction. Mitigation: an assertion/test that importing the BC core barrels does not
  pull the Azure services, plus the security-review and code-review gates inspecting the barrels.
- **[The fail-closed Azure credential check regresses during the move]** (e.g. constructor no longer
  throws on missing connection string) → a misconfigured Azure boot could run with an undefined
  client. Mitigation: the Azure service/credential specs move WITH the files and must stay green; the
  provider-selection delta spec keeps the "missing config fails fast" scenario.
- **[`@config` importing `@app` creates a cycle]** → boot crash. Mitigation: the dependency is a DAG
  (`@config → @app/storage-account/{azure,file-manager,shared-access-signature}`; the Azure submodule
  → BC domain/shared; nothing imports back to `@config`). Verified: no existing importer of the Azure
  symbols outside the BC + the module.
- **[Static import still loads the SDK at boot]** → accepted trade-off (static chosen). The win is
  architectural decoupling + single-seam extensibility, not lazy loading. Documented as such so a
  future reader does not "fix" it into a lazy import.

## Migration Plan

1. Red: add the failing composition-point unit test (env → correct token↔class bindings; local boot
   needs no Azure env).
2. Create `@app/storage-account/azure/` and move the two Azure services + the Azure-credential
   function (with their specs), updating import paths to the new intra-submodule locations.
3. Add the Azure submodule barrels; strip the Azure re-exports from the three core barrels.
4. Add `@config/storage-account.providers.ts` + its `@config/index.ts` re-export; green the test.
5. Rewire `storage-account.module.ts` to spread `storageAccountProviderBindings`; delete its Azure
   imports + ternaries.
6. Run backend build + the storage-account test suite (Azure/Local service specs + composition test).
7. Update the `storage-account-provider-selection` living spec via the delta.
8. Document the pattern as a backend skill; regenerate the skill registry.

Rollback: revert the change set — no data, schema, or env-contract migration is involved, so rollback
is a pure code revert.

## Open Questions

None. Placement, composition-point home, static-vs-lazy, and SDK retention are all decided.
