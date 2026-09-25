## ADDED Requirements

### Requirement: Optional per-instance configuration contract on a widget

A widget definition MAY declare a per-instance configuration contract, and a declared contract
MUST carry three parts: a `version` number, a validation function that decides whether a given
configuration value is acceptable for the current version, and a lazily loaded editor component
that produces a configuration value. The contract MUST live in code beside the widget definition
and be published through the same widget registry; there MUST NOT be a configuration-schema
catalog in the database, and the contract MUST NOT require any new validation library. The
framework MUST treat the configuration value itself as `unknown`: it carries no type owned by any
bounded context, so a bounded context can publish a configurable widget without the framework or
the dashboard importing that bounded context (HR-PORTS-001). A widget that declares no contract
MUST behave exactly as before.

#### Scenario: Widget declares a config contract

- **WHEN** a bounded context registers a widget whose definition declares a contract with `version: 1`, a validation function and an editor
- **THEN** any consumer of the widget registry can read that contract from the definition, and the framework compiles with no import of the declaring bounded context

#### Scenario: Widget without a config contract is unaffected

- **WHEN** a widget definition declares no config contract
- **THEN** the catalog offers no configuration step for it and the widget mounts with exactly the inputs it receives today

#### Scenario: Validation rejects a configuration of another version

- **WHEN** the validation function of a contract with `version: 2` receives a configuration value whose `version` is `1`
- **THEN** it reports the configuration as invalid

### Requirement: Instance configuration delivered to the mounted widget

The dashboard SHALL pass a placed widget's instance configuration to the mounted widget component
as an input, merged with the definition-level inputs the widget already receives. A widget that
declares a config contract MUST also receive an input it can invoke to ask the host to reconfigure
that instance. Neither the host nor the tile chrome MUST read, validate or transform the
configuration value on its way to the widget.

#### Scenario: Configured instance receives its configuration

- **WHEN** a layout item whose widget declares a config contract is rendered with a stored configuration
- **THEN** the mounted widget receives the definition-level inputs plus that configuration value, unchanged

#### Scenario: Two instances of the same widget receive their own configuration

- **WHEN** two layout items of the same widget are rendered with different configurations
- **THEN** each mounted instance receives only its own configuration

#### Scenario: Unconfigured widget keeps its current inputs

- **WHEN** a layout item's widget declares no config contract
- **THEN** the mounted widget receives only its definition-level inputs, as before this change
