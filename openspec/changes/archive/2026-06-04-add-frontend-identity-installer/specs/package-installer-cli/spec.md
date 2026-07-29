## ADDED Requirements

### Requirement: `catalyst add frontend` SHALL offer a combined "Identity (IAM + OAuth)" package

The `FRONT_PACKAGES` catalog SHALL expose exactly one identity-related entry,
`{ name: 'Identity (IAM + OAuth)', packageFolder: 'identity', members: ['iam', 'o-auth'] }`,
and SHALL NOT expose standalone `iam` or `o-auth` entries. local-provider is indivisible on the
frontend: the o-auth admin UI is inert without iam's `CurrentAccountIamAdapter` (wired into
`aurora.provider.ts`), so a standalone o-auth install would leave a broken, account-less shell.

#### Scenario: Identity entry surfaces in the frontend select prompt

- **WHEN** the user runs `catalyst add frontend`
- **THEN** the interactive select lists "Identity (IAM + OAuth)" as a choice
- **AND** no "IAM" or "OAuth" standalone choice is offered

#### Scenario: No standalone identity entries are registered in FRONT_PACKAGES

- **WHEN** `FRONT_PACKAGES` is inspected
- **THEN** it contains the `identity` meta-package entry with `members: ['iam', 'o-auth']`
- **AND** it contains no entry whose `packageFolder` is `iam` or `o-auth`

### Requirement: The front handler SHALL dispatch a meta-package by copying every member template tree

`addFrontPackage` MUST resolve the selected `packageFolder` to its `PackageDefinition`. When the
definition declares `members`, it MUST copy each member template directory
(`frontend/packages/<member>`) into the resolved frontend workspace directory before running the
frontend meta-package installer exactly once. When `members` is absent, it MUST copy the single
`frontend/packages/<packageFolder>` directory as before. The copy MUST honor the existing
skip-existing-by-default semantics of `copyDirRecursive` (preserve existing files unless `--force`
is passed) and aggregate the skipped paths for the post-install report.

#### Scenario: Identity expands to iam and o-auth trees

- **WHEN** `addFrontPackage('identity', flags)` runs against a clean frontend install
- **THEN** the `iam` package tree is copied (producing `src/app/domains/admin/bounded-contexts/iam/**` and `public/i18n/iam/**`)
- **AND** the `o-auth` package tree is copied (producing `src/app/domains/admin/bounded-contexts/o-auth/**` and `public/i18n/o-auth/**`)
- **AND** the frontend `identity` installer runs exactly once after both copies complete

#### Scenario: Single-member packages keep the legacy copy behavior

- **WHEN** `addFrontPackage` resolves a definition with no `members`
- **THEN** only `frontend/packages/<packageFolder>` is copied
- **AND** if a frontend installer named `<packageFolder>` exists it runs once, otherwise the copy alone completes the install

### Requirement: `catalyst add frontend` SHALL run from the monorepo root and resolve a single frontend workspace directory

`addFrontPackage` MUST resolve `<process.cwd()>/frontend` as the single workspace directory used
for BOTH the template copy destination AND the frontend installer's `srcDirectory`. It MUST
validate that `<frontend>/src` exists before copying or wiring, and on failure MUST throw a clear
error instructing the operator to run the command from the monorepo root (the directory that
contains the `frontend/` folder). This eliminates the legacy copy-to-`.` ambiguity where the copy
target and the wiring target could diverge.

#### Scenario: Copy target and installer srcDirectory are the same directory

- **WHEN** `catalyst add frontend` runs from the monorepo root
- **THEN** the member trees are copied into `<root>/frontend`
- **AND** the frontend installer wires files under that same `<root>/frontend/src` tree

#### Scenario: Running outside the monorepo root fails fast

- **WHEN** `catalyst add frontend` runs from a directory that has no `frontend/src` child
- **THEN** the command throws an error naming the expected `frontend/` workspace location
- **AND** no partial copy or wiring is performed

### Requirement: The frontend Identity installer SHALL register routes, navigation, and icons for both members

The frontend `identity` installer MUST, for EACH member bounded context (`iam` and `o-auth`),
reuse the existing idempotent `CodeWriter` wiring methods to merge the four shared composition-root
files the copy step skips:

- `declareFrontBoundedContext()` — add a lazy child route for the bounded context to the admin
  `routes.ts` `children[]`.
- `registerFrontNavigation()` — add the `import { <bc>Navigation }` and spread `...<bc>Navigation`
  into `navMain[]` in `navigation-data.ts`.
- `registerBcAggregatorInNavMain(srcDirectory, boundedContextName)` — add the
  `import { <bc>Icons }` and spread `...<bc>Icons` into `provideIcons({})` in the sidebar
  `nav-main.ts`.

The installer MUST NOT reimplement route/navigation/icon registration logic; it MUST drive the
existing methods.

#### Scenario: Both members are routed

- **WHEN** the frontend `identity` installer finishes
- **THEN** the admin `routes.ts` `children[]` contains a `{ path: 'iam', loadChildren: … iamRoutes }` entry
- **AND** it contains a `{ path: 'o-auth', loadChildren: … oAuthRoutes }` entry

#### Scenario: Both members appear in the sidebar navigation

- **WHEN** the frontend `identity` installer finishes
- **THEN** `navigation-data.ts` imports `iamNavigation` and `oAuthNavigation` and spreads both into `navMain[]`
- **AND** `nav-main.ts` imports `iamIcons` and `oAuthIcons` and spreads both into `provideIcons({})`

### Requirement: The frontend Identity installer SHALL swap `aurora.provider.ts` to the IAM current-account adapter

The frontend `identity` installer MUST edit the consumer's `src/app/aurora.provider.ts` so the
`{ provide: CurrentAccountService, useClass: … }` provider uses `CurrentAccountIamAdapter` instead
of `AnonymousCurrentAccountAdapter`. It MUST add the import of `CurrentAccountIamAdapter` from
`./domains/admin/bounded-contexts/iam/account` and MUST remove the now-unused
`AnonymousCurrentAccountAdapter` named import from `@aurora`. This op runs once (iam-specific), not
per member.

#### Scenario: CurrentAccountService binds to the IAM adapter

- **WHEN** the frontend `identity` installer finishes
- **THEN** `aurora.provider.ts` declares `{ provide: CurrentAccountService, useClass: CurrentAccountIamAdapter }`
- **AND** `CurrentAccountIamAdapter` is imported from `./domains/admin/bounded-contexts/iam/account`
- **AND** the `@aurora` import no longer names `AnonymousCurrentAccountAdapter`

#### Scenario: The other Aurora providers are preserved

- **WHEN** the swap completes
- **THEN** `provideAuthentication()`, `provideApollo()`, the `AuthenticationService` provider, `provideAuthenticatedInitializer(...)`, the `AUTH_GUARD` binding, `provideValidationMessages(...)`, and the `LangService` initializer remain present and unchanged

### Requirement: The frontend Identity installer SHALL be idempotent on all wiring

The frontend `identity` installer MUST be safe to run more than once (e.g. via `catalyst add
frontend --force` or after a partial failure) and MUST NOT duplicate route entries, navigation
imports/spreads, icon imports/spreads, or the `aurora.provider.ts` adapter swap.

#### Scenario: Second run does not duplicate route/nav/icon wiring

- **WHEN** the frontend `identity` installer has wired the four shared files once
- **AND** it runs again
- **THEN** each member route appears exactly once in `routes.ts`
- **AND** each `...<bc>Navigation` spread appears exactly once in `navMain[]`
- **AND** each `...<bc>Icons` spread appears exactly once in `provideIcons({})`

#### Scenario: Second run does not re-mangle aurora.provider.ts

- **WHEN** `aurora.provider.ts` already binds `CurrentAccountIamAdapter`
- **AND** the installer runs a second time
- **THEN** the provider still binds `CurrentAccountIamAdapter` exactly once
- **AND** no duplicate `CurrentAccountIamAdapter` import is added
- **AND** `AnonymousCurrentAccountAdapter` is not reintroduced

### Requirement: The frontend Identity installer SHALL format the wired files with the consumer's Prettier

After saving the ts-morph edits, the frontend `identity` installer MUST run the consumer's own
Prettier (`npx prettier --write`) over the four shared files it touched (`routes.ts`,
`navigation-data.ts`, `nav-main.ts`, `aurora.provider.ts`), so that the consumer's
`eslint-plugin-prettier` + `prettier-plugin-organize-imports` configuration passes without further
changes. A Prettier failure MUST NOT abort an otherwise-correct install (warn and continue).

#### Scenario: Wired files match the consumer's formatting

- **WHEN** the frontend `identity` installer finishes on a consumer that uses eslint-plugin-prettier
- **THEN** the four touched files are formatted with the consumer's Prettier config
- **AND** the install does not abort if the format pass fails

### Requirement: The frontend Identity installer SHALL NOT add login UI, dependencies, or touch navigation i18n

The frontend `identity` installer MUST NOT add any npm dependency, MUST NOT scaffold login UI
(the `domains/auth/` sign-in flow and the `authenticationPasswordGuard` `AUTH_GUARD` binding ship
in the application scaffold already), and MUST NOT modify the eager navigation i18n files
(`public/i18n/navigation/{en,es}.json`) — every navigation key the installed bounded contexts
reference is already present there, and each BC ships its own lazy `public/i18n/<bc>/{en,es}.json`
via the copy step.

#### Scenario: No dependencies and no login UI are added

- **WHEN** the frontend `identity` installer finishes
- **THEN** the consumer's frontend `package.json` dependencies are unchanged
- **AND** no files under `domains/auth/` are created or modified

#### Scenario: Navigation i18n is untouched

- **WHEN** the frontend `identity` installer finishes
- **THEN** `public/i18n/navigation/en.json` and `public/i18n/navigation/es.json` are byte-identical to their scaffolded content
- **AND** `public/i18n/iam/` and `public/i18n/o-auth/` exist (copied by the member trees)
