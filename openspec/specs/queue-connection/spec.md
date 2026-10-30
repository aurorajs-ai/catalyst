# queue-connection Specification

## Purpose
TBD - created by syncing change add-queue-manager-bc. Update Purpose after archive.

## Requirements

### Requirement: The queue-manager BC owns the global queue connection

The `queue-manager` BC SHALL own the single BullMQ/Redis connection (`BullModule.forRootAsync`) for the whole application, and other bounded contexts MUST be able to register and consume their own queues against that connection without importing the `queue-manager` module (the connection is registered as global configuration by `@nestjs/bullmq`).

#### Scenario: A domain BC uses the shared connection without importing queue-manager

- **WHEN** `sap-integration` registers `SAP_SYNC_QUEUE` with `BullModule.registerQueueAsync` and does not import `QueueManagerModule`
- **THEN** the queue connects through the `queue-manager`-owned global connection and processes jobs normally

#### Scenario: The connection is defined in exactly one place

- **WHEN** the application boots
- **THEN** `BullModule.forRoot`/`forRootAsync` is declared only by `queue-manager`, and `sap-integration` no longer declares it

### Requirement: Queues are inspectable only via explicit registration in queue-manager

The `queue-manager` BC SHALL own a single-source registry of inspectable queue names: one static list in its registry providers, with one name entry, one retention entry (completed and failed job retention) and one concurrency entry per queue. The panel MUST enumerate only the queues present in that registry (no Redis key-scanning, no central registry file). A bounded context that adds a queue MUST add its name entry, its retention entry and its concurrency entry to that list.

#### Scenario: A registered queue is visible to the panel

- **WHEN** `sap-pull` is listed in the `queue-manager` registry
- **THEN** that queue appears in the panel's queue list

#### Scenario: An unregistered queue is not surfaced

- **WHEN** a queue exists in Redis but its name is not in the `queue-manager` registry
- **THEN** the panel does not list it

#### Scenario: Every registered queue carries a retention entry

- **WHEN** the registry is built
- **THEN** each queue name in the list has a retention entry holding its completed-job and failed-job retention policy

#### Scenario: Every registered queue carries a declared concurrency

- **WHEN** the registry is built
- **THEN** each queue name in the list has a concurrency entry holding a positive integer, and that value is 1 for every queue today

### Requirement: Worker concurrency has a single declaration per queue

Every worker that consumes a registered queue MUST take its concurrency from the concurrency declared for that queue in the registry, and the load indicator MUST read the same declared value. No worker MAY hold its own independent concurrency literal.

#### Scenario: Worker and indicator agree on concurrency

- **WHEN** the declared concurrency of a queue is changed from 1 to 2
- **THEN** the worker of that queue processes up to 2 jobs in parallel and the load indicator computes that queue's slots with concurrency 2, with no other edit

#### Scenario: Current behavior is unchanged

- **WHEN** the application boots with every declared concurrency equal to 1
- **THEN** every worker processes one job at a time, exactly as before the declaration existed
