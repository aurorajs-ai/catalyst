## MODIFIED Requirements

### Requirement: Generation is refused when upsert cannot honor a create-only property

The generator MUST FAIL at generation time, with an actionable message, when an aggregate declares
at least one `createOnly` property and does not exclude `upsert` from every layer it has in its
`excludedOperations` — either as the plain string `upsert` or as a layer-qualified entry (or union of
entries) listing all of its layers. A partial exclusion of `upsert` leaves part of its surface emitted
and does NOT satisfy this requirement. It was MEASURED that the generated upsert handler types its
payload with the UPDATE-BY-ID input; removing a `createOnly` key from that input would leave upsert
structurally unable to set the field on the INSERT half of its own operation, and a generator that
emitted that silently would produce a module whose upsert can never populate a non-nullable
create-only column.

Failing loudly is the contract until upsert is given a create-shaped input. The message SHALL name
the aggregate, the offending property, and the remedy (add `upsert` to `excludedOperations`, or drop
the flag).

#### Scenario: Create-only with upsert enabled aborts the run

- **WHEN** `catalyst generate` processes an aggregate that declares a `createOnly` property and does not exclude the `upsert` operation
- **THEN** the run SHALL fail naming the aggregate, the property and the remedy
- **AND** no file SHALL be written

#### Scenario: Create-only with upsert excluded generates normally

- **WHEN** the same aggregate lists `upsert` in `excludedOperations`
- **THEN** generation SHALL proceed and no upsert artifact SHALL be emitted

#### Scenario: Create-only with upsert only partially excluded aborts the run

- **WHEN** the same aggregate lists `{ operation: upsert, layers: [api] }` in `excludedOperations` and nothing else for `upsert`
- **THEN** the run SHALL fail with the same message as when `upsert` is not excluded
- **AND** no file SHALL be written

#### Scenario: Create-only with upsert excluded from every layer by a qualified entry generates normally

- **WHEN** the same aggregate lists `{ operation: upsert, layers: [api, app] }` in `excludedOperations`
- **THEN** generation SHALL proceed and no upsert artifact SHALL be emitted

#### Scenario: An aggregate without the flag is unaffected

- **WHEN** an aggregate declares no `createOnly` property and does not exclude `upsert`
- **THEN** generation SHALL proceed and the upsert artifacts SHALL be emitted as today
