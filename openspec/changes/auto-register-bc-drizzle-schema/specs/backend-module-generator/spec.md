## ADDED Requirements

### Requirement: Generating a module auto-registers its bounded context in the Drizzle aggregation

Generating any module of a bounded context SHALL register that bounded context into the backend Drizzle schema/relations aggregation file `src/@config/drizzle/aurora-drizzle-schema.ts`, without a developer editing it by hand. Registration MUST add the import `import { <bc>Schema, <bc>Relations } from '@app/<bc>/<bc>.relations';` (matching the aggregation's existing import style) and MUST insert the spread `...<bc>Schema` into the `auroraDrizzleSchema` object literal and the spread `...<bc>Relations` into the `auroraDrizzleRelations` object literal. The registration is driven from `CodeWriter.declareBackSchemaInBcRelations` — the same per-module hook that already assembles the per-BC `<bc>.relations.ts` — so it fires once per module and once per pivot.

#### Scenario: first module of a bounded context registers its aggregation entry

- **WHEN** the codegen generates the first module of bounded context `common` and the aggregation file has empty `auroraDrizzleSchema` / `auroraDrizzleRelations` object literals
- **THEN** the aggregation file gains `import { commonSchema, commonRelations } from '@app/common/common.relations';`
- **AND** `auroraDrizzleSchema` contains `...commonSchema`
- **AND** `auroraDrizzleRelations` contains `...commonRelations`

#### Scenario: pivot module registers its own bounded context

- **WHEN** the codegen processes a many-to-many pivot whose bounded context is `common`
- **THEN** the aggregation is registered under the pivot's own bounded context name `common` (not the owning module's bounded context, when they differ)

#### Scenario: a generated bounded context no longer requires manual aggregation editing

- **WHEN** a bounded context is generated end to end
- **THEN** its tables are reachable via `db.query.<table>` at runtime without any manual edit to `aurora-drizzle-schema.ts`

### Requirement: Drizzle aggregation registration is idempotent by bounded-context name

Registration into the Drizzle aggregation MUST be idempotent by bounded-context name. Because the hook fires once per module and once per pivot, generating multiple modules or pivots of the same bounded context — or re-running generate any number of times — SHALL converge to exactly one import and exactly one `...<bc>Schema` / `...<bc>Relations` spread pair for that bounded context. Idempotency MUST be decided by the spread-expression text (and the import specifier), never by appending blindly.

#### Scenario: second module of the same bounded context adds no duplicate

- **WHEN** the codegen generates a second module of bounded context `common` after the first already registered it
- **THEN** the aggregation still contains exactly one `import { commonSchema, commonRelations } from '@app/common/common.relations';`
- **AND** exactly one `...commonSchema` spread and exactly one `...commonRelations` spread

#### Scenario: re-running generation yields byte-identical output

- **WHEN** the registration runs twice with the same bounded-context name against the same aggregation file
- **THEN** the file content after the second run is identical to the content after the first run

#### Scenario: distinct bounded contexts each get their own entry

- **WHEN** the codegen registers bounded context `common` and later bounded context `tools`
- **THEN** the aggregation contains both spread pairs (`...commonSchema`/`...commonRelations` and `...toolsSchema`/`...toolsRelations`) and both imports

### Requirement: The relations spread is inserted in the spread region, preserving hand-written overrides

Inserting the `...<bc>Relations` spread into `auroraDrizzleRelations` MUST place it within the leading spread region — after the last existing `...<bc>Relations` spread and BEFORE the first hand-written named override property (e.g. `hubApp: {...}`, `iamAccount: {...}`). A new spread MUST NOT be appended after the named overrides, because a trailing spread would shadow the hand-merged cross-BC override properties. The helper MUST anchor specifically the top-level `auroraDrizzleSchema` / `auroraDrizzleRelations` declarations and MUST NOT touch the `crossBcRelations` const or any override property. `auroraDrizzleSchema` is all-spreads and has no overrides, so appending a spread there is equivalent to spread-region insertion.

#### Scenario: new relations spread lands before the override properties

- **WHEN** `auroraDrizzleRelations` contains leading spreads followed by a named override property `iamAccount: {...}` and a new bounded context `common` is registered
- **THEN** `...commonRelations` appears after the last existing spread and before `iamAccount:`
- **AND** the `iamAccount` override property is preserved unchanged

#### Scenario: the crossBcRelations const and override bodies are untouched

- **WHEN** a bounded context is registered into an aggregation file that also declares a `crossBcRelations` const and override properties with non-trivial bodies
- **THEN** the `crossBcRelations` const is unchanged
- **AND** every override property body is unchanged

#### Scenario: schema spread order is preserved

- **WHEN** a new bounded context is registered into `auroraDrizzleSchema`
- **THEN** the previously registered `...<bc>Schema` spreads keep their relative order and the new spread is added without reordering them

### Requirement: Non-canonical aggregation shape is skipped with a warning

Registration into the Drizzle aggregation MUST detect when a target object literal has been reshaped by a developer into a form the helper cannot safely anchor, and in that case MUST emit a warning and skip the mutation rather than clobber the customization. A missing aggregation file MUST also be a safe no-op (no throw). Skipping MUST leave the file unmodified.

#### Scenario: reshaped aggregation object literal is not clobbered

- **WHEN** `auroraDrizzleSchema` or `auroraDrizzleRelations` is not an inline object literal the helper can anchor (e.g. it was replaced by a function call or a spread of an imported constant)
- **THEN** the helper logs a skip warning naming the aggregation file
- **AND** the file content is left unchanged

#### Scenario: missing aggregation file is a no-op

- **WHEN** the aggregation file `src/@config/drizzle/aurora-drizzle-schema.ts` does not exist
- **THEN** the registration performs no write and does not throw

### Requirement: Empty-scaffold aggregation is a supported first-registration base case

Registration MUST support the empty-scaffold base case where `auroraDrizzleSchema` and `auroraDrizzleRelations` are empty object literals (`{}`), inserting the first spread into an otherwise empty object. The change MUST NOT require the scaffold template to pre-seed any bounded context.

#### Scenario: first spread inserted into an empty object literal

- **WHEN** a bounded context is registered into a freshly scaffolded aggregation whose objects are `{}`
- **THEN** the corresponding object literal contains exactly the one inserted spread
- **AND** the file is saved through the end-of-run formatting pass so the emitted shape is normalized

### Requirement: A reusable position-aware spread-upsert AST primitive backs the registration

The spread insertion MUST be implemented by a reusable, position-aware AST primitive (an idempotent spread-upsert over a `ts-morph` object literal) rather than inlined ad hoc in the registration method. The primitive MUST accept the spread-expression text and a position directive that inserts within the spread region (after existing spreads, before the first named property), and MUST be a no-op when the same spread expression already exists. The `CodeWriter` registration method consumes this primitive.

#### Scenario: primitive inserts a spread among existing spreads before named properties

- **WHEN** the primitive upserts a spread into an object literal that has leading spreads and trailing named properties, requesting spread-region placement
- **THEN** the new spread is placed after the last existing spread and before the first named property

#### Scenario: primitive is idempotent for an existing spread

- **WHEN** the primitive upserts a spread expression that already exists in the target object literal
- **THEN** the object literal is left unchanged
