# core-back-workspace-package Specification

## Purpose
TBD - created by archiving change consolidate-core-back-into-monorepo. Update Purpose after archive.
## Requirements
### Requirement: Shared dependencies resolve to a single copy

Every dependency declared as a peer by `packages/core-back` MUST resolve to exactly one physical file whenever both the backend and the package can resolve it. Of the 20 declared peers, 15 satisfy this and 5 are not resolvable from the consumer at all: `pnpm test:peer-singleton` reports 15 SHARED, 0 DUPLICATED, 5 NOT-RESOLVABLE-FROM-CONSUMER.

Those five — `exif-reader`, `lodash`, `sharp`, `uuid`, `uuid-validate` — are never declared by the backend and do not resolve from it: the only copies in the tree live inside `packages/core-back/node_modules`. Three of them (`exif-reader`, `lodash`, `sharp`) are there because the package also declares them as `devDependencies`; only `uuid` and `uuid-validate` are installed solely by `.npmrc`'s `auto-install-peers=true`. All five are plain dependencies wearing a peer label and carry no singleton requirement, so the check classifies them as reported-not-failed — nothing is duplicated when nothing resolves. Reclassifying those five from `peerDependencies` to `dependencies` is a stated non-goal of this change.

Two independent installs can never satisfy this property for any peer, because pnpm keys its store by resolved peers. One install satisfies it only while the declared version ranges agree: a skew forks the peer hash and splits a package in two even at an identical version. The property is therefore guarded by a committed check, not established once.

#### Scenario: Both sides resolve a peer to the same file

- **WHEN** a peer declared by `packages/core-back` that the backend can resolve is looked up by walking `node_modules` upward — the lookup Node performs at runtime, minus `NODE_PATH` and the global folders — once from `backend/src` and once from `packages/core-back/dist`
- **THEN** both walks return the same absolute path

> **Not `require.resolve`.** `createRequire().resolve` honours `NODE_PATH`, and several launchers export pnpm's global last-resort fallback in it, where every package in the store is reachable from anywhere. Measured through it, the same tree reported `20 SHARED · 0 NOT-RESOLVABLE` instead of the true `15 · 0 · 5`. A check whose verdict changes with the launcher measures the launcher, not the tree, so the lookup is performed by hand.

#### Scenario: A version-range skew that forks a peer fails the check

- **WHEN** the backend and the package declare ranges that resolve a shared peer to two different files, whether by version or by a forked pnpm peer hash
- **THEN** the check classifies it as duplicated and exits non-zero

#### Scenario: A peer the consumer never declares is reported, not failed

- **WHEN** the check runs against one of the five peers the backend cannot resolve
- **THEN** it is classified as not resolvable from the consumer and reported as a pre-existing, separately tracked gap, and the check still exits zero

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

#### Scenario: An exception constructed inside core-back is an instance of the consumer's HttpException

- **WHEN** core-back's Drizzle repository is called directly, through the container-resolved aggregate repository, with an id that does not exist, so the `NotFoundException` it throws is one core-back constructed
- **THEN** the rejected error is an `instanceof` the backend's own `HttpException`, its `getStatus()` is 404, and its message is the one core-back builds rather than any message a consumer handler would produce

#### Scenario: A not-found reaches the client as 404 over both transports

- **WHEN** an authenticated REST request and an authenticated GraphQL mutation each update or delete an aggregate by an id that does not exist
- **THEN** each answers 404 carrying the not-found message, and not a generic 500 or internal server error

> **Note on reachability.** The aggregate handlers generated by the CLI pre-check with `findByIdService` and throw their OWN `NotFoundException`, imported from the consumer's `@nestjs/common`. The transport scenario therefore exercises that handler path and its mapping, NOT the package boundary — only the direct-repository scenario above can detect a second physical `HttpException`.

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
