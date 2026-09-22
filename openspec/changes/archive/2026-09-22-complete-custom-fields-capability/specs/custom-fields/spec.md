## ADDED Requirements

### Requirement: Every hasCustomFields module registers its entity type at boot

For every module that declares `hasCustomFields: true`, the generator SHALL emit a boot-time provider. It registers the module's `entityType` (its `aggregateName`) in `tools`' custom-field entity registry through `IToolsCustomFieldEntityRegistrar`, following that port's contract: idempotent, and never overwriting `isActive`. No hand-written seeder is needed. A module without the flag SHALL NOT emit this provider. The registration SHALL reach `tools` only through the registrar token (HR-BRIDGES-002).

#### Scenario: A generated custom-field entity appears in the group selector

- **WHEN** the application boots with a generated `hasCustomFields` module
- **THEN** its `aggregateName` exists as an active row of the custom-field entity registry, and it is offered in the `entity_types` selector of the custom-field group form

#### Scenario: Registration survives an operator deactivation

- **WHEN** an operator deactivates the registered entity type and the application reboots
- **THEN** the boot registration leaves `isActive` false

#### Scenario: A module without the flag registers nothing

- **WHEN** a module does not declare `hasCustomFields`
- **THEN** no registration provider is generated for it and its `aggregateName` is not added to the registry
