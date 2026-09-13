## MODIFIED Requirements

### Requirement: The generator registers each generated aggregate in the masked-property field-schema registry

Every `catalyst generate back module` run SHALL upsert the generated module's AGGREGATE into the application's masked-property field-schema registry (`backend/src/@config/drizzle/aurora-field-schemas.ts`), importing the aggregate's field schema from the module's public `domain` sub-barrel (`@app/<bc>/<module>/domain`, never the module's root barrel) when it is absent and leaving an already-present entry untouched. It fires from the same call site as the ORM schema aggregation but writes a DIFFERENT shape: `registerBcInDrizzleAggregation` writes one spread per BOUNDED CONTEXT, while this one writes one named property per AGGREGATE, because the runtime guard looks an aggregate up by the exact `aggregateName` its repository assigns. A pivot registers under its own aggregate name too. Without this, a module generated after that registry was written joins the ORM schema automatically and never joins the guard's registry, so `masked-property-query-guard` fails open for it — the registry lookup returns nothing and the query proceeds. Closes residual 4 of `BR-OAUTH-ACCESSTOKEN-002`.

The `domain` sub-barrel is mandated for the same reason it is mandated of the field schemas themselves: this registry is loaded from `app.module.ts` at boot and names EVERY aggregate in the application, so a root-barrel specifier reaches every module's services, handlers and repository from a single `@config` file before any NestJS module is constructed. Importing the bounded surface is the form `HR-BARRELS-004` case 2 sanctions and the isolation `HR-MODGRAPH-001` exists to protect.

The upsert SHALL be idempotent across runs — a second generation of the same module adds no duplicate import and no duplicate entry — and SHALL be additive only: it SHALL NOT prune, reorder, or repair entries it did not write. Reconciling the registry a scaffolded project inherits from the packager (which ships it referencing bounded contexts the scaffold does not contain, exactly as its sibling `aurora-drizzle-schema.ts` does) is NOT closed by this requirement and belongs to the packager.

#### Scenario: A newly generated bounded context joins the registry

- **GIVEN** an application whose `aurora-field-schemas.ts` has no entry for the bounded context `foo`
- **WHEN** `catalyst generate back module --name=foo/bar` runs
- **THEN** the file imports from `foo/bar`'s `domain` sub-barrel and not from its module root barrel
- **AND** `foo`'s aggregate field-schemas are present in the exported registry

#### Scenario: Regenerating the same module changes nothing

- **GIVEN** the registry already contains the generated module's bounded context
- **WHEN** the same module is generated again
- **THEN** the file gains no duplicate import and no duplicate registry entry

#### Scenario: Entries the run did not write are left alone

- **GIVEN** a registry containing entries for bounded contexts unrelated to the module being generated
- **WHEN** the module codegen runs
- **THEN** those entries are unchanged, neither pruned nor reordered
