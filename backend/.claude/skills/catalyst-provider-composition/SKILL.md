---
name: catalyst-provider-composition
description: >
  Provider composition by code — the pattern for hand-wiring which concrete implementation of a
  bounded context's own abstract port (e.g. a storage/mailer/queue provider) is bound in a given
  project, WITHOUT the bounded context's core knowing any concrete provider class. Provider choice
  is a PER-PROJECT CODE DECISION made once in `@config/<bc>/` — NOT a runtime env-var
  switch. Trigger: a BC needs a Local/Azure/AWS/S3/SES-style provider (including a request phrased
  as "switch by env var" — steer it to hand-wiring instead); a `.module.ts` computes
  `useClass: isX ? ConcreteA : ConcreteB` from `process.env`; a third-party SDK import (Azure, AWS,
  GCP) risks leaking into a BC's public barrels and being pulled into the boot graph even when
  unused; deciding where a provider-specific adapter submodule should live; wiring a new
  `@config/<bc>/` composition point; adopting an available-but-unwired provider
  submodule; a deployment that must serve SEVERAL adapters of one port at once, chosen per call by
  data the caller declares (the `@config/mailbox` dispatcher). Established by
  `extract-storage-account-azure-adapter` (2026-07); hand-wiring adopted
  by `hand-wire-storage-provider` (2026-07). NOT for cross-BC ports (→
  `catalyst-cross-bounded-context-ports`) — this pattern is INTRA-BC: the provider implements the
  BC's OWN port, it does not bridge two bounded contexts. NOT for uploading, storing or signing
  files from another BC through the storage-account ports (→ `catalyst-storage-account`).
license: MIT
metadata:
  author: aurora
  version: '2.0'
  auto_invoke: >
    A BC has 2+ concrete implementations of one abstract port and needs one bound per project
    (even if the request is phrased as "select by env var" — redirect to hand-wiring); a
    third-party SDK (Azure/AWS/GCP/…) is imported by a BC's core barrels; designing a
    `@config/*.providers.ts` composition point; adopting an unwired provider submodule.
---

## The problem this pattern solves

A bounded context exposes an abstract port (e.g. `StorageAccountFileManagerService`, an abstract
class used as a DI token) with several concrete implementations — one per provider (Local, Azure,
AWS…). Exactly ONE of them is wired per project; the others stay compiled and tested but unused.
(The exception, when each record declares its own provider, is the dispatcher in
"Several adapters at once" below.)
Provider choice is a **per-project code decision**, not a deployment-time flag — a project either
ships with Local or ships with Azure, chosen by editing one file, not by an env var read at boot.

If the BC's `.module.ts` picks the concrete class itself — env-switched or not:

```ts
// ❌ BEFORE — the BC core owns concrete-provider knowledge
const isAzureProvider = process.env.SOME_PROVIDER_SELECTOR_ENV_VAR === 'azure';
providers: [
  { provide: StorageAccountFileManagerService, useClass: isAzureProvider ? AzureX : LocalX },
];
```

Three problems compound:

1. **Adding a provider re-touches the BC core** every time (a new `useClass` branch in the module).
2. **A barrel runs in FULL at import time.** If the Azure concrete class lives inside the BC's own
   `infrastructure/index.ts` barrel (next to the Local one), importing that barrel for ANY reason —
   even to reach the Local class — pulls the Azure SDK into the module graph, even when the project
   wires Local. The BC's public surface silently gains a dependency on every provider's SDK.
3. **An env-var switch makes a project-level, code-review-worthy decision into a runtime flag** —
   it can be flipped without a diff, a commit, or a reviewer ever seeing "we now depend on Azure".
   Hand-wiring forces the decision through a PR: the `@config` composition point is the ONE file a
   reviewer reads to know which provider a deployment uses.

## The pattern — three moving parts

```
@app/<bc>/<provider>/              ← 1. Provider-scoped submodule (per non-default provider)
  ├── index.ts                        Own barrel. NEVER re-exported by the BC's core barrels.
  ├── infrastructure/
  │   └── <bc>-<provider>-<x>.service.ts   (+ .spec.ts)
  └── shared/
      └── functions/                 Provider-specific helpers (e.g. credential resolution)

@config/<bc>/                      ← 2. Composition point (folder + barrel, like bullmq/drizzle)
  ├── index.ts                        Re-exports the binding array; consumers import `@config/<bc>`.
  └── <bc>.providers.ts
  Statically imports ONLY the wired provider's classes for THIS project (this repo: Local).
  Exports a `Provider[]` binding array with fixed `useClass` values — no env read, no ternary.
  Non-default providers (e.g. Azure) stay unimported here until a project adopts them.

@api/<bc>/<bc>.module.ts           ← 3. BC composition root (unchanged responsibility)
  Imports the binding array and spreads it into `providers:`. Owns NO concrete-provider knowledge.
```

### 1. Where the provider submodule lives — intra-BC, not a new top-level BC

The provider concrete `extends`/`implements` the BC's OWN abstract port and imports the BC's
`domain`/`shared` barrels. That makes it **infrastructure of the BC**, not a separate bounded
context. Placing it as a sibling top-level `@app/<bc>-<provider>/` would violate **HR-BRIDGES-002**
(enforced by `eslint-plugin-boundaries`, loaded as an oxlint `jsPlugin` in `backend/.oxlintrc.json`):
the boundaries rule captures `bc` from the FIRST `@app/*` segment, and a `<bc>-<provider>` submodule
whose `infrastructure/` imports `@app/<bc>/…/domain` would be a cross-`@app` import the linter
blocks. Keeping the submodule at `@app/<bc>/<provider>/` keeps every import same-`bc` — the linter
stays green by construction. See
`catalyst-cross-bounded-context-ports` SKILL.md for when a dependency genuinely IS cross-BC (it
isn't, here — the provider consumes its OWN BC's ports).

### 2. Why the composition point lives at `@config`, not `@api/<bc>/` or `@bridges/`

- **Not `@bridges/`**: bridges mediate CROSS-BC dependencies. Provider selection is intra-BC; routing
  it through bridges would abuse that layer.
- **Not inside `@api/<bc>/<bc>.module.ts` directly** (the OLD approach): that re-couples the BC
  composition root to every concrete provider class, the exact coupling this pattern removes.
- **`@config/<bc>/` is NOT checked by the boundaries linter** (HR-BRIDGES-002 lints only `@app/**`
  plus the Drizzle relations assembly point) and carries no HR `byPath` glob — it is the one
  legitimate seam where concentrating concrete-provider knowledge from multiple `@app/<bc>/*`
  submodules is intentional, not a layering violation.

Mirror the existing `@config/{bullmq,drizzle,mailer}` convention: a hand-written FOLDER under
`@config/` with its own `index.ts` barrel (e.g. `@config/storage-account/` holding
`storage-account.providers.ts` + spec), re-exported from `@config/index.ts` for discoverability.

**Import gotcha**: `tsconfig.json` maps `"@config/*": ["./src/@config/*"]` — a WILDCARD pattern only.
There is no bare `"@config"` mapping, so `import { x } from '@config'` does NOT resolve (TS2307 at
build time even though the root barrel technically re-exports it). Consumers import the folder
barrel, same as `bullmq`/`drizzle`: `import { storageAccountProviderBindings } from
'@config/storage-account'`. The `@config/index.ts` re-export still matters for
discoverability/consistency, but it is not itself an importable specifier.

### 3. Hand-wired registration (decided trade-off — do not "fix" into an env-var switch or lazy import)

```ts
// @config/storage-account/storage-account.providers.ts — this repo wires Local.
export const storageAccountProviderBindings: Provider[] = [
  { provide: StorageAccountFileManagerService, useClass: StorageAccountLocalFileManagerService },
  {
    provide: StorageAccountSharedAccessSignatureService,
    useClass: StorageAccountLocalSharedAccessSignatureService,
  },
];
```

Only the wired provider's classes are imported — Azure's are not imported here at all, so the SDK
dependency is confined to `@app/<bc>/azure` (imported only by its own specs), out of both the BC
core's public barrels AND the composition point. That is the architectural win: **no** provider
class the project doesn't use is ever reachable from the boot graph.

**Swap recipe — adopting a different provider (e.g. Azure) in a project:**

1. Replace the Local imports at the top of `@config/<bc>.providers.ts` with the target provider's
   classes (e.g. `StorageAccountAzureFileManagerService`, `StorageAccountAzureSharedAccessSignatureService`
   from `@app/storage-account/azure`).
2. Replace the `useClass` values in the binding array with those classes.
3. That's the whole change — the BC core, its ports, and `StorageAccountModule` need no edits.
4. Commit it. The provider choice is now this project's decision, visible in the diff/PR.

If you find yourself reintroducing `process.env` + a ternary/switch here, that is reopening a
decided trade-off (this change: `hand-wire-storage-provider`, 2026-07) — don't, without a new design
discussion. Lazy dynamic import (`await import()`) was also considered and rejected for the earlier
env-switched version; it is even less relevant now that only one provider is imported at all.

## Several adapters at once: the per-mailbox dispatcher

Everything above binds ONE implementation per project. That fits a provider that is a property of
the deployment (where files are stored). It does not fit a provider that is a property of each
record: one deployment reads a Microsoft 365 mailbox and an IMAP mailbox side by side, because each
`tools` mailbox row declares its own. The worked example is `@config/mailbox/`.

```ts
// @aurora/modules/mailbox/mailbox-reader.types.ts — the PORT names its providers, never a library
export const MAILBOX_PROVIDER = {
  MICROSOFT_365: 'MICROSOFT_365',
  IMAP: 'IMAP',
  GOOGLE: 'GOOGLE',
} as const;
export type MailboxProvider = (typeof MAILBOX_PROVIDER)[keyof typeof MAILBOX_PROVIDER];
// MailboxConnection carries `provider: MailboxProvider`, so every call declares its own.

// @config/mailbox/mailbox-reader-dispatcher.service.ts — the ONLY class that names the adapters
this.adapters = {
  [MAILBOX_PROVIDER.MICROSOFT_365]: microsoft365,
  [MAILBOX_PROVIDER.IMAP]: imap,
  [MAILBOX_PROVIDER.GOOGLE]: google,
}; // Record<MailboxProvider, MailboxReaderService>

listMessages(connection, folder) {
  return this.adapters[connection.provider].listMessages(connection, folder);
}

// @config/mailbox/mailbox-reader.module.ts — fixed binding, no env read, no ternary
export const mailboxReaderProviderBindings: Provider[] = [
  Microsoft365MailboxReaderService,
  ImapMailboxReaderService,
  GoogleMailboxReaderService,
  { provide: MailboxReaderService, useClass: MailboxReaderDispatcherService },
];
```

Rules of the pattern:

- **The port declares the provider set** as a const map (same shape as its error codes). It names
  providers, never a library or protocol type, so the isolation guard may allow the names while it
  still forbids adapter imports and library types on the port's surface.
- **The `Record<Provider, Port>` is the completeness check.** Adding a provider without registering
  its adapter fails `tsc` in the dispatcher, so the build is the proof. Do not add a
  `// @ts-expect-error` proof to a spec: Vitest does not type-check specs, so it proves nothing.
- **Selection is data the caller declares** (`connection.provider`), never an environment variable
  and never a runtime switch. The consumer still injects only the port.
- **The dispatcher forwards unchanged**: no try/catch, no wrapping, and no fallback for an unknown
  provider. The provider type is closed, and a silent fallback would hide a type error.
- **Inject adapters with `@Inject(<AdapterClass>)` typed as the port.** The dispatcher then accepts
  plain fakes in its spec, with no cast.

Barrel isolation changes shape here. The one-adapter rule keeps unwired adapters out of `@config`;
with a dispatcher every adapter IS wired, so `@config/<bc>` imports each adapter sub-barrel (and
loads each adapter's SDK at boot). The invariant moves to the PORT: its barrel and source files
import no adapter and no mail library (the one allowed type is the platform mailer's `TransportType`), and each adapter sub-barrel exports only its adapter. Guard it by
making each SDK throw on load and importing the port barrel (`vi.doMock` + `vi.resetModules()` when
the same spec also imports the sub-barrel). `@config/<bc>` is the composition seam and stays out of
that guard.

### Descriptors: the data side of the same pattern

The `tools` mailbox catalog needs more than a reader per provider: for each provider it needs the
secret's parser and template (and, outbound, a transport factory). Those are descriptor records, one
per provider, exported beside each adapter:

```ts
// @aurora/modules/mailbox/mailbox-reader.types.ts
interface MailboxInboundSecretDescriptor { parse(secret: string): void; template: string }
interface MailboxOutboundDescriptor {
  parse(secret: string): void;       // the same function createTransport runs first
  template: string;
  createTransport(connection: MailboxOutboundConnection): TransportType; // @nestjs-modules/mailer
}
```

`@config/mailbox/mailbox-catalog-providers.service.ts` gathers them in two total records,
`Record<MailboxProvider, MailboxInboundSecretDescriptor>` and
`Record<MailboxOutboundProvider, MailboxOutboundDescriptor>`, and exposes them through
`MailboxCatalogProviders`, an abstract class declared in the port folder and bound in
`@config/mailbox/mailbox-catalog-providers.module.ts` with a fixed `useClass`. `@app/tools` injects
the abstract class, so it imports no adapter and no `@config` (HR-PORTS-001). The port surface may
name `TransportType` because it is the platform mailer's own contract, not a mail-library type;
nodemailer and Graph types stay inside the adapter sub-barrels.

### The outbound side

Outbound providers are a separate closed set, `MAILBOX_OUTBOUND_PROVIDER` (`SMTP`, `MICROSOFT_365`,
`GOOGLE`), because SMTP sends but is not read and IMAP reads but does not send. Each lives in its own
sub-barrel under `@aurora/modules/mailbox/outbound/{smtp,microsoft-365,google}/` and exports only its
descriptor. `MICROSOFT_365` and `GOOGLE` reuse the inbound parser and template (one secret serves both
directions); `MICROSOFT_365` sends through a custom nodemailer transport
(`Microsoft365GraphTransport`) built on the shared Graph request helper and token cache, `GOOGLE`
through nodemailer SMTP with OAuth2 service-account auth. The sender is not composed here: `tools`'
`ToolsMailboxSenderService` registers one transporter per mailbox in the platform `MailerService`
from the descriptor's `createTransport` (see `catalyst-tools`, section mailbox).

### System mail: swapping the global transport

System mail is the ONE-provider-per-project case of this skill, not the dispatcher case.
`@config/mailer/mailer-transport.module.ts` binds the core-back abstract `MailerTransportService` to
`MailerSMTPTransportService` with a fixed `useClass`. A company that runs only on Microsoft Graph
swaps that one `useClass` for a Graph transport service of its own, built on the shared Graph
transport (`Microsoft365GraphTransport` in `@aurora/modules/mailbox/outbound/microsoft-365/`),
following the swap recipe in § 3: replace the import and the `useClass`, nothing else. **That Graph
transport service does not exist yet**: this repository ships only the SMTP one, and the catalog's
outbound transports serve mailbox rows, not system mail.

## Available capability ≠ dead code

An unwired provider submodule (e.g. `@app/storage-account/azure` in this repo) is compiled, linted,
and covered by its own passing tests, but imported by NOTHING outside those tests — no other
provider's SDK loads at boot. A reviewer or a dependency-pruning pass scanning for "unused code" WILL
find it unreferenced from `@config` or the BC core. **That is the design, not a leak**: it is a
DELIBERATE available capability for a project that later chooses that provider, documented as such in
the owning spec (`openspec/specs/<bc>-provider-selection/spec.md`) and here. Do NOT delete it, and do
NOT flag it in a review as dead code — that is exactly the mistake a prior (non-catalyst) codebase
made with an equivalent Azure adapter before this pattern existed. If a submodule is genuinely no
longer wanted, that is a deliberate removal decision made by the team, not an automatic cleanup.

## Barrel-isolation invariant (the property that makes this worth doing)

The BC's own `infrastructure/index.ts` / `shared/index.ts` barrels — AND the `@config` composition
point — must **NEVER** import anything from a non-wired provider submodule. A barrel executes in FULL
at import time — one re-export line, or one stray import in `@config`, silently reintroduces the SDK
into every consumer. Guard this with a Vitest test that makes the SDK module throw the instant it's
imported, then asserts importing the core barrels AND the composition point does not throw:

```ts
// storage-account-azure-sdk-isolation.spec.ts
vi.mock('@azure/storage-blob', () => {
  throw new Error('@azure/storage-blob must not be reachable through the storage-account BC core barrels');
});

describe('storage-account core barrels stay Azure-SDK-free', () => {
  // Dynamic import, not require(): Vitest's require shim only resolves Node's own CJS
  // extensions and does not know the `@app`/`@config` path aliases — both are
  // vite-tsconfig-paths/esbuild concerns that only a real `import()` goes through.
  it('does not pull @azure/storage-blob when importing the file-manager barrel', async () => {
    await expect(import('@app/storage-account/file-manager/index.js')).resolves.toBeDefined();
  });

  it('does not pull @azure/storage-blob when importing the @config composition point', async () => {
    await expect(import('@config/storage-account/index.js')).resolves.toBeDefined();
  });
});
```

Guarding `@config` too is new as of `hand-wire-storage-provider` (2026-07): before hand-wiring,
`@config` intentionally imported both providers (static registration, see § 3), so it was EXCLUDED
from this test on purpose. Hand-wiring inverted that — `@config` now imports only the wired
provider's classes, so it must be as SDK-free as the core barrels whenever the wired provider isn't
the SDK-bearing one. If you add a new `@config/<bc>.providers.ts`, add its require to this same test.

This test is a regression NET, not a one-off assertion: verify it actually fails before trusting it —
temporarily re-add the offending import, confirm the test throws, then revert. A test that can't be
observed to fail is not proof of anything.

## Testing the composition point

Because the binding is hand-wired (fixed `useClass`, no env read), the spec is a plain import — no
module-isolation dance is needed (that machinery was for re-testing an env-frozen module value
per case; there is only one case now). Assert two things: (1) each token binds via `useClass` to the
expected concrete class, and (2) constructing the bound classes never throws with no other-provider
env/config present — proving the wired provider has no hidden dependency on the unwired one's
configuration:

```ts
// storage-account.providers.spec.ts
import { storageAccountProviderBindings } from './storage-account.providers';

it('binds both tokens to the Local classes', () => {
  expect(findClassBinding(storageAccountProviderBindings, StorageAccountFileManagerService).useClass.name)
    .toBe('StorageAccountLocalFileManagerService');
});

it('constructing the bound classes never throws with no Azure env present', () => {
  delete process.env.AZURE_STORAGE_ACCOUNT_CONNECTION_STRING;
  expect(() => new fileManagerBinding.useClass()).not.toThrow();
});
```

Do not resurrect env-switching test cases (a provider-selector env var set to `azure`, mixed-pair assertions)
just because an older version of this composition point had them — with hand-wiring there is only
one binding to assert, and a "never mixed" invariant is trivially true by construction (there is no
branch that could produce a mix).

## Sanity-boot verification without a live app

A full `app.listen()` boot needing Postgres/env is often unavailable in CI-less or sandboxed
contexts. NestJS evaluates a `@Module()`'s `providers:` array (here, the spread of the binding array)
at MODULE-DECORATION time — i.e. the instant the module FILE is imported, before any DI container
starts. That makes dynamically `import()`-ing the composition root (with the SDK mocked to throw) an
equivalent proof that boot never reaches an unwired provider's SDK, including when the BC module
transitively imports `@aurora/shared.module` → `@aurora/modules/authentication` (any `@Auth`-guarded
surface): Vitest resolves the real `jose`/`jwks-rsa` ESM chain natively, so that import needs no
fallback. Prefer testing the composition point in isolation (previous section) plus the
barrel-isolation test when the full module graph is not the property under test — together they
cover the same property (the wired provider needs no other-provider config; the unwired provider's
SDK is unreachable through the BC core or `@config`) with a narrower, faster suite.

## Checklist for adopting or adding a provider (e.g. switching to Azure, or adding AWS S3)

1. **Adopting an existing unwired submodule** (e.g. Azure is already there): follow the swap recipe
   in § 3 — replace imports + `useClass` values in `@config/<bc>.providers.ts`. No new submodule
   needed.
2. **Adding a brand-new provider** (e.g. AWS S3 alongside Local/Azure): create `@app/<bc>/<new-provider>/`
   mirroring the existing provider submodule's shape (own barrel, `infrastructure/`,
   `shared/functions/` if it needs provider-specific helpers).
3. Either way, `@config/<bc>.providers.ts` imports and wires EXACTLY the classes for the chosen
   provider — no ternary, no env read, no leftover import of the provider you're moving away from.
4. Do NOT touch the BC's core barrels, the abstract ports, or `@api/<bc>/<bc>.module.ts` beyond what
   it already consumes (the binding array spread).
5. Update the composition-point spec for the new binding; extend the barrel-isolation spec's SDK-mock
   test if the newly-wired provider carries its own third-party SDK (the mock should now throw for
   whichever SDK is NOT wired, to prove the unwired one truly stays out of the graph).

## References

- Established by: `openspec/changes/archive/extract-storage-account-azure-adapter/` (submodule
  extraction). Hand-wiring adopted by `hand-wire-storage-provider` (2026-07, direct-path change —
  see `openspec/specs/storage-account-provider-selection/spec.md` for the current requirements).
- `catalyst-cross-bounded-context-ports` — the sibling pattern for GENUINE cross-BC dependencies;
  read it to confirm a dependency is intra-BC (this skill) and not cross-BC (that skill) before
  choosing either.
- `catalyst-project-structure` — general layer/placement decision trees; this skill specializes the
  "where does a provider-scoped implementation go" question.
