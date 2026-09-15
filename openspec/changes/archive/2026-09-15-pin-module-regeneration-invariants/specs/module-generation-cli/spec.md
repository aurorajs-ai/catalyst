## ADDED Requirements

### Requirement: Generated module output is a pure function of the module schema

`catalyst generate` SHALL produce output that depends ONLY on the module's `*.aurora.yaml` schema (and
the schemas of its relation targets), never on the content of previously generated files. Running the
generator over a module that already exists on disk SHALL produce, for every rendered file, the same
content a first generation of the same schema produces.

There SHALL be no cache, no re-derivation of properties from emitted files, and no step whose output
differs between the first and a subsequent run of the same schema. Consequently a regeneration
SHALL NOT introduce any difference that the schema did not ask for: a diff the developer has to
reject by hand on every run is a defect of this requirement, not a reconciliation chore.

This requirement governs the generator's SOURCE. It makes no claim about a build artifact that is
out of date with respect to that source; a `dist/` older than `src/` executes an older contract and
is outside the scope of what this requirement can guarantee.

#### Scenario: Rendering the same module twice is byte-identical

- **WHEN** the generator renders a module's files from a given schema, and then renders the same
  files from the same schema again
- **THEN** every rendered file SHALL be byte-identical between the two renders

#### Scenario: A pre-existing property is not treated differently from a new one

- **WHEN** the same schema is rendered twice, the second render standing in for the regeneration of a
  module whose properties the first render already emitted
- **THEN** every property SHALL be emitted identically by both renders on every surface it reaches, so
  a property emitted once receives no treatment that a first emission would not

### Requirement: A `readOnly` property keeps its mark on every write-side surface, on every run

A property declaring `readOnly: true` SHALL be honored on ALL of the write-side surfaces below,
identically on a first generation and on every regeneration:

- the emitted `*.field-schema.ts` entry SHALL declare `readOnly: true`;
- the GraphQL SDL input types SHALL omit the property;
- the three write DTOs — create, update-by-id and update-many — SHALL omit the property;
- the generated frontend form SHALL emit nothing for the property: no control, no model entry, no
  default, no validator.

These four surfaces SHALL agree with one another within a single run: it SHALL NOT be possible for
the field schema to carry the mark while a write DTO re-admits the column, or vice versa.

This requirement restates, as a regeneration invariant, the cross-surface contract owned by
`readonly-property-semantics`. It adds no new semantics for the flag; it pins that the semantics
survive a second run.

#### Scenario: All four surfaces agree for a readOnly property

- **WHEN** a module schema declares a property with `readOnly: true` and every write-side surface is
  emitted from that single schema
- **THEN** the field-schema entry declares `readOnly: true`
- **AND** the GraphQL SDL input types do not contain the property
- **AND** none of the create, update-by-id and update-many DTOs contains the property
- **AND** the generated form contains no control, model entry, default or validator for the property

#### Scenario: The mark survives a second render

- **WHEN** the four write-side surfaces are rendered twice from the same schema declaring a
  `readOnly: true` property
- **THEN** the second render SHALL carry the mark on all four surfaces, identically to the first

#### Scenario: A property whose readOnly flag is absent is unaffected

- **WHEN** a module schema declares a property without the `readOnly` flag
- **THEN** that property SHALL appear in the GraphQL SDL input types, in the three write DTOs and in
  the generated form, on every run

### Requirement: Internal write services stay typed against the module-local payload types

When a module declares at least one `readOnly` property, every generated internal write service —
create-one, create-many, update-by-id, update-many, update-and-increment-many and upsert — SHALL be
typed against the module-local payload type that widens the public input with the readOnly fields,
NOT against the public `@api/graphql` input type. This SHALL hold on a first generation and on every
regeneration.

Falling back to the public input type removes the backend's own ability to write a readOnly column
through its generated service, which is the write path the `readonly-property-semantics` capability
explicitly keeps open. The fallback is correct ONLY when the module declares no readOnly property at
all.

#### Scenario: A module with readOnly properties types its write services locally

- **WHEN** the six internal write services are generated for a module whose schema declares at least
  one `readOnly: true` property
- **THEN** each of them SHALL reference the module-local payload type for its write argument
- **AND** none of them SHALL reference the public `@api/graphql` input type for that argument

#### Scenario: A module with no readOnly property keeps the public input type

- **WHEN** the six internal write services are generated for a module whose schema declares no
  `readOnly` property
- **THEN** each of them SHALL reference the public `@api/graphql` input type for its write argument

#### Scenario: The payload typing survives a second render

- **WHEN** the six internal write services are rendered twice from the same schema declaring a
  `readOnly: true` property
- **THEN** the second render SHALL reference the module-local payload types, identically to the first

### Requirement: Each emission site keeps its own decided import specifier shape across runs

Cross-module import specifiers are decided PER EMISSION SITE, and a regeneration SHALL NOT migrate a
site from the shape its own capability decided to a different one. The three decided shapes are:

- **Backend field-schema relation imports** SHALL use the target module's public `domain` sub-barrel,
  `@app/<bc>/<module>/domain`, and SHALL NEVER use the target's root module barrel
  `@app/<bc>/<module>`. The root barrel executes the whole target module at runtime and closes a
  barrel-to-barrel edge in the module graph.
- **The per-bounded-context Drizzle relations file** SHALL register each module through that
  module's OWN ROOT barrel, `@app/<bc>/<module>` — the entry is built from the owning schema, not
  from a relation target — because the root barrel is the public surface a sibling
  bounded-context-root file consumes.
- **Frontend cross-module imports** in the generated resolvers and detail components SHALL use the
  target module's barrel — `../../<targetModule>` within the same bounded context, and
  `../../../<targetBc>/<targetModule>` across bounded contexts — never a deep data-access path.

Because these shapes DIFFER by design, a regeneration SHALL NOT normalize them to a single shape in
either direction. In particular, converting the backend field-schema import to the root barrel is a
defect even though the root barrel is the correct shape at the Drizzle relations site, and converting
a frontend barrel import to a deep path is a defect even though the deep `domain` sub-barrel is the
correct shape on the backend.

#### Scenario: Backend field-schema relation import uses the domain sub-barrel

- **WHEN** a module's field schema is emitted and it carries at least one `relation` entry
- **THEN** the emitted import for the relation target SHALL end in `/domain`
- **AND** no emitted import SHALL have the bare form `@app/<bc>/<module>` without that suffix

#### Scenario: Drizzle relations file uses the root module barrel

- **WHEN** the per-bounded-context Drizzle relations file is emitted for a module
- **THEN** the module entry's import path SHALL be `@app/<bc>/<module>`, with no sub-barrel suffix
  and no relative reach-in to the module's `infrastructure/drizzle/` directory

#### Scenario: Frontend cross-module import uses the target module barrel

- **WHEN** a generated frontend resolver references a relation target in the SAME bounded context
- **THEN** the emitted specifier SHALL be `../../<targetModule>`, the target's module barrel
- **AND** it SHALL NOT be a deep path into the target's `data-access/` directory

#### Scenario: Import shapes survive a second render unchanged

- **WHEN** the three sites above are rendered twice from the same schema
- **THEN** each site's specifier SHALL be identical between the two renders, and each SHALL keep its
  own shape — no site SHALL adopt another site's shape

### Requirement: The generator test suite fails if any of the three pinned regressions returns

The generator's own test suite SHALL carry an executable guard for the three invariants above, so
that a future change reintroducing any of them fails before it is merged rather than at the next
regeneration of a real module.

The guard SHALL run under the package's declared test command, `pnpm cli:test` from the repository
root, and SHALL exercise the REAL templates and the REAL schema loader against an in-memory fixture —
not a golden-file snapshot and not a stub of the loader. A test that passes regardless of whether the
invariant holds does not satisfy this requirement.

#### Scenario: Losing the readOnly mark fails the suite

- **WHEN** a change makes any of the four write-side surfaces stop honoring a `readOnly: true`
  property
- **THEN** `pnpm cli:test` SHALL fail, naming the surface that lost the mark

#### Scenario: Rewriting an import specifier fails the suite

- **WHEN** a change alters any of the three emission sites to a specifier shape other than the one
  decided for that site
- **THEN** `pnpm cli:test` SHALL fail, naming the site and the shape it emitted

#### Scenario: Falling back to the public input type fails the suite

- **WHEN** a change makes an internal write service of a module with `readOnly` properties reference
  the public `@api/graphql` input type instead of the module-local payload type
- **THEN** `pnpm cli:test` SHALL fail, naming the service

#### Scenario: A non-deterministic second render fails the suite

- **WHEN** a change makes any rendered surface differ between a first and a second render of the same
  schema
- **THEN** `pnpm cli:test` SHALL fail, naming the surface that differed
