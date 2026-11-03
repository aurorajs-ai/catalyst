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

The `queue-manager` BC SHALL assemble its registry of inspectable queues at boot from every queue
declaration that the installed bounded contexts contribute through the framework queue declaration
(`queue-declaration`). The registry SHALL hold, per declared queue, one name entry, one retention
entry (completed and failed job retention) and one concurrency entry, all read from that queue's
declaration. `queue-manager` SHALL NOT keep a static list of queues and SHALL NOT import the queue
constants of another bounded context. The panel MUST enumerate only the declared queues (no Redis
key-scanning). The result SHALL NOT depend on the order in which the contributing modules and the
`queue-manager` module are imported. Two declarations of the same queue name, from the same or from
different bounded contexts, SHALL fail the boot with an error that names the queue. The load sweep's
own queue is not declared: it is the meter, not a measured workload.

#### Scenario: A registered queue is visible to the panel

- **WHEN** `sap-integration` declares `sap-pull` and the application boots with `queue-manager`
- **THEN** that queue appears in the panel's queue list with its declared retention

#### Scenario: An unregistered queue is not surfaced

- **WHEN** a queue exists in Redis but no bounded context declares it
- **THEN** the panel does not list it

#### Scenario: Every registered queue carries a retention entry

- **WHEN** the registry is built
- **THEN** each queue name in the list has a retention entry holding its completed-job and failed-job retention policy, equal to its declaration

#### Scenario: Every registered queue carries a declared concurrency

- **WHEN** the registry is built
- **THEN** each queue name in the list has a concurrency entry equal to the concurrency its bounded context declares, and that value is 1 for every queue today
- **AND** a value below 1 fails the boot, because the queue's worker reads the same value and BullMQ rejects it (`concurrency must be a finite number greater than 0`)

#### Scenario: Import order does not change the registry

- **WHEN** the application imports the `queue-manager` module before the modules that declare queues, and again after them
- **THEN** the registry holds the same queues, retention and concurrency in both cases

#### Scenario: A duplicate queue name fails the boot

- **WHEN** two declarations name the same queue
- **THEN** the application fails to boot with an error naming that queue

#### Scenario: queue-manager alone boots with an empty registry

- **WHEN** the application boots with `queue-manager` and no bounded context declares a queue
- **THEN** the registry is empty, the panel lists no queue and the load sweep measures nothing, without error

### Requirement: Worker concurrency has a single declaration per queue

Every worker that consumes a declared queue MUST take its concurrency from the same constant that the
queue's declaration carries, and the load indicator MUST read the declared value (BR-QUEUE-MANAGER-QUEUE-LOAD-SNAPSHOT-001).
No worker MAY hold its own independent concurrency literal. Each bounded context that declares queues
SHALL keep a test, beside its declaration, that fails when one of its workers runs with a concurrency
different from the one its declaration carries.

#### Scenario: Worker and indicator agree on concurrency

- **WHEN** the declared concurrency of a queue is changed from 1 to 2
- **THEN** the worker of that queue processes up to 2 jobs in parallel and the load indicator computes that queue's slots with concurrency 2, with no other edit

#### Scenario: Current behavior is unchanged

- **WHEN** the application boots with every declared concurrency equal to 1
- **THEN** every worker processes one job at a time, exactly as before the declaration existed

#### Scenario: A worker drifting from its declaration fails its bounded context's test

- **WHEN** a worker of `sap-integration` or `business-partner-portal` declares a concurrency different from its queue's declaration
- **THEN** the queue-module spec of that bounded context fails, and that spec ships with the bounded context's package
