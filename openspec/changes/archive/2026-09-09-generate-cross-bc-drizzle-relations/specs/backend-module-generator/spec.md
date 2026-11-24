## ADDED Requirements

### Requirement: A cross-bounded-context relation declared in YAML SHALL be emitted, not dropped

A relation whose `relationship.modulePath` names a bounded context other than the declaring module's SHALL produce a Drizzle relation entry, instead of being discarded during relation building. Today such a property is dropped at source, so the relation exists in the generated GraphQL type and field schema while the layer that resolves it has no entry at all — leaving the relation to be added by hand or to fail at runtime with `Unknown relation`. The emitted entry MUST carry an explicit `from`/`to` pair derived from the declared foreign-key column, matching the shape same-bounded-context entries already use, so that the entry is self-contained and does not depend on the target module declaring a reverse relation.

#### Scenario: a cross-BC one-relation owner gets an entry

- **WHEN** a module in bounded context `hub` declares a property whose `relationship.modulePath` is `o-auth/application` and whose `relationship.field` is `application`
- **THEN** a relation entry labelled `application` is emitted for that module
- **AND** the entry names the target bounded context's table, with explicit `from` and `to` referring to the declared foreign-key column and the target's `id`

#### Scenario: a cross-BC many-relation gets an entry

- **WHEN** a module declares a many-to-many or one-to-many relationship whose target module lives in another bounded context
- **THEN** a relation entry is emitted for that module naming the target bounded context's table
- **AND** the entry carries an explicit `from`/`to` pair rather than a bare accessor

#### Scenario: same-bounded-context behaviour is unchanged

- **WHEN** a module declares a relationship whose target lives in its own bounded context
- **THEN** the entry emitted is identical to the one emitted before this change

### Requirement: Cross-bounded-context entries SHALL be upserted at the merged assembly point

Cross-bounded-context relation entries SHALL be written into the cross-BC relations block of the merged assembly file `src/@config/drizzle/aurora-drizzle-schema.ts`, one property per entry, through the same idempotent structural upsert already used for the per-bounded-context relations file. They MUST NOT be written into a per-bounded-context relations file: that file declares its relations over its own bounded context's schema map only, so another bounded context's table is not addressable there, and adding a foreign table to that map to make it addressable would place a foreign table inside a bounded context's own schema. Keeping cross-bounded-context entries segregated in one clearly named block at the assembly point is what keeps the boundary visible, and it keeps cross-BC wiring out of `@app/<bc>/` per HR-BRIDGES-001, whose anchor patterns forbid a file under `@app/<bc>/` importing from another `@app/<other-bc>/`. Generated cross-BC entries remain editable and `.origin`-reconciled like every other generated artifact, per HR-CODEGEN-001.

#### Scenario: applying the same entry twice changes nothing

- **WHEN** the same cross-bounded-context relation entry is upserted twice against the same assembly file
- **THEN** the file content after the second upsert is identical to the content after the first

#### Scenario: an entry for an existing key is replaced in place

- **WHEN** a cross-bounded-context entry is upserted for a relation key that already has a property in the block
- **THEN** that property is replaced in place
- **AND** every other property in the block is left unchanged

#### Scenario: a module's own-BC entries and its cross-BC entries do not overwrite each other

- **WHEN** a module has both same-bounded-context and cross-bounded-context relations
- **THEN** the merged relations handed to the query engine contain the union of both sets for that module's table
- **AND** neither set replaces the other

### Requirement: Generation SHALL complete a cross-BC pair from either endpoint

Generating a module SHALL upsert its own cross-bounded-context entries and re-evaluate every declared cross-bounded-context relation whose source or target is that module, writing the entries whose counterpart now resolves. A pair therefore completes itself whichever module is generated second, with no manual step and no need for anyone to return to an earlier module. Because each entry is upserted independently and idempotently, generating in either order MUST converge to the same file.

#### Scenario: generating the target completes a previously skipped pair

- **WHEN** module `A` declares a relation to module `B` in another bounded context, `A` is generated while `B` does not exist, and `B` is generated afterwards
- **THEN** generating `B` writes the `A`-to-`B` entry
- **AND** no other entry in the block is modified

#### Scenario: generation order does not affect the result

- **WHEN** two modules in different bounded contexts that declare a relation between them are generated in one order, and the same pair is generated in the opposite order from the same starting state
- **THEN** the resulting assembly file is byte-identical in both cases

### Requirement: An unresolvable cross-BC target SHALL be skipped and reported, never silently omitted

A cross-bounded-context entry SHALL be written only when the target module's table actually resolves, and when it does not the generator MUST report the skip naming the relation and the missing target. A YAML declaration alone is NOT sufficient evidence that the target exists: a declared target may have no generated module. Reporting is the point of this requirement — an unresolvable relation that is silently omitted is invisible until a request fails at runtime, which is the defect this capability change exists to remove.

#### Scenario: a declared relation whose target module is not generated is reported

- **WHEN** a module declares a cross-bounded-context relation whose target module has no generated module in the backend
- **THEN** no entry is written for that relation
- **AND** the generator reports the skip, naming the relation and the unresolved target

#### Scenario: a skipped relation does not fail the generation run

- **WHEN** a generation run encounters one or more unresolvable cross-bounded-context targets
- **THEN** the run completes and every resolvable entry is still written

#### Scenario: an existing YAML with no generated target produces no entry

- **WHEN** a bounded context declares relations to a bounded context that has YAML definitions but no generated modules
- **THEN** the assembly file gains no entry for those relations
- **AND** each one is reported

### Requirement: A cross-bounded-context navigation list field SHALL be exposed in the GraphQL schema

A cross-bounded-context many-relation SHALL emit its navigation list field in the generated GraphQL schema definition for the owning aggregate, so that a relation the data layer can resolve is also reachable by a client. A relation entry without the corresponding schema field is unreachable, and a schema field without the entry fails at runtime; both halves are required for the relation to work. The field follows the existing rule that navigation list fields are always nullable.

**MEASURED during apply (tasks.md 6.1/6.2), not implemented:** the SDL template's only emission gates, `isAllowPath` and `isAllowProperty`, never inspect `relationship.modulePath`'s bounded context — a many-to-many/one-to-many navigation field already emitted identically for a same-BC or cross-BC target before this change. Rendering the template directly against a synthetic cross-BC fixture and against the real `blueprint/hub/app.aurora.yaml` both confirmed `accounts: [IamAccount]` emits correctly with zero code changes. This requirement is kept — and pinned by a test — as a regression guard: if bounded-context-aware filtering is ever added to SDL emission, the scenario below goes red. The committed `backend/src/@api/hub/app/graphql/hub-app.graphql` lacking `accounts` at the time this change was proposed was regeneration lag (the file diverged from its YAML and a regen without `--force` skips a diverged file, or an `.origin` proposal adding the field was rejected — git history shows the file was touched several times after `accounts` was added to the YAML without the field ever landing), not a generator gap. It is corrected by task 7's regeneration of `hub`, not by this requirement's implementation.

#### Scenario: a cross-BC many-to-many exposes its navigation field

- **WHEN** an aggregate declares a many-to-many relationship whose target aggregate lives in another bounded context
- **THEN** the generated schema for the owning aggregate exposes the navigation list field for that target
- **AND** the field is emitted as a nullable list

## MODIFIED Requirements

### Requirement: The relations spread is inserted in the spread region, preserving hand-written overrides

Inserting the `...<bc>Relations` spread into `auroraDrizzleRelations` MUST place it within the leading spread region — after the last existing `...<bc>Relations` spread and BEFORE the first named cross-bounded-context override property (e.g. `hubApp: {...}`, `iamAccount: {...}`). A new spread MUST NOT be appended after the named overrides, because a trailing spread would shadow the merged cross-BC override properties. The helper MUST anchor specifically the top-level `auroraDrizzleSchema` / `auroraDrizzleRelations` declarations. The `crossBcRelations` const and the named override properties are GENERATOR-OWNED and upserted per entry by the cross-bounded-context requirements above; the spread-insertion helper itself MUST still leave them alone, so that registering a bounded context never rewrites a cross-BC entry as a side effect. `auroraDrizzleSchema` is all-spreads and has no overrides, so appending a spread there is equivalent to spread-region insertion.

#### Scenario: new relations spread lands before the override properties

- **WHEN** `auroraDrizzleRelations` contains leading spreads followed by a named override property `iamAccount: {...}` and a new bounded context `common` is registered
- **THEN** `...commonRelations` appears after the last existing spread and before `iamAccount:`
- **AND** the `iamAccount` override property is preserved unchanged

#### Scenario: the crossBcRelations const and override bodies are untouched

- **WHEN** a bounded context is registered into an assembly file that also declares a `crossBcRelations` const and override properties with non-trivial bodies
- **THEN** the `crossBcRelations` const is unchanged by the registration
- **AND** every override property body is unchanged by the registration

#### Scenario: schema spread order is preserved

- **WHEN** a new bounded context is registered into `auroraDrizzleSchema`
- **THEN** the previously registered `...<bc>Schema` spreads keep their relative order and the new spread is added without reordering them
