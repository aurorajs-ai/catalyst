## ADDED Requirements

### Requirement: An additional-API document is emitted only when its `ui` layer is not excluded

The `<module>.graphql.ts` template SHALL emit the GraphQL document of an `additionalApis` entry (its `Query` or `Mutation` const, its `TypedDocumentNode` annotation and the operation types it imports) only when the entry's `excludedLayers` does not list `ui`. An entry excluded from `ui` SHALL contribute nothing to the file: no document, no type import, and no "additionalApis" section comment when it is the only entry of its kind. The other entries of the same module SHALL be emitted unchanged.

The `ui` layer is independent of `graphql`. The frontend SHALL NOT infer `ui` from `graphql`: an entry that lists `graphql` without `ui` keeps its document, which then points at an SDL field the backend no longer declares, and the consumer's `graphql:types` build step fails on it. That failure is the developer's declaration to fix, not a case the generator repairs.

A module whose `additionalApis` declare no `excludedLayers` SHALL generate a byte-identical `<module>.graphql.ts`.

#### Scenario: A REST-only additional API emits no frontend document

- **GIVEN** a module whose `additionalApis` contains a `mutation` entry `iam/user/forgot-password` with `excludedLayers: [graphql, ui]`
- **WHEN** the frontend module codegen runs
- **THEN** `<module>.graphql.ts` declares no `iamForgotPasswordUserMutation` const and imports no `IamForgotPasswordUserMutation` or `IamForgotPasswordUserMutationVariables` type

#### Scenario: Only the excluded entry disappears

- **GIVEN** a module with two `query` additional APIs, one with `excludedLayers: [ui]` and one with no `excludedLayers`
- **WHEN** the frontend module codegen runs
- **THEN** only the document of the entry without `excludedLayers` is emitted, under the "Queries additionalApis" comment

#### Scenario: Excluding graphql alone keeps the frontend document

- **GIVEN** a module whose additional API declares `excludedLayers: [graphql]`
- **WHEN** the frontend module codegen runs
- **THEN** its frontend document is still emitted, exactly as declared
- **AND** no warning or error is raised about the combination

#### Scenario: No excludedLayers, no change

- **GIVEN** a module whose `additionalApis` declare no `excludedLayers`
- **WHEN** the frontend module codegen runs
- **THEN** `<module>.graphql.ts` is byte-identical to the output of the generator before this change

## MODIFIED Requirements

### Requirement: The consumer codegen config validates every document at build

The scaffolded `codegen.ts` SHALL configure a `documents` glob over the frontend's `*.graphql.ts` files and add the `@graphql-codegen/typescript-operations` plugin to the generated types output, alongside the existing `@graphql-codegen/typescript` plugin, so that every emitted operation is validated against the backend schema at build time and its per-operation result/variables types are generated. The existing `typescript`-only schema-types generation MUST be preserved (same scalars, `useTypeImports`, `strictScalars`, naming). The validation MUST hook into the existing `graphql:types` step (already wired to the frontend `prebuild`/`prestart` scripts) — no CI change is required.

A document referencing a field the schema does not expose MUST fail the build (this is the primary purpose of the change). Operation names across all documents in the glob MUST be globally unique — two operations sharing a name corrupt `typescript-operations` output; the generator's `<Bc><Op><Module(s)>` naming guarantees uniqueness for generated modules, and hand-written documents are the consumer's responsibility to keep unique.

Because uniqueness of the GENERATED names is the generator's own guarantee, the pre-emission collision guard SHALL cover every operation name the module emits, not only the degenerate `moduleName`/`moduleNames` case. Generation SHALL abort — before any file is written, naming the offending `<bc>/<module>`, the colliding name and the remedy — when the name derived for an `additionalApi` (`PascalCase(boundedContext) + PascalCase(action) + PascalCase(segments…)`) equals (a) any of the module's standard operation names the run will actually emit (`<Bc>Paginate<Mods>`, `<Bc>Get<Mods>`, `<Bc>Find<Mod>ById`, `<Bc>Find<Mod>`, `<Bc>Create<Mod>`, `<Bc>Create<Mods>`, `<Bc>Update<Mod>ById`, `<Bc>Update<Mods>`, `<Bc>Delete<Mod>ById`, `<Bc>Delete<Mods>`) or (b) the name derived for another `additionalApi` of the SAME schema. The guard is deliberately narrower than the ten names in three ways, and every narrowing is pinned by tests: a standard operation listed in `excludedOperations` emits no document, so its name is filtered out of the comparison set and cannot collide; only an `additionalApi` whose `resolverType` is `query` or `mutation` is checked, because the document template emits no others; and an `additionalApi` whose `excludedLayers` lists `ui` is not checked, because the document template emits no document for it. The guard SHALL decide which additional APIs it checks through the same selection the document template uses, never through a second copy of the rule. Widening the guard past what the run emits would abort generation for a collision that cannot occur. Collisions ACROSS modules or against hand-written documents remain out of the guard's reach — the generator sees one schema per run — and stay covered by the build-time `graphql-codegen` validation above; the guard's job is to make the generator's own output self-consistent before it reaches that validation.

#### Scenario: codegen runs both plugins with a documents glob

- **WHEN** the scaffolded `codegen.ts` is generated
- **THEN** the output generating `aurora.types.ts` lists both `typescript` and `typescript-operations` in its `plugins`
- **AND** a `documents` glob targeting the frontend `*.graphql.ts` files is configured

#### Scenario: A document with an invalid field fails the build

- **WHEN** an emitted or hand-written document selects a field the backend schema does not expose
- **THEN** running `graphql:types` (graphql-codegen) fails, and because it is a `prebuild`/`prestart` hook, the build fails before runtime

#### Scenario: An additionalApi colliding with a standard operation aborts generation

- **GIVEN** an aggregate `iam/user` declaring an `additionalApi` whose derived name is `IamCreateUser`
- **WHEN** the frontend module codegen runs
- **THEN** generation aborts before writing any file
- **AND** the error names `iam/user`, the colliding name `IamCreateUser` and the remedy (rename the `additionalApi` path so its derived name differs)

#### Scenario: Two additionalApis of the same schema colliding abort generation

- **GIVEN** an aggregate declaring two `additionalApis` whose paths derive the same operation name
- **WHEN** the frontend module codegen runs
- **THEN** generation aborts before writing any file, naming both declarations

#### Scenario: A non-colliding additionalApi generates normally

- **GIVEN** an aggregate `iam/user` declaring an `additionalApi` whose derived name is `IamForgotPasswordUser`
- **WHEN** the frontend module codegen runs
- **THEN** the guard does not fire and the module is generated

#### Scenario: An additionalApi excluded from the ui layer is not checked

- **GIVEN** an aggregate `iam/user` declaring an `additionalApi` whose derived name is `IamCreateUser` and whose `excludedLayers` contains `ui`
- **WHEN** the frontend module codegen runs
- **THEN** the guard does not fire for that entry, because no frontend document is emitted for it

#### Scenario: An additionalApi excluded only from the graphql layer is still checked

- **GIVEN** an aggregate `iam/user` declaring an `additionalApi` whose derived name is `IamCreateUser` and whose `excludedLayers` is `[graphql]`
- **WHEN** the frontend module codegen runs
- **THEN** generation aborts with the collision error, because the `ui` layer is not excluded and its document is emitted
