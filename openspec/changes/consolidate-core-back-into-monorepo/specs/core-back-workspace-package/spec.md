## ADDED Requirements

### Requirement: Shared dependencies resolve to a single copy

Every dependency declared as a peer by `packages/core-back` MUST resolve to exactly one physical file, whether resolution starts from the backend or from the package itself. This is the defining property of the change: two independent installs can never satisfy it, because pnpm keys its store by resolved peers.

#### Scenario: Both sides resolve a peer to the same file

- **WHEN** `require.resolve` is called for any peer declared by `packages/core-back`, once from `backend/src` and once from `packages/core-back/dist`
- **THEN** both calls return the same absolute path

#### Scenario: The shared class has a single identity

- **WHEN** `ConfigService` is imported from the backend and from core-back and the two references are compared with `===`
- **THEN** they are the same class

#### Scenario: The duplicate-declaration typecheck error disappears

- **WHEN** `tsc --noEmit` runs over the backend project
- **THEN** it reports zero errors, and in particular no TS2345 naming a private property declared twice

### Requirement: The backend consumes the built dist through the workspace protocol

The backend SHALL depend on `@aurorajs.dev/core-back` with the `workspace:*` protocol and MUST consume its built `dist` output, not its sources. Source consumption via tsconfig paths is explicitly out of scope: it would recompile core-back with the backend's tsconfig, and NestJS dependency injection relies on the package's own `emitDecoratorMetadata` settings.

#### Scenario: The dependency is declared as a workspace package

- **WHEN** `backend/package.json` is inspected
- **THEN** `@aurorajs.dev/core-back` is declared as `workspace:*` and no `link:` or `file:` specifier remains

#### Scenario: The published artifact keeps its shape

- **WHEN** `npm pack` runs inside `packages/core-back`
- **THEN** the tarball contains only `dist`, and `main`, `types` and `exports` resolve inside it exactly as they did before the migration

### Requirement: Exceptions cross the package boundary with their intended status

An exception thrown inside core-back MUST reach the client with the status it declares, over both the REST and the GraphQL transport. Before this change the consumer's exception filter could not recognise it, because the `HttpException` base class came from a second physical copy. Referenced by `BR-PROD-POSITION-005` and `BR-BPP-SUPPLIER-DOCUMENT-003`, which document `404 NotFound` responses.

#### Scenario: Update by nonexistent id answers 404 over REST

- **WHEN** an authenticated REST request updates an aggregate by an id that does not exist, reaching the `NotFoundException` thrown by core-back's Drizzle repository
- **THEN** the response status is 404 and not a generic 500

#### Scenario: Delete by nonexistent id answers NOT_FOUND over GraphQL

- **WHEN** an authenticated GraphQL mutation deletes an aggregate by an id that does not exist, reaching the same `NotFoundException`
- **THEN** the GraphQL error carries the not-found status and not a generic internal server error

### Requirement: Configuration is served by a single instance

The backend and core-back MUST read configuration from one `ConfigService` instance backed by one `ConfigModule.forRoot()`. Two instances happen to agree today only because every value lives in `process.env`; values contributed by `load` factories or transformed by a validation schema would be visible to only one of them.

#### Scenario: A value contributed outside process.env is visible to core-back

- **WHEN** a configuration value is registered through a `load` factory rather than a raw environment variable
- **THEN** code inside core-back reading that key through `ConfigService` receives the registered value

### Requirement: The product and library version lines stay separate

A product version bump MUST NOT alter the version of any publishable workspace package. The product line covers root, backend and frontend in lockstep and is tagged `vX.Y.Z` without publishing; core-back carries an independent library semver that is published to npm.

#### Scenario: Bumping the product leaves the library untouched

- **WHEN** the version bump script runs against the product
- **THEN** `packages/core-back/package.json` keeps its own version unchanged

#### Scenario: Adding a publishable package to the bump list fails the guard

- **WHEN** a publishable workspace package is added to the list of `package.json` files the bump script rewrites
- **THEN** the guard test fails with a message explaining that the two version lines must stay separate

### Requirement: Live development requires no manual watcher

Starting the development environment MUST also start core-back's TypeScript watcher, so that editing its sources refreshes what the backend consumes. Before this change the watcher had to be started by hand in a separate repository.

#### Scenario: The dev command starts the package watcher

- **WHEN** the root development command runs
- **THEN** core-back's watcher runs alongside the backend and frontend processes

### Requirement: The package suite runs in CI on its own paths

Continuous integration MUST run core-back's test suite when its files change, using the repository's existing path-filtered workflow pattern so that unrelated changes do not trigger it.

#### Scenario: A change inside the package triggers its suite

- **WHEN** a pull request modifies files under `packages/core-back/`
- **THEN** the workflow running that package's tests is triggered

#### Scenario: An unrelated change does not trigger it

- **WHEN** a pull request modifies only frontend files
- **THEN** the workflow running core-back's tests is not triggered
