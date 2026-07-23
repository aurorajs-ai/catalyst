## ADDED Requirements

### Requirement: Platform-capability supplier-territory read port (open-host variant)

A **platform-capability** bounded context (one that offers reusable cross-cutting capabilities to any other BC — e.g. `tools`) MUST be allowed to publish a cross-BC **read** port in the **supplier's** territory (`backend/src/@bridges/<supplier-bc>/<feature>/ports/`) — instead of the consumer's territory — when, and only when, the contract is **consumer-agnostic**: the read methods discriminate the requesting entity purely by an `entityType`-style parameter and the returned DTO is a minimal snapshot that carries no consumer-specific projection. This is the open-host / published-language shape: the supplier owns and evolves a single contract that ANY consumer injects by one stable token. All artifacts (port, token, adapter, bridge provider) MUST still live under `backend/src/@bridges/` and MUST NOT introduce any `@app/<bc>` → `@app/<other-bc>` import, per HR-BRIDGES-001 (this variant COMPLIES with it, it does not derogate it).

This variant COMPLEMENTS — it does not override — the canonical consumer-territory read port and the supplier-territory write port. The consumer-territory read port remains the default whenever the DTO is a consumer-shaped projection (an Anti-Corruption Layer). The supplier-territory read port is reserved for consumer-agnostic contracts published by platform-capability BCs. Precedents in the repository: the supplier-territory write port `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` and the platform key-value port `TOOLS_KEY_VALUE_CONFIG`.

Naming for this variant MUST anchor on the supplier (mirroring the write-port naming exception): the port file and token are supplier-prefixed, the interface is `I<Supplier><Thing>` and the DTO carries the supplier prefix.

#### Scenario: Platform BC publishes a consumer-agnostic read contract in supplier territory

- **WHEN** a platform-capability BC (`tools`) exposes a read contract whose only consumer discriminator is an `entityType` parameter and whose DTO is a minimal snapshot with no consumer-specific fields
- **THEN** the port and its Symbol token live in the supplier's territory — `backend/src/@bridges/tools/custom-field/ports/tools-custom-field-definition-reader.port.ts` exporting `interface IToolsCustomFieldDefinitionReader` and DTO `ToolsCustomFieldDefinitionSnapshot`, with the token `TOOLS_CUSTOM_FIELD_DEFINITION_READER` — and NOT in any consumer's `@bridges/<consumer-bc>/` slice

#### Scenario: The Nth consumer adopts by injecting the existing token, adding zero bridge artifacts

- **WHEN** a new bounded context needs to read custom-field definitions for its own `entityType`
- **THEN** it injects the already-published `TOOLS_CUSTOM_FIELD_DEFINITION_READER` token (typed against `IToolsCustomFieldDefinitionReader`) and creates NO new port, NO new token, and NO new bridge provider, and requires NO edit to the hand-written `bridges.module.ts` composition root

#### Scenario: Adapter and wiring stay under @bridges/, honoring HR-BRIDGES-001

- **WHEN** the supplier-territory read port is wired
- **THEN** its adapter lives at `backend/src/@bridges/tools/custom-field/adapters/` (supplier-prefixed, `@Injectable()`), the bridge provider maps the token via `useExisting`, `BridgesModule` exports only the Symbol token, and no `@app/<bc>` imports `@app/<other-bc>` — the change COMPLIES with HR-BRIDGES-001, whose lintable `@app → @app` core is untouched

#### Scenario: Peer-to-peer consumer-specific read port stays in consumer territory

- **WHEN** a non-platform BC needs a read from another BC and projects the supplier's model into a consumer-shaped DTO (an Anti-Corruption Layer, e.g. `IamClientWithApplications` flattening `applications` to `applicationCodes`)
- **THEN** the port MUST remain in the consumer's territory (`@bridges/<consumer-bc>/<feature>/ports/`) per the canonical read-port variant — the platform-capability supplier-territory variant does NOT apply and MUST NOT be used to relocate it
