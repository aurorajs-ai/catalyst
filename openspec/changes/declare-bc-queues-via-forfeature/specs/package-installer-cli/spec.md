## ADDED Requirements

### Requirement: The queue-owning packages SHALL ship their queue declaration and install the BullMQ runtime they import

The backend packages `sap-integration` and `business-partner-portal` SHALL ship their queue module,
its spec and their queue constants under `@config/bullmq/`, with the queue module declaring every
queue of the bounded context (`queue-declaration`). Their installers SHALL re-export the queue module
and constants from the `@config/bullmq/index.ts` barrel by appending lines (never rewriting the
barrel), and SHALL install the BullMQ runtime the package imports (`@nestjs/bullmq` and
`bullmq@^6.5.1`) with the same specifiers the `queue-manager` installer uses. They SHALL NOT read,
create or edit any file of the `queue-manager` bounded context. The `queue-manager` package SHALL
ship its registry providers exactly as the reference backend holds them, with no packager rewrite.

#### Scenario: No installer edits a queue-manager file

- **WHEN** `catalyst add sap-integration` or `catalyst add business-partner-portal` runs
- **THEN** no file under `src/@app/queue-manager/` or `src/@api/queue-manager/` is read, created or modified by the installer
- **AND** the CLI exposes no helper that edits `queue-registry.providers.ts`

#### Scenario: sap-integration installs before queue-manager

- **WHEN** `catalyst add sap-integration` runs on a project that has `identity` and not `queue-manager`, and `catalyst add queue-manager` runs afterwards
- **THEN** both installers finish without error, `@config/bullmq/index.ts` re-exports the SAP queue files and the load sweep constants, each once
- **AND** the backend `package.json` lists `@nestjs/bullmq` and `bullmq` once each

#### Scenario: sap-integration installs after queue-manager

- **WHEN** `catalyst add queue-manager` runs and then `catalyst add sap-integration`
- **THEN** both installers finish without error and the resulting `@config/bullmq/index.ts` holds the same lines as in the opposite order

#### Scenario: business-partner-portal installs in either order relative to queue-manager

- **WHEN** `catalyst add business-partner-portal` runs before `catalyst add queue-manager`, or after it
- **THEN** both installers finish without error and neither edits a file of the other package

#### Scenario: The queue-owning installers install the BullMQ runtime

- **WHEN** the `sap-integration` or the `business-partner-portal` installer runs
- **THEN** it installs `@nestjs/bullmq` and `bullmq@^6.5.1`, the same specifiers the `queue-manager` installer installs
- **AND** it does not install `ioredis` or `@bull-board/api`, which the package does not import

#### Scenario: The barrel edit is idempotent

- **WHEN** the `business-partner-portal` installer runs twice
- **THEN** the `@config/bullmq/index.ts` barrel is byte-identical after the second run

#### Scenario: The queue-manager package ships its registry unchanged

- **WHEN** the packager publishes the `queue-manager` package
- **THEN** its `@app/queue-manager/queue-registry.providers.ts` is byte-identical to the reference backend's and imports no `@config/bullmq` file

## MODIFIED Requirements

### Requirement: A supplier-portal package SHALL declare its prerequisites in its banner and the CLI SHALL NOT check them

Each backend installer of `common`, `storage-account`, `fiscal`, `automation`, `sap-integration` and
`business-partner-portal` SHALL return a banner that names, as `catalyst add <package>` commands, the
packages that must be installed with it, in install order. The prerequisites SHALL be:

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
It is the one prerequisite whose position is free: the banners of `sap-integration` and
`business-partner-portal` SHALL state that `queue-manager` may be installed before or after them, and
that without it the backend fails at boot because their workers have no connection.
No installer SHALL inspect the project to detect whether a prerequisite is installed, and none SHALL
skip a step because a prerequisite is missing: a missing prerequisite surfaces as a compile error of the
project, or, for `queue-manager`, as a boot error of the backend.

#### Scenario: The portal banner lists every prerequisite in order

- **WHEN** the backend `business-partner-portal` installer finishes
- **THEN** its banner names `catalyst add identity`, `catalyst add queue-manager`, `catalyst add common`, `catalyst add storage-account`, `catalyst add automation`, `catalyst add fiscal` and `catalyst add sap-integration`, in that order
- **AND** it states that `queue-manager` may be installed before or after it

#### Scenario: The sap-integration banner frees the position of queue-manager

- **WHEN** the backend `sap-integration` installer finishes
- **THEN** its banner names `catalyst add identity` and `catalyst add queue-manager`, and states that `queue-manager` may be installed before or after it and that without it the backend fails at boot

#### Scenario: An installer does not probe for its prerequisites

- **WHEN** `catalyst add fiscal` runs on a project that has `identity` but not `common`
- **THEN** the installer performs every wiring step and prints its banner
- **AND** it neither fails nor skips a step on account of the missing `common`

## REMOVED Requirements

### Requirement: The queue-owning packages SHALL register their queues in the queue-manager registry

**Reason**: The installers edited a file of another package (`queue-registry.providers.ts`) with
ts-morph, which forced `queue-manager` to be installed first. Each bounded context now declares its
queues in its own module and `queue-manager` discovers them at boot.

**Migration**: Replaced by "The queue-owning packages SHALL ship their queue declaration and install
the BullMQ runtime they import" and by the `queue-declaration` capability. A project that installed
these packages before this change keeps its static registry until it takes the new package files;
updating installed projects is outside this change.
