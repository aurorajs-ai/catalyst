## MODIFIED Requirements

### Requirement: The CLI SHALL keep one package catalog in which each package declares its halves

`packages/cli/src/generator/domain/config.ts` SHALL hold one catalog, `PACKAGES`, replacing
`BACK_PACKAGES` and `FRONT_PACKAGES`. Each `PackageDefinition` SHALL declare `name`, `packageFolder`,
optional `members`, and a required `halves` field, a non-empty list of `'back'` and/or `'front'`. The
CLI SHALL install exactly the halves a package declares. It SHALL NOT infer a half by probing whether a
template directory exists. A package that declares both halves installs the backend and the frontend of
each member bounded context, so a bounded context installed in the backend always has its frontend
installed too (owner rule). The catalog SHALL be:

| `packageFolder` | `members` | `halves` |
| --- | --- | --- |
| `authorization-code` | — | `['back']` |
| `automation` | — | `['back', 'front']` |
| `business-partner-portal` | — | `['back', 'front']` |
| `common` | — | `['back', 'front']` |
| `fiscal` | — | `['back', 'front']` |
| `identity` | `['iam', 'o-auth', 'tools']` | `['back', 'front']` |
| `production-planning` | — | `['back', 'front']` |
| `queue-manager` | — | `['back', 'front']` |
| `reporting` | — | `['back', 'front']` |
| `sap-integration` | — | `['back', 'front']` |
| `storage-account` | — | `['back']` |
| `tools` | — | `['back', 'front']` |

The catalog SHALL expose no standalone `iam` or `o-auth` entry. local-provider is indivisible, on both
halves:

- in the backend, the `iam-client-reader` bridge binds an iam-owned token to an o-auth adapter;
- in the frontend, the o-auth admin UI is inert without iam's `CurrentAccountIamAdapter`.

`tools` is a member of identity because `o-auth` reads the `tools` key-value store at runtime. `tools`
is also its own package. `production-planning` and `reporting` are not members of identity and require
it. Each bounded context of the supplier portal is its own package, never grouped in a meta-package:
`common`, `storage-account`, `fiscal`, `automation`, `sap-integration` and `business-partner-portal`.
`storage-account` has no frontend, so it declares only the backend half.

#### Scenario: One catalog with declared halves

- **WHEN** `PACKAGES` is inspected
- **THEN** it contains exactly the twelve entries of the table, each with a non-empty `halves`
- **AND** `BACK_PACKAGES` and `FRONT_PACKAGES` no longer exist
- **AND** it contains no entry whose `packageFolder` is `iam` or `o-auth`

#### Scenario: Halves are declared, not probed

- **WHEN** a test adds an entry declaring `halves: ['back']` whose `frontend/packages/<folder>` template directory exists
- **THEN** `catalyst add <folder>` installs only the backend half

#### Scenario: The supplier portal is not a meta-package

- **WHEN** `PACKAGES` is inspected
- **THEN** none of `common`, `storage-account`, `fiscal`, `automation`, `sap-integration` and `business-partner-portal` declares `members`

## ADDED Requirements

### Requirement: A supplier-portal package SHALL declare its prerequisites in its banner and the CLI SHALL NOT check them

Each backend installer of `common`, `storage-account`, `fiscal`, `automation`, `sap-integration` and
`business-partner-portal` SHALL return a banner that names, as `catalyst add <package>` commands, the
packages that must be installed before it, in install order. The prerequisites SHALL be:

| Package | Prerequisites, in install order |
| --- | --- |
| `common` | `identity` |
| `storage-account` | `identity` |
| `automation` | `identity` |
| `fiscal` | `identity`, `common` |
| `sap-integration` | `identity`, `queue-manager` |
| `business-partner-portal` | `identity`, `queue-manager`, `common`, `storage-account`, `automation`, `fiscal`, `sap-integration` |

`queue-manager` is a prerequisite of `sap-integration` and `business-partner-portal` because it owns the
only global queue connection both bounded contexts register their queues against (`queue-connection`).
No installer SHALL inspect the project to detect whether a prerequisite is installed, and none SHALL
skip a step because a prerequisite is missing: a missing prerequisite surfaces as a compile error of the
project.

#### Scenario: The portal banner lists every prerequisite in order

- **WHEN** the backend `business-partner-portal` installer finishes
- **THEN** its banner names `catalyst add identity`, `catalyst add queue-manager`, `catalyst add common`, `catalyst add storage-account`, `catalyst add automation`, `catalyst add fiscal` and `catalyst add sap-integration`, in that order

#### Scenario: An installer does not probe for its prerequisites

- **WHEN** `catalyst add fiscal` runs on a project that has `identity` but not `common`
- **THEN** the installer performs every wiring step and prints its banner
- **AND** it neither fails nor skips a step on account of the missing `common`

### Requirement: Each supplier-portal package SHALL ship its bounded context and wire it into the composition roots

Each of the six packages SHALL be published by `scripts/packager/backend/<bc>.mjs` and, except
`storage-account`, by `scripts/packager/frontend/<bc>.mjs`, into
`packages/cli/src/templates/{backend,frontend}/packages/<bc>`. The backend tree SHALL carry
`@api/<bc>`, `@app/<bc>`, `@bridges/<bc>` when it exists, the `@bridges/providers/*.bridge.ts` files whose
port token belongs to the package (see the next requirement for the relocated adapters), the
`@config/<bc>` composition point when the bounded context has one, and the optional acceptance tests and
Postman collection; the frontend tree SHALL carry the admin app of the bounded context and its
`public/i18n/<bc>` dictionaries. Each package SHALL ship the business-rule files and the navigation i18n
fragment of its bounded context as the existing sidecar requirements state.

The backend installer SHALL: declare the bounded context's root module in `app.module.ts`; register in
`BridgesModule` the supplier modules, bridge providers and port tokens of the bridges the package ships,
exporting only tokens; add the package's bridge files to the `@bridges/providers/index.ts` barrel;
register the bounded context in both Drizzle aggregators with every aggregate the reference
`aurora-field-schemas.ts` registers for it (custom-field value schemas included); declare in
`crossBcRelations` every relation the reference `aurora-drizzle-schema.ts` declares with a table of the
bounded context as owner; format the touched files with the consumer's Prettier; and regenerate the
GraphQL typings last. The frontend installer SHALL route the bounded context, add its navigation and
register its icons. A second run of either installer SHALL leave every touched file unchanged.

Every banner SHALL list the steps the app owner still performs: the Drizzle migration
(`pnpm db:generate --name <bc>`) when the bounded context owns tables, the restart that seeds the
bounded context, and the grant to roles of the permissions its seed defines (`<bcCamelCase>.access`
and its modules' permissions when the seed defines them), which the package does not assign.

#### Scenario: Installing automation wires its ports and its relations to iam

- **WHEN** `catalyst add automation` runs on a project that has `identity`
- **THEN** `BridgesModule.imports` lists `AutomationModule`, `providers` lists the five `automation*Bridge` providers and `exports` lists the five `AUTOMATION_*` tokens and no adapter class
- **AND** `crossBcRelations` declares the `account` relation of `automationStateMachineHistory`, the `roles` relation of `automationStateMachineTransition` and the `role` relation of `automationStateMachineTransitionRole`

#### Scenario: Installing storage-account installs only the backend

- **WHEN** `catalyst add storage-account` runs
- **THEN** `BridgesModule` wires `STORAGE_ACCOUNT_FILE_MANAGER` and `STORAGE_ACCOUNT_SIGNED_URL`
- **AND** no file under `frontend/` is created or changed

#### Scenario: A second run changes nothing

- **WHEN** any of the six backend or five frontend installers runs twice on the same project
- **THEN** the second run leaves `app.module.ts`, `bridges.module.ts`, `@bridges/providers/index.ts`, both Drizzle aggregators, `routes.ts`, `navigation-data.ts` and `nav-main.ts` byte-identical

#### Scenario: The banner names the owner's remaining steps

- **WHEN** a supplier-portal backend installer of a bounded context that owns tables finishes
- **THEN** its banner contains `pnpm db:generate` and the `<bcCamelCase>.access` permission name

#### Scenario: A bounded context without tables omits the migration step

- **WHEN** `catalyst add storage-account` finishes
- **THEN** its banner does not contain `pnpm db:generate`
- **AND** it names the `storageAccount.fileManager.*` permissions its seed defines

### Requirement: An adapter whose supplier ships in another installable package SHALL ship with the consumer package

When the supplier bounded context of a cross-BC adapter ships in a package that can be installed without
the consumer, the adapter SHALL live in the consumer's `@bridges/<consumer-bc>/<feature>/adapters/` and
ship in the consumer's package; the supplier module SHALL export only the services the adapter injects
and SHALL NOT register or export the adapter (HR-BRIDGES-003, E3). This SHALL hold for:

| Port token | Consumer package that ships the adapter | Supplier |
| --- | --- | --- |
| `FISCAL_GEOGRAPHY_READER` | `fiscal` | `common` |
| `BUSINESS_PARTNER_PORTAL_COUNTRY_READER` | `business-partner-portal` | `common` |
| `BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER` | `business-partner-portal` | `fiscal` |
| `BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE` | `business-partner-portal` | `sap-integration` |

The consumer's installer SHALL register the adapter and its bridge in `BridgesModule.providers`, add
the supplier module to `BridgesModule.imports`, and export only the port token. No file of the
`common`, `fiscal` or `sap-integration` package trees SHALL import `@bridges/business-partner-portal`,
and no file of the `common` package tree SHALL import `@bridges/fiscal`.

#### Scenario: The base packages import none of their consumers

- **WHEN** the packages are published
- **THEN** no `.ts` file of the `common` package tree imports `@bridges/fiscal` or `@bridges/business-partner-portal`
- **AND** no `.ts` file of the `fiscal` or `sap-integration` package trees imports `@bridges/business-partner-portal`

#### Scenario: The portal installer registers the adapters it carries

- **WHEN** `catalyst add business-partner-portal` runs
- **THEN** `BridgesModule.providers` lists the country-reader, purchase-tax-reader and sap-pull-queue adapters with their bridges, `imports` lists `CommonModule`, `FiscalModule` and `SapIntegrationModule`, and `exports` lists the three port tokens and no adapter class

### Requirement: The queue-owning packages SHALL register their queues in the queue-manager registry

The backend installers of `sap-integration` and `business-partner-portal` SHALL ship their queue module
and queue constants under `@config/bullmq/`, re-export them from the `@config/bullmq/index.ts` barrel by
appending lines (never rewriting the barrel), and add every queue of the bounded context to the
consumer's `@app/queue-manager/queue-registry.providers.ts`: one entry in the queue-name list, one
retention entry (completed and failed) and one worker-concurrency entry per queue, importing the names,
retention and concurrency constants from the bounded context's queue constants file. The registration SHALL work on the empty registry the
`queue-manager` package ships and on a registry another package already extended, and SHALL be
idempotent. `sap-integration` registers its two queues; `business-partner-portal` registers its seven.

#### Scenario: Bull Board lists the queues of an installed bounded context

- **WHEN** `catalyst add sap-integration` runs on a project with `queue-manager`
- **THEN** the registry's queue-name list holds `SAP_SYNC_QUEUE` and `SAP_PULL_QUEUE`
- **AND** the retention map holds an entry for each with its completed and failed retention constants
- **AND** the concurrency map holds an entry for each with its concurrency constant

#### Scenario: Two packages extend the same registry

- **WHEN** `sap-integration` and then `business-partner-portal` are installed
- **THEN** the registry lists the two SAP queues and the seven portal queues, each once, each with its retention and concurrency entries

#### Scenario: The registration is idempotent

- **WHEN** the `business-partner-portal` installer runs twice
- **THEN** the registry and the `@config/bullmq/index.ts` barrel are byte-identical after the second run

### Requirement: The business-partner-portal package SHALL ship its invoice-number SQL and tell the operator to run it

The `business-partner-portal` backend package SHALL carry
`src/database/migrations/0005_create_purchase_invoice_header_invoice_number_sequence.sql` and the
procedure directories `src/database/procedures/business_partner_portal_set_purchase_invoice_header_invoice_number`
and `src/database/procedures/business_partner_portal_trg_set_purchase_invoice_header_invoice_number`. The
installer SHALL NOT run or activate them. Its banner SHALL tell the operator, once the tables of the
Drizzle migration exist, to activate each record and run it through
`POST /tools/migration/run-scripts` (the migration) and `POST /tools/procedure/run-scripts` (the two
procedures), naming all three, and SHALL state that without them every purchase invoice insert fails.

The package SHALL ship `@config/business-partner-portal/business-partner-portal.providers.ts` as the
reference holds it: the archiver and sender ports bound to their empty implementations, importing no
`iag7` code.

#### Scenario: The SQL travels with the package

- **WHEN** the packages are published
- **THEN** the `business-partner-portal` backend tree carries the migration file and both procedure directories
- **AND** no other package tree carries them

#### Scenario: The banner names the three SQL objects

- **WHEN** the backend `business-partner-portal` installer finishes
- **THEN** its banner names `0005_create_purchase_invoice_header_invoice_number_sequence`, `business_partner_portal_set_purchase_invoice_header_invoice_number` and `business_partner_portal_trg_set_purchase_invoice_header_invoice_number`, together with `/tools/migration/run-scripts` and `/tools/procedure/run-scripts`
- **AND** it states that without them every purchase invoice insert fails

### Requirement: The legacy common installer SHALL be replaced

The `common` backend installer SHALL wire the `common` bounded context of the current layout
(`@api/common/common.module.js`). It SHALL NOT swap the language adapter in `SharedModule` or
`@config/lang`: the JSON adapter stays wired, and adopting the `CommonLang` table adapter remains the
project's decision.

#### Scenario: Installing common leaves the language adapter alone

- **WHEN** `catalyst add common` runs
- **THEN** `app.module.ts` imports `CommonModule` from `@api/common/common.module.js`
- **AND** `@config/lang/lang.providers.ts` and `@aurora/shared.module.ts` are unchanged
