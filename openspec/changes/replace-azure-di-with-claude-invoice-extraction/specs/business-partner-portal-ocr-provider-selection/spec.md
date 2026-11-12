## MODIFIED Requirements

### Requirement: The bounded-context core never loads the provider SDK

The `business-partner-portal` core barrels SHALL NOT import the provider adapter submodule nor the
provider SDK, directly or transitively. Only the adapter submodule and the composition point that
wires it MAY reach the SDK. A guard test SHALL make the SDK fail on import and prove that importing the
core barrels still succeeds; that guard SHALL be observed failing once before it is trusted. The
provider SDK is the Anthropic SDK, shared by step 1 and step 2, and the existing Anthropic guard covers
both.

#### Scenario: Importing the core barrels does not reach the SDK

- **WHEN** the Anthropic SDK is made to throw on import and the bounded-context root barrel and its
  `shared` barrel are imported
- **THEN** both imports succeed

## ADDED Requirements

### Requirement: The OCR provider is hand-wired to the Anthropic adapter in one composition point

The system SHALL bind the OCR port to its concrete provider in a single code composition point for the
`business-partner-portal` bounded context, with a fixed class binding. The binding SHALL NOT read any
environment variable nor branch on configuration to choose the provider. The bounded-context module
SHALL consume the binding list from that composition point and SHALL NOT reference a concrete provider
class itself. Adopting another provider SHALL be a code change to that composition point only.

#### Scenario: This repo wires the Anthropic provider

- **WHEN** the composition point is inspected
- **THEN** the OCR port is bound by class to the Anthropic step 1 adapter
- **AND** the binding does not depend on any environment variable
- **AND** no Azure adapter exists in the bounded context

#### Scenario: The module takes the binding from the composition point

- **WHEN** the `business-partner-portal` module is inspected
- **THEN** its providers include the composition point's binding list
- **AND** it names no concrete OCR provider class

### Requirement: The step 1 adapter reads the Anthropic key fail-closed

The step 1 adapter SHALL read the same `ANTHROPIC_API_KEY` as step 2, from the SOPS-encrypted
environment, with the same fail-closed rule: when it is missing or blank, constructing the adapter
SHALL throw an error that names the variable and never contains a credential value, so the backend
does not start half-configured. The key SHALL NOT be stored in key-value, logged or traced.

#### Scenario: Missing key fails closed

- **WHEN** `ANTHROPIC_API_KEY` is missing or blank and the step 1 adapter is constructed
- **THEN** construction throws an error naming `ANTHROPIC_API_KEY` that contains no secret value

## REMOVED Requirements

### Requirement: Azure credentials are secrets read fail-closed

**Reason**: Azure Document Intelligence is removed with its adapter, SDK and variables (doc-15
decision 1).
**Migration**: Remove `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT` and `AZURE_DOCUMENT_INTELLIGENCE_KEY`
from the encrypted environment of each installation; step 1 reads `ANTHROPIC_API_KEY`.

### Requirement: The OCR provider is hand-wired in one composition point

**Reason**: The repo no longer wires Azure (doc-15 decision 1). Replaced by "The OCR provider is hand-wired to the Anthropic adapter in one composition point".
**Migration**: The composition point binds the Anthropic step 1 adapter; the binding rule is unchanged.
