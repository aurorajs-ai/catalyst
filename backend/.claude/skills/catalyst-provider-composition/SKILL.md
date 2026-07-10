---
name: catalyst-provider-composition
description: >
  Provider composition by code — the pattern for selecting between multiple concrete
  implementations of a bounded context's own abstract port (e.g. a storage/mailer/queue provider
  chosen by an env var) WITHOUT the bounded context's core knowing any concrete provider class.
  Trigger: a BC needs a Local/Azure/AWS/S3/SES-style provider switch; a `.module.ts` computes
  `useClass: isX ? ConcreteA : ConcreteB` from `process.env`; a third-party SDK import (Azure, AWS,
  GCP) risks leaking into a BC's public barrels and being pulled into the boot graph even when
  unused; deciding where a provider-specific adapter submodule should live; wiring a new
  `@config/<name>.providers.ts` composition point. Established by `extract-storage-account-azure-adapter`
  (2026-07). NOT for cross-BC ports (→ `catalyst-cross-bounded-context-ports`) — this pattern is
  INTRA-BC: the provider implements the BC's OWN port, it does not bridge two bounded contexts.
license: MIT
metadata:
  author: aurora
  version: '1.0'
  auto_invoke: >
    A BC has 2+ concrete implementations of one abstract port selected by an env var; a third-party
    SDK (Azure/AWS/GCP/…) is imported by a BC's core barrels; designing a `@config/*.providers.ts`
    composition point.
---

## The problem this pattern solves

A bounded context exposes an abstract port (e.g. `StorageAccountFileManagerService`, an abstract
class used as a DI token) with several concrete implementations — one per provider (Local, Azure,
AWS…). If the BC's `.module.ts` picks the concrete class itself:

```ts
// ❌ BEFORE — the BC core owns concrete-provider knowledge
const isAzureProvider = process.env.STORAGE_ACCOUNT_PROVIDER === 'azure';
providers: [
  { provide: StorageAccountFileManagerService, useClass: isAzureProvider ? AzureX : LocalX },
];
```

Two problems compound:

1. **Adding a provider re-touches the BC core** every time (a new `useClass` branch in the module).
2. **A barrel runs in FULL at import time.** If the Azure concrete class lives inside the BC's own
   `infrastructure/index.ts` barrel (next to the Local one), importing that barrel for ANY reason —
   even to reach the Local class — pulls the Azure SDK into the module graph, even when
   `provider=local`. The BC's public surface silently gains a dependency on every provider's SDK.

## The pattern — three moving parts

```
@app/<bc>/<provider>/              ← 1. Provider-scoped submodule (per non-default provider)
  ├── index.ts                        Own barrel. NEVER re-exported by the BC's core barrels.
  ├── infrastructure/
  │   └── <bc>-<provider>-<x>.service.ts   (+ .spec.ts)
  └── shared/
      └── functions/                 Provider-specific helpers (e.g. credential resolution)

@config/<bc>.providers.ts          ← 2. Composition point (hand-written, `@config`-style)
  Statically imports BOTH the default (Local) classes and every provider submodule. Reads the
  selector env var. Exports a `Provider[]` binding array.

@api/<bc>/<bc>.module.ts           ← 3. BC composition root (unchanged responsibility)
  Imports the binding array and spreads it into `providers:`. Owns NO concrete-provider knowledge.
```

### 1. Where the provider submodule lives — intra-BC, not a new top-level BC

The provider concrete `extends`/`implements` the BC's OWN abstract port and imports the BC's
`domain`/`shared` barrels. That makes it **infrastructure of the BC**, not a separate bounded
context. Placing it as a sibling top-level `@app/<bc>-<provider>/` would violate **HR-BRIDGES-001**
(enforced by `eslint-plugin-boundaries`, `files: ['src/@app/**/*.ts']`): the boundaries rule captures
`bc` from the FIRST `@app/*` segment, and a `<bc>-<provider>` submodule importing
`@app/<bc>/…/domain` would be a cross-`@app` import the linter blocks. Keeping the submodule at
`@app/<bc>/<provider>/` keeps every import same-`bc` — the linter stays green by construction. See
`catalyst-cross-bounded-context-ports` SKILL.md for when a dependency genuinely IS cross-BC (it
isn't, here — the provider consumes its OWN BC's ports).

### 2. Why the composition point lives at `@config`, not `@api/<bc>/` or `@bridges/`

- **Not `@bridges/`**: bridges mediate CROSS-BC dependencies. Provider selection is intra-BC; routing
  it through bridges would abuse that layer.
- **Not inside `@api/<bc>/<bc>.module.ts` directly** (the OLD approach): that re-couples the BC
  composition root to every concrete provider class, the exact coupling this pattern removes.
- **`@config` is NOT governed by the boundaries linter** (`files: ['src/@app/**/*.ts']` only) and
  carries no HR `byPath` glob — it is the one legitimate seam where concentrating concrete-provider
  knowledge from multiple `@app/<bc>/*` submodules is intentional, not a layering violation.

Mirror the existing `@config/{bullmq,drizzle,mailer}` convention: a hand-written module under
`@config/` (those three are folders with their own barrel; a flat `<bc>.providers.ts` file is
equally valid), re-exported from `@config/index.ts` for discoverability.

**Import gotcha**: `tsconfig.json` maps `"@config/*": ["./src/@config/*"]` — a WILDCARD pattern only.
There is no bare `"@config"` mapping, so `import { x } from '@config'` does NOT resolve (TS2307 at
build time even though the barrel technically re-exports it). Consumers MUST import the concrete
file path: `import { storageAccountProviderBindings } from '@config/storage-account.providers'`. The
`@config/index.ts` re-export still matters for discoverability/consistency with `bullmq`/`drizzle`,
but it is not itself an importable specifier.

### 3. Static registration (decided trade-off — do not "fix" into lazy import)

```ts
// @config/storage-account.providers.ts
const isAzureProvider = process.env.STORAGE_ACCOUNT_PROVIDER === 'azure';

export const storageAccountProviderBindings: Provider[] = [
  { provide: StorageAccountFileManagerService, useClass: isAzureProvider ? AzureX : LocalX },
  { provide: StorageAccountSharedAccessSignatureService, useClass: isAzureProvider ? AzureY : LocalY },
];
```

Both concretes are imported STATICALLY (no `await import()`). Nest's `useClass` still only
INSTANTIATES the selected one — a `local` deployment never constructs the Azure services, so a
missing Azure secret cannot break a `local` boot. The SDK dependency is now confined to the
composition point + the provider submodule, out of the BC core's public barrels — that is the
architectural win. Lazy dynamic import would additionally keep the SDK out of the STATIC import
graph, but that is explicitly NOT the goal here: it complicates the provider factory (async module
setup) for a marginal boot-time gain, and the SDK stays a declared dependency either way. If you find
yourself tempted to convert this to `await import()`, that is reopening a decided trade-off — don't,
without a new design discussion.

## Barrel-isolation invariant (the property that makes this worth doing)

The BC's own `infrastructure/index.ts` / `shared/index.ts` barrels must **NEVER** re-export anything
from the provider submodule. A barrel executes in FULL at import time — one re-export line silently
reintroduces the SDK into every consumer of that barrel. Guard this with a Jest test that makes the
SDK module throw the instant it's required, then asserts importing the core barrels does not throw:

```ts
// storage-account-azure-sdk-isolation.spec.ts
jest.mock('@azure/storage-blob', () => {
  throw new Error('@azure/storage-blob must not be reachable through the storage-account BC core barrels');
});

it('does not pull @azure/storage-blob when importing the file-manager barrel', () => {
  expect(() => require('@app/storage-account/file-manager')).not.toThrow();
});
```

This test is a regression NET, not a one-off assertion: verify it actually fails before trusting it —
temporarily re-add the offending barrel export, confirm the test throws, then revert. A test that
can't be observed to fail is not proof of anything.

## Testing an env-read-at-import-time composition point

`const isAzureProvider = process.env.X === 'azure'` at module TOP LEVEL means the value is frozen the
first time the module is `require`d. To test multiple env values in one Jest file, re-require inside
`jest.isolateModules(...)` for each case — AND re-require the token modules (the abstract classes
used as `provide:` keys) in the SAME isolated block. `jest.isolateModules` re-requires the WHOLE
dependency subgraph fresh; an abstract-class token imported OUTSIDE the isolated block is a different
object reference than the one the isolated bindings were built with, so identity-based lookups
(`bindings.find(b => b.provide === Token)`) silently return nothing if you compare across registries.

```ts
function loadBindings() {
  let loaded;
  jest.isolateModules(() => {
    const { storageAccountProviderBindings } = require('./storage-account.providers');
    const { StorageAccountFileManagerService } = require('@app/storage-account/file-manager');
    loaded = { bindings: storageAccountProviderBindings, fileManagerToken: StorageAccountFileManagerService };
  });
  return loaded;
}
```

## Sanity-boot verification without a live app

A full `app.listen()` boot needing Postgres/env is often unavailable in CI-less or sandboxed
contexts. NestJS evaluates a `@Module()`'s `providers:` array (here, the spread of the binding array)
at MODULE-DECORATION time — i.e. the instant the module FILE is `require`d, before any DI container
starts. In principle that makes `require`-ing the composition root (with the SDK mocked to throw) an
equivalent proof that a default-provider boot never reaches the SDK. In practice, if the BC module
transitively imports `@aurora/shared.module` → `@aurora/modules/authentication` (any `@Auth`-guarded
surface), this `require` fails in ts-jest for an UNRELATED reason: `jwks-rsa` ships ESM ts-jest cannot
transform (see `catalyst-backend-testing` skill, "decorator-fires-in-TestingModule" family of
gotchas, and memory `reference_jest_auth_esm_limitation`). When that happens, don't fight it — fall
back to testing the composition point in isolation (previous section) plus the barrel-isolation test;
together they cover the same property (default provider needs no other-provider env; the SDK is
unreachable through the BC core) without needing the full module graph to load under Jest.

## Checklist for a new provider (e.g. adding AWS S3 alongside Local/Azure)

1. Create `@app/<bc>/<new-provider>/` mirroring the existing provider submodule's shape (own barrel,
   `infrastructure/`, `shared/functions/` if it needs provider-specific helpers).
2. Add ONE more static import + one more ternary/switch branch in `@config/<bc>.providers.ts`.
3. Do NOT touch the BC's core barrels, the abstract ports, or `@api/<bc>/<bc>.module.ts` beyond
   what it already consumes (the binding array spread).
4. Extend the composition-point spec with the new provider's case; extend the barrel-isolation spec
   if the new provider carries its own third-party SDK.

## References

- Established by: `openspec/changes/archive/extract-storage-account-azure-adapter/` (once archived).
- `catalyst-cross-bounded-context-ports` — the sibling pattern for GENUINE cross-BC dependencies;
  read it to confirm a dependency is intra-BC (this skill) and not cross-BC (that skill) before
  choosing either.
- `catalyst-project-structure` — general layer/placement decision trees; this skill specializes the
  "where does a provider-scoped implementation go" question.
