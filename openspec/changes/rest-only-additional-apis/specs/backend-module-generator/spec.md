## ADDED Requirements

### Requirement: Additional-API artifacts are emitted per declared layer

The backend generator SHALL decide every artifact of an `additionalApis` entry from the entry's resolved `excludedLayers`: the REST controller belongs to the `rest` layer, the resolver and the entry's query or mutation field in the module SDL belong to the `graphql` layer, and the `@app` handler belongs to the `app` layer. An artifact SHALL be suppressed only when its OWN layer is excluded. The same decision SHALL govern the file walk (which files are written), the `@api` module barrel (which controllers and resolvers are imported, exported and registered), the `@app` module barrel (which handlers are imported, exported and registered) and the module SDL (which additional-API field is declared), so a file that is not written is never exported, registered or declared.

The existing `excludedFiles` gate on these artifacts SHALL stay in force: an artifact is emitted only when both its layer is not excluded AND its path is not listed in `excludedFiles`.

When every additional API of a kind (`query` or `mutation`) is excluded from `graphql` and the module emits no standard operation of that kind, the module SDL SHALL NOT declare an empty `type Query` or `type Mutation` block, following the same rule that already decides whether those blocks are emitted.

A module whose `additionalApis` declare no `excludedLayers` SHALL generate byte-identical backend output.

#### Scenario: A REST-only additional API

- **GIVEN** a module whose `additionalApis` contains a `mutation` entry `iam/user/forgot-password` with `excludedLayers: [graphql, ui]`
- **WHEN** the backend module codegen runs
- **THEN** the `iam-forgot-password-user.controller.ts` controller is written and registered in the `<Bc><Mod>ApiControllers` barrel array
- **AND** the `iam-forgot-password-user.resolver.ts` resolver is not written and the `<Bc><Mod>ApiResolvers` barrel array does not reference it
- **AND** the module SDL declares no `iamForgotPasswordUser` mutation field
- **AND** the `@app` forgot-password handler is written and exported by the `@app` module barrel

#### Scenario: A GraphQL-only additional API

- **GIVEN** a module whose additional API declares `excludedLayers: [rest]`
- **WHEN** the backend module codegen runs
- **THEN** its controller is neither written nor registered
- **AND** its resolver is written and registered, its SDL field is declared and its `@app` handler is written and exported

#### Scenario: An additional API excluded from the application layer

- **GIVEN** a module whose additional API declares `excludedLayers: [app]`
- **WHEN** the backend module codegen runs
- **THEN** its `@app` handler is neither written nor exported
- **AND** its controller, resolver and SDL field are emitted exactly as declared

#### Scenario: The SDL drops an emptied operation block

- **GIVEN** a module that emits no standard mutation and whose only `mutation` additional APIs all declare `graphql` in `excludedLayers`
- **WHEN** the backend module codegen runs
- **THEN** the module SDL declares no `type Mutation` block

#### Scenario: excludedFiles still gates a kept layer

- **GIVEN** a module whose additional API declares `excludedLayers: [graphql]` and whose `excludedFiles` lists that entry's controller
- **WHEN** the backend module codegen runs
- **THEN** neither the controller nor the resolver is written or registered
- **AND** the `@app` handler is written and exported

#### Scenario: No excludedLayers, no change

- **GIVEN** a module whose `additionalApis` declare no `excludedLayers`
- **WHEN** the backend module codegen runs
- **THEN** every emitted backend file is byte-identical to the output of the generator before this change
