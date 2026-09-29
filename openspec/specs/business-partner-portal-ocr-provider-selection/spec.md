# business-partner-portal-ocr-provider-selection Specification

## Purpose

Fixes how the supplier portal chooses and configures its OCR provider: a per-project code decision in
one composition point, with the provider SDK kept out of the bounded-context core and its credentials
read as secrets.

## Requirements

### Requirement: The OCR provider is hand-wired in one composition point

The system SHALL bind the OCR port to its concrete provider in a single code composition point for the
`business-partner-portal` bounded context, with a fixed class binding. The binding SHALL NOT read any
environment variable nor branch on configuration to choose the provider. The bounded-context module
SHALL consume the binding list from that composition point and SHALL NOT reference a concrete provider
class itself. Adopting another provider SHALL be a code change to that composition point only.

#### Scenario: This repo wires the Azure provider

- **WHEN** the composition point is inspected
- **THEN** the OCR port is bound by class to the Azure adapter
- **AND** the binding does not depend on any environment variable

#### Scenario: The module takes the binding from the composition point

- **WHEN** the `business-partner-portal` module is inspected
- **THEN** its providers include the composition point's binding list
- **AND** it names no concrete OCR provider class

### Requirement: The bounded-context core never loads the provider SDK

The `business-partner-portal` core barrels SHALL NOT import the provider adapter submodule nor the
provider SDK, directly or transitively. Only the adapter submodule and the composition point that
wires it MAY reach the SDK. A guard test SHALL make the SDK fail on import and prove that importing the
core barrels still succeeds; that guard SHALL be observed failing once before it is trusted.

#### Scenario: Importing the core barrels does not reach the SDK

- **WHEN** the provider SDK is made to throw on import and the bounded-context root barrel and its
  `shared` barrel are imported
- **THEN** both imports succeed

### Requirement: Azure credentials are secrets read fail-closed

The Azure adapter SHALL read its endpoint and key from the environment variables
`AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT` and `AZURE_DOCUMENT_INTELLIGENCE_KEY`, supplied through the
SOPS-encrypted environment file. They SHALL NOT be stored in runtime-editable configuration. When
either variable is missing or blank, constructing the adapter SHALL throw an error that names the
missing variable and never contains a credential value, so the backend does not start half-configured.

#### Scenario: Both variables present

- **WHEN** both variables hold non-blank values and the adapter is constructed
- **THEN** construction succeeds

#### Scenario: Missing key fails closed

- **WHEN** `AZURE_DOCUMENT_INTELLIGENCE_KEY` is missing or blank and the adapter is constructed
- **THEN** construction throws an error naming `AZURE_DOCUMENT_INTELLIGENCE_KEY`
- **AND** the error message does not contain the endpoint value

#### Scenario: Missing endpoint fails closed

- **WHEN** `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT` is missing or blank and the adapter is constructed
- **THEN** construction throws an error naming `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT`
- **AND** the error message does not contain the key value
