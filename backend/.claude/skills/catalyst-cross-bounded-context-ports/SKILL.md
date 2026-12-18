---
name: catalyst-cross-bounded-context-ports
description: Canonical Hexagonal pattern for cross-bounded-context dependencies in the Aurora Catalyst backend. Applies whenever code from one BC needs to read from or write to another BC. Trigger keywords - "cross-bc", "BC depends on", "iam needs from o-auth", "consume service from another BC", "imports OAuthModule", "OtherModule cross-bc". Also fires as antipattern detection whenever `imports: [OtherBoundedContextModule]` or mass `exports: [...XServices]` appear in new code — both are rejected by this skill.
---

# Cross-Bounded-Context Ports — Aurora Catalyst canonical pattern

## When to use this skill

Apply the pattern **every time** code in one bounded context (BC) needs to access data or services from ANOTHER BC. Examples:

- `iam` needs to read applications of an `OAuthClient` in order to compute `dApplicationCodes` → port `IIamClientReader`.
- `message` needs to validate that the recipient is an active `IamAccount` → port `IMessageAccountReader` declared in message (the BC prefix prevents collisions with iam's own internal account reader).
- `whatsapp` needs to publish an event that `iam` consumes → different pattern (events), out of scope here.

**Do NOT apply when**:

- The access is WITHIN the same BC (handler→service, service→repo) → use plain NestJS DI.
- The access is to an upstream framework abstraction (`CoreGetLangsService`) → already wired in `SharedModule`.
- The communication is asynchronous via events → use `EventEmitter2` with typed event payloads.

## The architectural rule

> **Nothing under `@app/<bc>/` may import from another `@app/<other-bc>/`. All cross-BC code lives under `@bridges/<bc>/`.**

`@bridges/<bc>/` is **part of that BC** — it's the BC's outward-facing slice (the contracts it declares as a consumer + the contracts it offers as a supplier). `@app/<bc>/` is the BC's internal slice (handlers, services, repositories, models). Together they ARE the BC.

Cross-BC TypeScript imports happen exclusively between `@bridges/<bc>/` directories. The internal `@app/<bc>/` of each BC stays pure — it imports from itself or from `@bridges/<same-bc>/`, never from `@app/<other-bc>/`.

This rule is **enforceable by linter** with a single regex.

## Canonical structure — 4 files per dependency

```
backend/src/
├── @bridges/<consumer-bc>/<feature>/ports/
│   ├── <consumer-bc>-<thing>.port.ts                   ← interface + DTO (consumer's outward face)
│   ├── <consumer-bc>-<thing>.token.ts                  ← Symbol DI token
│   └── index.ts                          ← barrel
│
├── @bridges/<supplier-bc>/<module>/adapters/
│   └── <supplier-bc>-<thing>.adapter.ts  ← implementation (supplier's outward face)
│
└── @bridges/
    ├── bridges.module.ts                 ← composition root (@Global)
    └── <consumer-bc>-<thing>.bridge.ts   ← provider entry that wires port↔adapter
```

### 1. Port (consumer's outward face)

`@bridges/<consumer-bc>/<feature>/ports/<consumer-bc>-<thing>.port.ts`:

```ts
export interface <Consumer><Thing>Result {
  // MINIMAL shape the consumer actually uses.
  // NOT the full model of the supplier.
}

export interface I<Consumer><Thing> {
  <readMethod>(<inputs>): Promise<<Consumer><Thing>Result>;
}
```

`@bridges/<consumer-bc>/<feature>/ports/<consumer-bc>-<thing>.token.ts`:

```ts
export const <CONSUMER>_<THING> = Symbol('<CONSUMER>_<THING>');
```

### 2. Adapter (supplier's outward face)

`@bridges/<supplier-bc>/<module>/adapters/<supplier-bc>-<thing>.adapter.ts`:

```ts
@Injectable()
export class <Supplier><Thing>Adapter implements I<Consumer><Thing> {
  constructor(private readonly <supplierService>: <SupplierService>) {}

  async <readMethod>(<inputs>): Promise<<Consumer><Thing>Result> {
    const raw = await this.<supplierService>.main(...);
    // map the supplier's raw model to the consumer's DTO
    return { /* consumer shape */ };
  }
}
```

The adapter imports the supplier's internal service from `@app/<supplier-bc>/...` — this is **intra-BC** (both `@bridges/<supplier-bc>/` and `@app/<supplier-bc>/` are the same BC). For NestJS DI to inject it, `<SupplierBc>Module` MUST export that single service (curated, not `[...XServices]` wholesale).

> **Curated export trade-off (acknowledged):** exporting the internal service means ANY module that imports `<SupplierBc>Module` can technically `@Inject(<SupplierService>)` and bypass the port. That's a soft leak. It is accepted in this pattern because:
>
> 1. The export list is **surgical**: only the exact services bridge adapters need. Reviewers can spot a wholesale `...XServices` export instantly.
> 2. Code review is the primary defense. The only LEGITIMATE consumers of a supplier's internal service are bridge adapters in `@bridges/<supplier-bc>/`, or in `@bridges/<consumer-bc>/` under the E3 exception below. Any other injection is a port-bypass and must be rejected at review time.
> 3. The alternative (stricter encapsulation) requires registering the adapter inside `<SupplierBc>Module` itself and exporting ONLY the adapter — see "Alternative pattern: zero-leak" near the end of this document for the full trade-off.

#### Exception — the supplier ships in a package the consumer is not part of (HR-BRIDGES-003, E3)

A BC imports only BCs that are always present where it is installed. When the supplier ships in a `catalyst add` package that can be installed without the consumer (`iam` ships in `identity`; its consumers ship in other packages), an adapter in `@bridges/<supplier-bc>/` would make the base package import the optional one, and an application with only the base package would not compile.

In that case:

- The adapter lives in the consumer's territory: `@bridges/<consumer-bc>/<feature>/adapters/<supplier-bc>-<thing>.adapter.ts` (supplier prefix kept, as everywhere).
- `<SupplierBc>Module` exports only the internal service the adapter injects (the curated export above). Zero-leak does not apply, because it registers the adapter inside the supplier module.
- `BridgesModule` registers the adapter and its bridge, as in the canonical pattern. The consumer's package installer adds both.

Which package carries a BC is read from the `PACKAGES` catalog in `packages/cli/src/generator/domain/config.ts` (`packageFolder`, `members`), never inferred. If a BC is in no package and nobody has said whether it will ship in one, ask the developer before placing the adapter.

Live example: `@bridges/business-partner-portal/country/adapters/` (the portal consumes `common`, which ships in another package).

A real foreign key between two BCs' tables (YAML relationship without `avoidConstraint: true`) is not a port: the generated `infrastructure/drizzle/*.schema.ts` may import the supplier's table under HR-BRIDGES-003 E4, only when the supplier is always installed with the consumer (otherwise declare `avoidConstraint: true`). Live example: legal entity → `tools` mailbox.

### 3. Bridge entry

`@bridges/<consumer-bc>-<thing>.bridge.ts`:

```ts
import { <CONSUMER>_<THING> } from '@bridges/<consumer-bc>/<feature>/ports/<thing>.token';
import { <Supplier><Thing>Adapter } from '@bridges/<supplier-bc>/<module>/adapters/<consumer-bc>-<thing>.adapter';
import { Provider } from '@nestjs/common';

export const <consumer><Thing>Bridge: Provider = {
  provide: <CONSUMER>_<THING>,
  useExisting: <Supplier><Thing>Adapter,
};
```

### 4. Registration in `BridgesModule`

`@bridges/bridges.module.ts`:

```ts
@Global()
@Module({
  imports: [<SupplierBc>Module /*, other supplier modules */],
  providers: [
    <Supplier><Thing>Adapter,
    <consumer><Thing>Bridge,
    // ... other adapters + bridges
  ],
  exports: [
    <CONSUMER>_<THING>,
    // ... other tokens
  ],
})
export class BridgesModule {}
```

**Important**: the supplier module must export the internal service the adapter needs (curated, NOT `[...XServices]` wholesale).

## Port variants: read vs write (and a third, platform-capability read variant)

All three variants share the identical 4-file shape above. What differs is **the DTO inside the port** — and the DTO's ownership decides **where the port file lives**.

> **The placement rule:** the port lives where its DTO lives.

The canonical structure diagram at the top of this skill is correct for read ports. For write ports with upstream-typed DTOs, the `<consumer-bc>` slot in the port path is replaced by `<supplier-bc>` — see below. A third variant — the **platform-capability read port** — also relocates a READ port's DTO slot to `<supplier-bc>`, but for a different reason than write ports (see below).

### Read port — the consumer projects what it needs

The port returns a DTO shaped to the consumer's vocabulary, not the supplier's. The adapter translates the supplier's internal model into that DTO — flattening relations, renaming fields, dropping what the consumer does not need. This is the **Anti-Corruption Layer**: if the supplier renames `applications` to `apis` tomorrow, only the adapter breaks; the consumer is shielded.

The DTO is consumer-shaped → **the port file lives in the consumer's territory** (`@bridges/<consumer-bc>/<feature>/ports/`). Hand-write the DTO next to the port, with the `<Consumer><DescriptiveName>` prefix per the naming table.

Canonical example: `IIamClientReader.findByIdWithApplications()` returns `IamClientWithApplications` (`id` + `applicationCodes` only) — fully detailed in the walkthrough below.

### Write port — the consumer relays data to the supplier

The consumer has no domain vocabulary for the resource being written; it is orchestrating data into a supplier that owns it semantically. The DTO IS the supplier's input contract — **reuse it as-is from upstream** rather than re-declaring it locally. Hand-writing a near-duplicate DTO offers no Anti-Corruption value here (there is no projection to do) and introduces drift when the supplier's input contract evolves.

Where to source the upstream type, in order of preference:

1. **`@aurorajs.dev/core-back` framework types** (`SeederBoundedContext`, `SeederPermission`, `RepositoryOptions`). Framework-level, purpose-built for cross-cutting flows. Pick this when available.
2. **The supplier's GraphQL `*Input` type** from `@api/graphql` (e.g. `IamCreatePermissionInput`). Already the shape the supplier's own handlers accept.
3. **The supplier's domain DTO** if one exists. Rare.

The DTO is supplier-shaped → **the port file lives in the supplier's territory** (`@bridges/<supplier-bc>/<resource>/ports/`), next to the adapter under `<resource>/adapters/`. The port is essentially the supplier's driving interface for cross-BC writes — a single contract that any consumer in the project can inject by token. Naming follows the supplier (`tools-key-value-seeder.port.ts` under `@bridges/tools/key-value/ports/`), not the consumer.

The adapter is a pass-through with no mapping. **Naming exceptions for write ports**:

- Port file/token: **supplier-prefixed** (matches its directory), not consumer-prefixed.
- DTO: imported verbatim from upstream, carries NO `<Consumer>` prefix at all.
- Port interface (`I<Supplier><Thing>` like `IToolsKeyValueSeeder`) and bridge entry still follow their normal naming, anchored on the supplier.

A write port fits data the supplier must STORE or ACT ON for the caller. Registering a BC's own IAM bounded context and permissions is a hand-off with no answer, so it is not a write port: see "Declaration and collector vs port".

Canonical example — a BC's bootstrap seeder (`business-partner-portal`, `o-auth`) needs `tools` to store its key-values:

```ts
// Port — @bridges/tools/key-value/ports/tools-key-value-seeder.port.ts
import type { ToolsCreateKeyValueInput } from '@api/graphql.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';

export interface IToolsKeyValueSeeder {
  seedAll(items: ToolsCreateKeyValueInput[], options: RepositoryOptions): Promise<void>;
}
```

The adapter (`ToolsKeyValueSeederAdapter`, in `@bridges/tools/key-value/adapters/`) wraps `ToolsCreateKeyValuesHandler` and passes `options` through as `repositoryOptions`. The IAM writers (`IAM_BOUNDED_CONTEXT_WRITER`, `IAM_PERMISSION_WRITER`, under `@bridges/iam/`) are the second live example: `hub` relays per-app rows that belong to IAM, inside its own transaction.

Token, bridge entry, and `BridgesModule` registration follow the canonical pattern — only the DTO source and the port's file location differ.

### Platform-capability read port — supplier publishes an open-host contract

A third variant, distinct from both above: a **read** port whose DTO is consumer-agnostic AND whose supplier is a **platform-capability BC** (one that offers a reusable, cross-cutting capability to ANY other BC — e.g. `tools`, not a peer domain BC like `iam` or `o-auth`). Normative spec: `openspec/specs/cross-bc-ports/spec.md`, requirement "Platform-capability supplier-territory read port (open-host variant)".

Two conditions must BOTH hold, or this variant does not apply — default back to the canonical read port:

1. **The contract is consumer-agnostic.** Every method discriminates the caller purely by a parameter (typically `entityType`), not by a consumer-specific shape. The DTO is a minimal snapshot — no consumer projects it differently from any other consumer.
2. **The supplier is a platform-capability BC.** It exists to be consumed by arbitrary other BCs, not to serve one peer relationship (contrast: `o-auth` serving `iam` in the walkthrough below IS a peer relationship — that stays a canonical read port even though the DTO is a projection).

When both hold, the **supplier** owns the one contract every future consumer shares — this is the open-host / published-language shape from DDD (Evans): the supplier publishes and evolves a single translated contract instead of accepting bespoke DTOs per consumer. Concretely:

- Port + token + barrel live in the **supplier's** territory: `@bridges/<supplier-bc>/<feature>/ports/`, not any consumer's.
- Naming anchors on the **supplier**, mirroring the write-port naming exception: port file `<supplier-bc>-<thing>.port.ts`, token `<SUPPLIER>_<THING>`, interface `I<Supplier><Thing>`, DTO `<Supplier><DescriptiveName>` (supplier-prefixed, NOT consumer-prefixed — there is no single consumer to prefix for).
- The Nth adopter injects the SAME token — zero new port, zero new token, zero new bridge provider, zero edit to `bridges.module.ts`. This is the entire payoff over the canonical read port: adoption cost drops from "write 4 files + edit a composition root" to "inject an existing token."
- The adapter still lives in the supplier's `adapters/` sub-barrel and is still wired via `useExisting` in a bridge provider — identical wiring mechanics to the other two variants. Only the DTO/port placement differs.

**Precedents in this repo:**

- `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` (`@bridges/tools/custom-field-entity/ports/`) — a **write** port that happens to already sit in supplier territory (write ports always do); cited here because it establishes `tools` as a platform-capability BC publishing stable tokens.
- `TOOLS_KEY_VALUE_CONFIG` (`@bridges/tools/key-value/ports/`) — a platform **read** port for runtime config, consumer-agnostic by key.
- **Worked example**: `TOOLS_CUSTOM_FIELD_DEFINITION_READER` (`@bridges/tools/custom-field/ports/tools-custom-field-definition-reader.port.ts`, interface `IToolsCustomFieldDefinitionReader`, DTO `ToolsCustomFieldDefinitionSnapshot`) — relocated from a consumer-territory port (`@bridges/iam/custom-field/`, named after a since-reverted `iam/tag` pilot) once its zero-`iam`-specificity became undeniable: every method already took `entityType` as a parameter, so the "consumer" framing was never true — it named a placement accident, not a design constraint. See `openspec/changes/archive/open-host-custom-field-reader-port/` (once archived) for the full relocation.

**What this variant does NOT authorize:** relocating a genuinely consumer-shaped read port (an ACL projection, like `IamClientWithApplications` in the walkthrough below) just because its supplier happens to be reusable. The test is the DTO's shape, not the supplier's popularity — a projection that flattens/renames/drops fields for ONE consumer's vocabulary stays a canonical read port in that consumer's territory, even if `tools` or another platform BC is the supplier.

### Choosing between them

> **Does the consumer have its own vocabulary for this resource?**
>
> - **Yes** — the consumer reduces, flattens, or renames the supplier's model → write a custom DTO in the **consumer's** territory next to the port. **Read port.**
> - **No, AND the supplier is a platform-capability BC with a consumer-agnostic contract** (every method parameterized by something like `entityType`, DTO is a bare snapshot) → the supplier publishes the one shared contract. **Platform-capability read port**, port in **supplier's** territory.
> - **No** (the consumer relays data that semantically belongs to a peer supplier, no platform-capability angle) → reuse the supplier's or framework's existing type, and place the port in the **supplier's** territory. **Write port.**

When in doubt: writes default to **write port** (reuse upstream, port in supplier territory); reads default to **read port** (hand-write DTO, port in consumer territory) unless both platform-capability conditions above hold. Mixing within the same port (e.g. a method that both reads-projecting and writes-relaying) is a smell — split it.

**Scaffold-declared token.** When scaffold code (`@aurora/modules`, `@config`) must consume a capability a package implements, declare the port and its token in the scaffold and bind it with a bridges provider of the package that owns the implementation (references: `AUDITING_HTTP_MONITOR` bound by the `tools` package, and `ACCOUNT_LOADER`).

## Declaration and collector vs port

A port answers a question at runtime. A declaration hands data over and expects no answer. Pick by what the dependency does, not by which BC receives the data.

| The BC... | Use | Example |
|---|---|---|
| only HANDS data to another BC and reads nothing back | a declaration provided in its own module, and a collector in the receiver | every BC registers its IAM bounded context and permissions; BCs contribute report cubes; BCs declare their BullMQ queues (`QueueDeclarationModule.forFeature`, collected by `queue-manager`; see `backend/src/@aurora/modules/queue-declaration/README.md`) |
| NEEDS an answer while serving a request | a port in `@bridges/` and an adapter in the supplier (HR-BRIDGES-002) | `o-auth` reads the impersonation deny-list through `TOOLS_KEY_VALUE_CONFIG` |

**Registration with IAM (the declaration case).**

- The contributing BC provides `{ provide: BoundedContextDeclaration, useValue: new BoundedContextDeclaration(boundedContexts, permissions) }` in its own module, built from its `@app/<bc>/<bc>.seed.ts`. `BoundedContextDeclaration` is a framework class from `@aurorajs.dev/core-back`.
- `IamBoundedContextDeclarationCollector` (`@app/iam/shared/services/`) finds every instance through `DiscoveryService.getProviders()` and an `instanceof` check. At `onApplicationBootstrap` it upserts all bounded contexts in one statement, awaits it, then upserts all permissions in one statement. One merged upsert per table means a permission name declared twice fails the boot instead of silently re-parenting.
- Without IAM nothing collects the declarations and they stay inert. The contributing BC imports core-back only, so no port, token, adapter or bridge provider exists for this hand-off and no cycle can form between the BC and identity. HR-BRIDGES-002 is honored, not amended.

**Queue declarations (the same case).** A BC that owns BullMQ queues imports `QueueDeclarationModule.forFeature(declarations)` (`@aurora/modules/queue-declaration/index.js`) in its own queue module, with name, concurrency and completed/failed retention built from the constants that register the queue and configure its worker. `queue-manager` collects them through `DiscoveryService` and builds its registry; it lists no queue of another BC, and a duplicate name fails the boot. The contribution must be a static `useValue`. Without `queue-manager` the declaration stays inert. What belongs in the module and what does not: `backend/src/@aurora/modules/queue-declaration/README.md`.

**What the declaration does not give.** The collector writes every bounded context before any permission, and finishes inside its own hook. It does not order itself against the other providers of `IamModule`. Two installed copies of `@aurorajs.dev/core-back` make every declaration invisible to the `instanceof` check, and the visible symptom is an IAM with no bounded contexts.

**What stays a port.** When the consumer needs an answer, the dependency is real and stays declared. `o-auth` reads the `tools` key-value store at runtime, so the package that carries `o-auth` carries `tools` too (`catalyst add identity` installs `iam`, `o-auth` and `tools`). Do not turn such a read into a declaration, and do not model a pure data hand-off as a write port.

## End-to-end walkthrough: `iam → o-auth`

The first case that established the pattern. Final state after `establish-cross-bc-ports-pattern` was archived:

```ts
// 1️⃣ Port — @bridges/iam/client/ports/iam-client-reader.port.ts
export interface IamClientWithApplications {
  id: string;
  applicationCodes: string[];      // flattened (not `applications: OAuthApplication[]`)
}

export interface IIamClientReader {
  findByIdWithApplications(id: string): Promise<IamClientWithApplications>;
}
```

```ts
// 1️⃣ Token — @bridges/iam/client/ports/iam-client-reader.token.ts
export const IAM_CLIENT_READER = Symbol('IAM_CLIENT_READER');
```

```ts
// 2️⃣ Adapter — @bridges/o-auth/client/adapters/o-auth-client-reader.adapter.ts
@Injectable()
export class OAuthClientReaderAdapter implements IIamClientReader {
  constructor(private readonly findByIdService: OAuthFindClientByIdService) {}

  async findByIdWithApplications(id: string): Promise<IamClientWithApplications> {
    // Aurora Query DSL: eager-load the `applications` relation.
    const client = await this.findByIdService.main(id, {
      relations: { applications: true },
    } satisfies QueryStatement);
    if (!client) {
      throw new NotFoundException({
        message: `OAuthClient with id: ${id}, not found`,
        translation: 'o-auth.error.clientNotFound',
        placeholders: { id },
      });
    }
    return {
      id: client.id,
      applicationCodes: (client.applications ?? [])
        .map((app) => app?.code)
        .filter((code): code is string => Boolean(code)),
    };
  }
}
```

```ts
// 3️⃣ Bridge entry — @bridges/providers/iam-client-reader.bridge.ts
export const iamClientReaderBridge: Provider = {
  provide: IAM_CLIENT_READER,
  useExisting: OAuthClientReaderAdapter,
};
```

```ts
// 4️⃣ BridgesModule registration — @bridges/bridges.module.ts
@Global()
@Module({
  imports: [OAuthModule],   // supplier export curated: only OAuthFindClientByIdService
  providers: [OAuthClientReaderAdapter, iamClientReaderBridge],
  exports: [IAM_CLIENT_READER],
})
export class BridgesModule {}
```

```ts
// 5️⃣ Consumer: IamCreateAccountHandler
@Injectable()
export class IamCreateAccountHandler {
  constructor(
    ...,
    @Inject(IAM_CLIENT_READER)
    private readonly clientReader: IIamClientReader,
    ...
  ) {}

  async main(currentAccount, payload, handlerMeta?) {
    ...
    const client = await this.clientReader.findByIdWithApplications(payload.clientId);
    const computedApplicationCodes = client.applicationCodes;   // already flattened
    ...
  }
}
```

```ts
// 6️⃣ IamModule — does NOT import OAuthModule. Post-Drizzle-cutover, there is no
// per-BC `forFeature` import: Drizzle repositories are plain providers, wired via
// the generated `...IamRepositories` array (schema + repository classes live under
// @app/iam/<module>/infrastructure/drizzle/).
@Module({
  imports: [SharedModule],
  providers: [...IamHandlers, ...IamServices, ...IamRepositories],
  ...
})
export class IamModule {}
```

```ts
// 7️⃣ OAuthModule — CURATED export
@Module({
  imports: [...],
  providers: [...],
  exports: [OAuthFindClientByIdService],   // NOT [...OAuthServices]
})
export class OAuthModule {}
```

## Naming conventions

| Piece | Convention | Example |
|---|---|---|
| Port file | `<consumer-bc>-<thing>.port.ts` | `iam-client-reader.port.ts` |
| Port interface | `I<Consumer><Thing>` (PascalCase with leading I) | `IIamClientReader` |
| Port DTO | `<Consumer><DescriptiveName>` (consumer-prefixed) | `IamClientWithApplications` |
| Token file | `<consumer-bc>-<thing>.token.ts` | `iam-client-reader.token.ts` |
| Token const | `<CONSUMER>_<THING>` (SCREAMING_SNAKE_CASE) | `IAM_CLIENT_READER` |
| Symbol literal | matches the const exactly | `Symbol('IAM_CLIENT_READER')` |
| Adapter file | `<supplier-bc>-<thing>.adapter.ts` | `o-auth-client-reader.adapter.ts` |
| Adapter class | `<Supplier><Thing>Adapter` (supplier-prefixed) | `OAuthClientReaderAdapter` |
| Bridge file | `<consumer-bc>-<thing>.bridge.ts` | `iam-client-reader.bridge.ts` |
| Bridge const | `<consumer><Thing>Bridge` (camelCase) | `iamClientReaderBridge` |

**Why every identifier carries a BC prefix:** Symbol tokens live in a single global DI namespace; without prefix, `CLIENT_READER` from iam and `CLIENT_READER` from message would collide. Once we prefix tokens, prefixing the surrounding type identifiers (interface, DTO) and file names keeps everything self-disambiguating in grep results and import statements. Only the interface name and DTO need the I-prefix for TypeScript interface convention — the file paths already say where they live.

**Write-port variant — the BC prefix flips to the supplier.** For write ports with upstream-typed DTOs, the port lives in the supplier's territory (see "Port variants"). The `<consumer-bc>-` prefix in the table above becomes `<supplier-bc>-` for the port file, the token file, and the token const. The port interface becomes `I<Supplier><Thing>`. The DTO carries no prefix at all (imported verbatim from upstream). Only the bridge file/const stays consumer-prefixed, because the bridge wires a consumer's intent into the supplier's port. Example: `IToolsKeyValueSeeder` lives at `@bridges/tools/key-value/ports/tools-key-value-seeder.port.ts`; its bridge entry (`toolsKeyValueSeederBridge`) is also supplier-anchored because it serves any consumer.

## Forbidden antipatterns

```ts
// ❌ Directly importing OtherBcModule from your BC module
@Module({
  imports: [SharedModule, OAuthModule],   // ← NO
})
export class IamModule {}

// ❌ Wholesale-exporting every service of the BC
@Module({
  exports: [...OAuthServices],            // ← NO. Export only the services bridge adapters need.
})
export class OAuthModule {}

// ❌ Injecting the supplier's concrete service in a consumer handler
@Injectable()
export class IamCreateAccountHandler {
  constructor(
    private readonly findClientByIdService: OAuthFindClientByIdService,  // ← NO. Inject the port.
  ) {}
}

// ❌ Returning the supplier's full model from the port
export interface IIamClientReader {
  findById(id: string): Promise<OAuthClient>;   // ← NO. Return a DTO with the minimal shape you need.
}

// ❌ Making `@Global()` any module just for convenience
@Global()                                  // ← NO if it isn't a composition root
@Module({...})
export class MyUtilitiesModule {}
```

## Testing

Mock the port directly with an object literal — **much simpler** than mocking the supplier's service:

```ts
beforeEach(async () => {
  const clientReader = {
    findByIdWithApplications: vi
      .fn()
      .mockResolvedValue({ id: CLIENT_ID, applicationCodes: ['APP_A'] }),
  };

  const module: TestingModule = await Test.createTestingModule({
    providers: [
      IamCreateAccountHandler,
      // ... other mocks
      { provide: IAM_CLIENT_READER, useValue: clientReader },
    ],
  }).compile();

  handler = module.get<IamCreateAccountHandler>(IamCreateAccountHandler);
});

it('uses applicationCodes from the port', async () => {
  await handler.main(buildPayload(), buildCaller());
  expect(clientReader.findByIdWithApplications).toHaveBeenCalledWith(expect.any(String));
});
```

You never need to know the signature of `OAuthFindClientByIdService.main(id, constraint, handlerMeta)` or replicate its shape. The port is your contract; mock it directly.

## Explicit decisions — why these are NOT negotiable

- **Adapter on the supplier side, not the consumer side**: the supplier IS responsible for knowing how to translate its own model into the contract that consumers demand (DDD Customer/Supplier). If you put the adapter consumer-side, the consumer imports the concrete service and you reintroduce the coupling you wanted to remove.
- **`useExisting` in the bridge entry, not `useClass`**: `useExisting` reuses the singleton instance of the adapter. `useClass` would create a second separate instance per token injection. Stick with `useExisting`.
- **`@Global()` only on `BridgesModule` and `SharedModule`**: do NOT apply it to any other module out of convenience. Both ARE composition roots; any other use is an antipattern.
- **Minimal consumer DTO for read ports; upstream type verbatim for write ports**: read ports are where the consumer says "this is what I need" — the supplier translates, the adapter does the work, only the adapter breaks if the supplier renames internals. Write ports relay data the supplier owns, so the port DTO IS the supplier's input contract reused as-is (`RepositoryOptions` from core-back, `*Input` from `@api/graphql`); hand-writing a near-duplicate adds drift without ACL value. See "Port variants" above.
- **Adapter is named after the supplier, bridge is named after the consumer**: the adapter file/class says "I am o-auth's client-reader" (`o-auth-client-reader.adapter.ts` / `OAuthClientReaderAdapter`). The bridge entry says "I wire iam's client-reader to its supplier" (`iam-client-reader.bridge.ts` / `iamClientReaderBridge`). This split lets one supplier adapter serve multiple consumer ports without renaming, and lets each consumer's bridge entry sit in their conceptual side of the wiring.

## Alternative pattern: zero-leak (consider for sensitive supplier services)

The canonical pattern above (curated-export variant) is the simplest first cut: registers the adapter in `BridgesModule` and exports the supplier's internal service through the supplier module so the adapter can inject it. The cost is the leak documented above.

The zero-leak variant **keeps the canonical file location** (`@bridges/<supplier-bc>/<module>/adapters/<supplier-bc>-<thing>.adapter.ts` — `@bridges/<bc>/` is part of the BC) but moves the **registration** from `BridgesModule` to `<SupplierBc>Module`. The adapter then becomes intra-module to its supplier, can inject internal services without any export, and the supplier module exports only the adapter itself.

**File location**: identical to canonical. The adapter STAYS at `@bridges/<supplier-bc>/<module>/adapters/`. Do NOT invent a new `@app/<bc>/<module>/cross-bc/` folder — it fragments the convention.

**Registration**: in `<SupplierBc>Module.providers` (not `BridgesModule.providers`).

```ts
// 1️⃣ Adapter — same file path as canonical
// @bridges/<supplier-bc>/<module>/adapters/<supplier-bc>-<thing>.adapter.ts
@Injectable()
export class <Supplier><Thing>Adapter implements I<Consumer><Thing> {
  constructor(private readonly <supplierService>: <SupplierService>) {}
  // ...
}

// 2️⃣ <SupplierBc>Module — imports the adapter from @bridges/<same-bc>/ (intra-BC) and
// registers it. The internal service `<SupplierService>` is NOT exported anywhere.
import { <Supplier><Thing>Adapter } from '@bridges/<supplier-bc>/<module>/adapters/<supplier-bc>-<thing>.adapter';

@Module({
  imports: [...],
  providers: [
    ...,
    <SupplierService>,                   // private to the module (intra-module DI for the adapter)
    <Supplier><Thing>Adapter,            // hand-written cross-BC adapter, registered here
  ],
  exports: [<Supplier><Thing>Adapter],   // ONLY the port-conforming adapter leaves the module
})
export class <SupplierBc>Module {}

// 3️⃣ BridgesModule — imports SupplierModule (to get the exported adapter) and registers ONLY
// the bridge provider that maps the port token to the adapter via `useExisting`.
@Global()
@Module({
  imports: [<SupplierBc>Module],
  providers: [
    { provide: <CONSUMER>_<THING>, useExisting: <Supplier><Thing>Adapter },
  ],
  exports: [<CONSUMER>_<THING>],
})
export class BridgesModule {}
```

**Differences from the canonical pattern:**

| Aspect | Canonical (curated-export) | Zero-leak alternative |
|---|---|---|
| Adapter file location | `@bridges/<supplier-bc>/<module>/adapters/` | **Same** — `@bridges/<supplier-bc>/<module>/adapters/` |
| Adapter registration | `BridgesModule.providers` | `<SupplierBc>Module.providers` |
| Supplier module exports | Curated internal service(s) the adapter needs | Just the adapter |
| `BridgesModule.providers` content | Adapter classes + bridge mappings | ONLY bridge mappings (adapters provided transitively via supplier imports) |
| External access to internal services | Possible if a module imports `<SupplierBc>Module` (controlled by code review) | Impossible — internals stay private |
| Registration topology | Single composition root | Distributed (each supplier registers its own adapters) |

**When to choose zero-leak:**

- Default for new cross-BC dependencies. Most supplier services don't WANT to be exported as a side effect of having a port; the canonical variant accepts the leak only for simplicity.
- Especially valuable when the supplier exposes PII, secrets, or auth state.
- When the curated export list would grow with more consumers.

**When zero-leak is not available:** the supplier ships in a package the consumer is not part of. See "Exception — the supplier ships in a package the consumer is not part of" under section 2.

**When to stay with the canonical pattern:**

- Quick prototype where the supplier module is throwaway.
- Migration cost too high to refactor existing canonical-pattern code (but consider doing it anyway when touching the BC for an unrelated change).

**Migration policy:** when migrating canonical → zero-leak, do it for the entire BC at once (all adapters at once). Mixing both variants within the same BC fragments the mental model.

**What the Aurora Catalyst repo uses:** zero-leak across all cross-BC adapters as of 2026-05-24 (Phase 2 refactor). Phase 1 (`iam-client-reader`) and Phase 2 (`credential-verifier`, `account-loader`) are read ports. The write ports that followed (`TOOLS_KEY_VALUE_SEEDER`, `IAM_BOUNDED_CONTEXT_WRITER`, `IAM_PERMISSION_WRITER`) consume `RepositoryOptions` from `@aurorajs.dev/core-back` or the supplier's `*Input` type, and follow the zero-leak variant too. The exception is an adapter whose supplier ships in a package the consumer is not part of (HR-BRIDGES-003, E3): these use the curated export — `common-geography-reader` (fiscal), and `common-country-reader`, `fiscal-purchase-tax-reader` and `sap-integration-pull-queue` (business-partner-portal). The "Differences" table is documentation of the migration history, not a live choice.

## When NOT to apply this pattern

- **Within the same BC**: use plain DI. A handler in `iam/account` can inject `IamCreateUserService` (from `iam/user`) directly because both live in the same `IamModule`.
- **For framework upstream abstractions** (`CoreGetLangsService`): already wired in `SharedModule`, which is `@Global()`. Inject them directly.
- **For asynchronous, fire-and-forget communication**: use events (`EventEmitter2`). Ports are synchronous by design (`Promise<>` with a direct response).
- **For cross-BC writes with transactional consistency across multiple supplier mutations**: ports are synchronous and per-call. They cover one-shot writes (idempotent seeders, single mutations) and reads cleanly, but multi-step distributed transactions (sagas, eventual consistency) warrant a dedicated pattern outside this skill.

## References

- **Change that established the pattern**: `openspec/changes/archive/2026-05-10-establish-cross-bc-ports-pattern/`
- **Normative spec**: `openspec/specs/cross-bc-ports/spec.md`
- **Previous change that introduced the debt**: `openspec/changes/archive/2026-05-10-add-iam-account-create-orchestration/` (its `design.md` declares it explicitly)
