# frontend-graphql-documents

## ADDED Requirements

### Requirement: Per-aggregate GraphQL fragment replaces the `fields` string

The `<module>.graphql.ts` template SHALL emit exactly one named GraphQL fragment per aggregate — `fragment <AggregateName>Fields on <AggregateName>` — carrying the exact field selection that the removed `export const fields` string carried (own scalars, relation subselection blocks, embedded-i18n `<field>I18n` renaming, and `translatedLocales`), and SHALL NOT emit an `export const fields` string. The fragment MUST be exported as a `DocumentNode` const named `<camelCaseAggregateName>Fields` (e.g. `iamUserFields`). The fragment name MUST be `<AggregateName>Fields` (PascalCase of `aggregateName`), which is globally unique because `aggregateName` is globally unique — a requirement of the operation plugin's global fragment registry.

The selection contract is byte-equivalent to the pre-change `fields` string: no field is added or removed by this change, only its container (a runtime-composable string → a real GraphQL fragment).

#### Scenario: Aggregate emits a single named fragment

- **WHEN** the codegen emits `<module>.graphql.ts` for an aggregate `IamUser`
- **THEN** the file contains `export const iamUserFields = gql\`fragment IamUserFields on IamUser { ... }\``
- **AND** the file does NOT contain `export const fields = \`...\``

#### Scenario: Fragment selection mirrors the former fields string

- **WHEN** the codegen emits the fragment for an aggregate whose former `fields` string selected `id`, an embedded-i18n `labelI18n`, a many-to-one `section { ... }` block, and `translatedLocales`
- **THEN** the fragment body selects exactly those same fields (byte-equivalent selection), differing only by being wrapped in `fragment IamUserFields on IamUser { ... }`

### Requirement: Object-body operations spread the fragment and attach its definition

Every emitted operation whose selection has an object body SHALL spread the aggregate fragment (`...<AggregateName>Fields`) inside its selection AND attach the fragment definition to the operation document by interpolating the fragment const (`${<camelCaseAggregateName>Fields}`) into the `gql` template, so the operation is both statically analyzable at build (graphql-codegen resolves the spread via its global fragment registry) and complete at runtime (Apollo ships the fragment definition over the wire). The operations that spread the fragment are: `getQuery`, `findByIdQuery`, `findQuery`, `createMutation`, `updateByIdMutation`, `updateMutation`, `deleteByIdMutation`, `deleteMutation`, and every additionalApi QUERY.

The following operations MUST NOT spread the fragment because they have no object body: `paginationQuery` (its `rows` is a JSON scalar with no subselection), `insertMutation` (returns `Boolean`), and every additionalApi MUTATION (returns `Boolean`). The `#FIELDS` placeholder and the `${fields}` string interpolation MUST NOT appear in any emitted operation.

#### Scenario: A query spreads the fragment and interpolates its definition

- **WHEN** the codegen emits `getQuery` for aggregate `IamUser`
- **THEN** the operation selection contains `...IamUserFields`
- **AND** the `gql` template interpolates `${iamUserFields}` so the fragment definition travels with the operation
- **AND** the operation contains no `#FIELDS` placeholder

#### Scenario: paginationQuery carries no fragment

- **WHEN** the codegen emits `paginationQuery`
- **THEN** the operation selects `total`, `rows`, `count` with no object subselection and no fragment spread

#### Scenario: insertMutation and additionalApi mutation carry no fragment

- **WHEN** the codegen emits `insertMutation` or an additionalApi mutation (both return a scalar)
- **THEN** neither spreads a fragment nor interpolates a fragment definition

### Requirement: Every emitted document is typed as a TypedDocumentNode

Each emitted operation const and the fragment const SHALL be annotated with `TypedDocumentNode<TResult, TVariables>`, so that consumers infer the operation's result and variables types from the document itself. The generator MUST import `TypedDocumentNode` from `@apollo/client/core` (which re-exports it from `@graphql-typed-document-node/core`, already in the dependency tree via Apollo Client v4 — no new runtime dependency) and MUST import the per-operation `<Operation>Query`/`<Operation>QueryVariables` and `<Operation>Mutation`/`<Operation>MutationVariables` types from the generated types module (`src/app/aurora.types.ts`). Because `TypedDocumentNode<R, V>` adds only optional phantom fields over `DocumentNode`, a `gql\`...\`` value is assignable to the annotated const with no cast.

The operation type names the generator imports MUST match the operation names it emits (deterministic: `<Bc><Op><Module(s)>` PascalCase + `Query`/`QueryVariables`/`Mutation`/`MutationVariables` suffix), so the annotation resolves against the `typescript-operations` output.

#### Scenario: A query const is annotated with its inferred document type

- **WHEN** the codegen emits `getQuery` for aggregate `IamUser` whose GraphQL operation is named `IamGetUsers`
- **THEN** the const is annotated `export const getQuery: TypedDocumentNode<IamGetUsersQuery, IamGetUsersQueryVariables> = gql\`...\``
- **AND** `TypedDocumentNode` is imported from `@apollo/client/core`
- **AND** `IamGetUsersQuery` / `IamGetUsersQueryVariables` are imported from the generated `aurora.types.ts`

#### Scenario: A mutation const gains a document type for the first time

- **WHEN** the codegen emits `createMutation` for an aggregate whose GraphQL mutation is named `IamCreateUser`
- **THEN** the const is annotated `TypedDocumentNode<IamCreateUserMutation, IamCreateUserMutationVariables>`

### Requirement: The consumer codegen config validates every document at build

The scaffolded `codegen.ts` SHALL configure a `documents` glob over the frontend's `*.graphql.ts` files and add the `@graphql-codegen/typescript-operations` plugin to the generated types output, alongside the existing `@graphql-codegen/typescript` plugin, so that every emitted operation is validated against the backend schema at build time and its per-operation result/variables types are generated. The existing `typescript`-only schema-types generation MUST be preserved (same scalars, `useTypeImports`, `strictScalars`, naming). The validation MUST hook into the existing `graphql:types` step (already wired to the frontend `prebuild`/`prestart` scripts) — no CI change is required.

A document referencing a field the schema does not expose MUST fail the build (this is the primary purpose of the change). Operation names across all documents in the glob MUST be globally unique — two operations sharing a name corrupt `typescript-operations` output; the generator's `<Bc><Op><Module(s)>` naming guarantees uniqueness for generated modules, and hand-written documents are the consumer's responsibility to keep unique.

#### Scenario: codegen runs both plugins with a documents glob

- **WHEN** the scaffolded `codegen.ts` is generated
- **THEN** the output generating `aurora.types.ts` lists both `typescript` and `typescript-operations` in its `plugins`
- **AND** a `documents` glob targeting the frontend `*.graphql.ts` files is configured

#### Scenario: A document with an invalid field fails the build

- **WHEN** an emitted or hand-written document selects a field the backend schema does not expose
- **THEN** running `graphql:types` (graphql-codegen) fails, and because it is a `prebuild`/`prestart` hook, the build fails before runtime

### Requirement: Runtime field composition is removed (clean break)

The runtime GraphQL field-composition mechanism SHALL be removed entirely. The scaffold MUST NOT ship `parse-gql-fields.ts` nor re-export `parseGqlFields` from the `@aurora/modules/graphql` barrel. The four query fetchers (`queryFind`, `queryGet`, `queryFindById`, `queryPaginate`) MUST NOT accept a `fields?: string` parameter and MUST use the passed document as-is (no `parseGqlFields` call). The list-config/detail-config objects MUST NOT carry a `fields` field, and the `useGraphqlList`/`useGraphqlDetail`/`useAggregateShell` composables, the `useGraphqlPaginate`/`useGraphqlFindById` atoms, and the `GraphQLStatements` type MUST NOT reference `fields`. The query fetchers SHALL infer their result and variables types from the passed `TypedDocumentNode` rather than from a caller-supplied `<T>` — except `queryPaginate`, which SHALL retain an explicit caller-supplied `<T>` for the row-item type: `paginationQuery` carries no fragment (its `rows` field is a JSON scalar with no subselection), so nothing in the document can infer it (mirrors design.md D3 and briefing §4). The mutation fetchers SHALL be typed from the document instead of `Record<string, unknown>`.

#### Scenario: Query fetcher has no fields parameter and no parseGqlFields

- **WHEN** the scaffolded `queryGet` fetcher is generated
- **THEN** its signature has no `fields?: string` parameter
- **AND** it does not call `parseGqlFields`
- **AND** `parse-gql-fields.ts` is not present in the scaffold and is not re-exported by the `@aurora/modules/graphql` barrel

#### Scenario: Config objects and composables drop the fields field

- **WHEN** the scaffolded fetchers/composables and the generated `*.list-config.ts` / `*.detail-config.ts` are produced
- **THEN** neither `<MOD>_LIST_CONFIG` nor `<MOD>_DETAIL_CONFIG` contains a `fields` field
- **AND** `useGraphqlList`, `useGraphqlDetail`, `useGraphqlPaginate`, `useGraphqlFindById`, and `GraphQLStatements` contain no `fields` reference
