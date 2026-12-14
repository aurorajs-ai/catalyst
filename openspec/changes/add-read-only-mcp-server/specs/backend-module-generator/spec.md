# Spec Delta

## ADDED Requirements

### Requirement: A module opts in to MCP exposure in its YAML

A module SHALL be exposed through MCP only when its `*.module.yaml` declares the module-level flag
`hasMcp: true`. The flag SHALL be a literal boolean, or the load SHALL fail naming the module. The generator
SHALL never set it, nor infer it from a related module. A module declaring it while excluding its `paginate`
operation SHALL fail generation before any file is written, naming the module.

#### Scenario: Non-boolean flag
- **WHEN** a module declares `hasMcp: "yes"`
- **THEN** `catalyst generate back module` fails at load, naming the module and the flag

#### Scenario: Paginate excluded
- **WHEN** a module declares `hasMcp: true` and lists `paginate` in `excludedOperations`
- **THEN** generation fails before writing any file, naming the module

#### Scenario: Parent flag does not reach children
- **GIVEN** `hasMcp: true` on a parent module and no flag on its child module
- **WHEN** both are generated
- **THEN** only the parent's field schema carries descriptions and an MCP module entry

### Requirement: The field schema of a flagged module carries property descriptions

For a module declaring `hasMcp: true`, every scalar entry of its generated aggregate field schema SHALL carry
`description` with the YAML property description, escaped as a string literal. Without the flag, the
generated field schema SHALL be byte-identical to the output before this change. Relation entries SHALL NOT
carry a description.

#### Scenario: Flagged module
- **GIVEN** `blueprint/iam/account.module.yaml` with `hasMcp: true`
- **WHEN** the module is generated
- **THEN** the `type` entry of `IamAccountFieldSchema` carries the YAML description of `type` and its enum options `USER`, `SERVICE`

#### Scenario: Unflagged module unchanged
- **WHEN** a module without `hasMcp` is regenerated
- **THEN** its `*.field-schema.ts` has no `description` key and no other difference from the previous output

#### Scenario: Description with quotes and line breaks
- **WHEN** a flagged property's description contains a single quote and a line break
- **THEN** the emitted file compiles and the runtime value equals the YAML text

### Requirement: A flagged module emits and registers its MCP module entry

For a module declaring `hasMcp: true`, its generated field-schema file SHALL also export an MCP module entry
holding the identifier `<bc>/<module>`, the YAML module description, the aggregate name, the read permission
`<bc>.<module>.get` and the GraphQL paginate operation name. The entry SHALL be registered beside the
field-schema registration: project modules in `project.composition.ts`, package modules in the generated
field-schema composition file. Dropping the flag SHALL remove the entry.

#### Scenario: Entry content and registration
- **GIVEN** a project module `fixture/item` with `hasMcp: true`
- **WHEN** it is generated
- **THEN** its field-schema file exports an entry with `fixture/item`, its description, permission `fixture.item.get` and its paginate operation
- **AND** the entry is registered in `project.composition.ts`, so `list_resources` can return it

#### Scenario: Package module
- **GIVEN** an installed package whose module YAML, as copied into `blueprint/<bc>/` by the render, declares `hasMcp: true`
- **WHEN** the project is rendered
- **THEN** the generated field-schema composition file imports and registers that module's entry ahead of the project entries
- **AND** a package module whose YAML lacks the flag registers none, and the package manifest carries no flag of its own

#### Scenario: Flag removed
- **GIVEN** a registered module whose YAML drops `hasMcp: true`
- **WHEN** it is regenerated
- **THEN** neither the entry nor its registration exists
