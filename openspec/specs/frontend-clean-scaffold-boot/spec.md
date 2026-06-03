# frontend-clean-scaffold-boot Specification

## Purpose
TBD - created by archiving change none-mode-frontend-scaffold. Update Purpose after archive.
## Requirements
### Requirement: Clean scaffold compiles against the resolved Apollo version

The published frontend scaffold SHALL type-check against the `@apollo/client` version a fresh install
resolves, including the 4.2 *declared default options* API. The framework SHALL declare the default
options it sets (`errorPolicy` for `watchQuery` and `query`) via an `@aurora`-level module augmentation,
and the catalyst lockfile SHALL be aligned to that Apollo version so source and fresh installs build
against the same types.

#### Scenario: Fresh install type-checks apollo.factory.ts
- **WHEN** a clean scaffold is installed and resolves the current `@apollo/client` major (4.2.x)
- **THEN** `apollo.factory.ts` compiles with no `errorPolicy` type error
- **AND** the default options `errorPolicy: 'ignore'` (watchQuery) and `errorPolicy: 'all'` (query) are accepted

#### Scenario: Catalyst source and fresh install share Apollo types
- **WHEN** the catalyst lockfile is inspected
- **THEN** it pins the same `@apollo/client` version range the fresh install resolves, so a build that passes in catalyst also passes in the scaffold

### Requirement: Clean scaffold carries no dangling bounded-context references

The published scaffold MUST NOT import any IAM or o-auth bounded-context module that the packager
excluded from the scaffold. The packager SHALL strip every reference to the absent bounded contexts from
the wiring files: navigation imports/spreads, per-bounded-context icon imports/spreads, and the
current-account provider.

#### Scenario: navigation-data.ts has no o-auth reference
- **WHEN** the scaffold's `navigation-data.ts` is built
- **THEN** it does not import `oAuthNavigation` and does not spread it into `navMain`

#### Scenario: nav-main.ts has no per-BC icon references
- **WHEN** the scaffold's `nav-main.ts` is built
- **THEN** it does not import `iamIcons` or `oAuthIcons` and does not spread them into `provideIcons`

#### Scenario: aurora.provider.ts has no IAM adapter reference
- **WHEN** the scaffold's `aurora.provider.ts` is built
- **THEN** it does not import `CurrentAccountIamAdapter` from the iam bounded context

### Requirement: Clean scaffold boots in none-mode with a framework-default account

A clean scaffold (no IAM bounded context) SHALL provide `CurrentAccountService` from a framework-default
anonymous adapter living in `@aurora`, with zero `@app`/`@api`/bounded-context coupling, so the
authenticated initializer resolves and the application boots. The default adapter SHALL be wired into the
scaffold only (by the packager), never registered in the catalyst source module.

#### Scenario: Authenticated initializer resolves without IAM
- **WHEN** the scaffold boots and `provideAuthenticatedInitializer(() => inject(CurrentAccountService).load())` runs
- **THEN** `CurrentAccountService` resolves to the framework-default anonymous adapter
- **AND** no `NullInjectorError` is thrown

#### Scenario: Anonymous default is scaffold-only
- **WHEN** the catalyst source `aurora.provider.ts` is inspected
- **THEN** it wires the IAM-coupled adapter (not the anonymous default), and the anonymous default is present only in the published scaffold

