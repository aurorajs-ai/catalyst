# queue-declaration Specification

## Purpose

Lets each bounded context that owns BullMQ queues declare them (name, worker concurrency and job
retention) in its own module, through a framework module that carries plain data only, so that no
other package has to be edited to make those queues known.

## Requirements

### Requirement: A bounded context declares its queues in its own module

A bounded context that owns BullMQ queues SHALL declare every one of them through the framework queue
declaration, in a module the bounded context itself ships. Each declaration SHALL carry the queue
name, the worker concurrency of that queue, and its retention policy for completed jobs and for failed
jobs. The declaration SHALL be built from the same constants the bounded context uses to register the
queue and to configure its worker, so a queue's name, retention and concurrency are written once. No
file of another bounded context, `queue-manager` included, SHALL list the queues of the declaring
bounded context.

#### Scenario: sap-integration declares its two queues

- **WHEN** the reference backend is inspected
- **THEN** the `sap-integration` queue module declares `sap-sync` and `sap-pull`, each with its concurrency and its completed and failed retention, taken from the `@config/bullmq/sap-queue.constants.ts` constants
- **AND** no file under `@app/queue-manager/` or `@api/queue-manager/` names `sap-sync`, `sap-pull` or any `SAP_*` constant

#### Scenario: business-partner-portal declares its seven queues

- **WHEN** the reference backend is inspected
- **THEN** the `business-partner-portal` queue module declares its seven queues, each with its concurrency and its completed and failed retention, taken from `@config/bullmq/business-partner-portal-queue.constants.ts`
- **AND** no file under `@app/queue-manager/` or `@api/queue-manager/` names any `BUSINESS_PARTNER_PORTAL_*` constant

#### Scenario: A declaration without retention or concurrency does not compile

- **WHEN** a bounded context declares a queue without a concurrency, or without a completed or a failed retention entry
- **THEN** the backend fails to type-check at that declaration

### Requirement: The queue declaration carries data only

The framework queue declaration SHALL hold plain data and SHALL NOT import `bullmq`, `@nestjs/bullmq`,
`ioredis`, or any file under `@app`, `@api`, `@bridges` or `@config` (HR-PORTS-001: the dependency
points from the application to the framework, never the reverse). It SHALL NOT open a connection,
register a queue, or start a worker. A declaration that nothing collects SHALL stay inert.

#### Scenario: The framework module has no BullMQ or Redis import

- **WHEN** the files of the framework queue declaration module are inspected
- **THEN** none imports `bullmq`, `@nestjs/bullmq`, `ioredis`, `@app/`, `@api/`, `@bridges/` or `@config/`

#### Scenario: A declaration with no collector is inert

- **WHEN** a test module imports a queue declaration and no `queue-manager` module
- **THEN** the module compiles and closes without opening any connection and without error

### Requirement: The queue declaration ships in the scaffold without the BullMQ runtime

The framework queue declaration SHALL be part of the backend scaffold that `catalyst new` produces,
so a package that declares queues compiles against it whatever packages are installed. The scaffold
SHALL carry no BullMQ or Redis dependency: its `package.json` SHALL list none of `bullmq`,
`@nestjs/bullmq`, `@bull-board/api` and `ioredis`, and its `@config/bullmq/index.ts` SHALL stay an
empty barrel.

#### Scenario: A new project carries the declaration and no BullMQ dependency

- **WHEN** `catalyst new` creates a project
- **THEN** its backend holds the framework queue declaration module and its README
- **AND** its backend `package.json` lists none of `bullmq`, `@nestjs/bullmq`, `@bull-board/api` and `ioredis`
- **AND** its `src/@config/bullmq/index.ts` exports nothing

### Requirement: The queue declaration is documented for the next developer

A `README.md` beside the framework queue declaration module SHALL explain how a bounded context
declares its queues: what a declaration holds, where the call goes, that the declaration must be a
static value known when the module is defined, that a queue name must be unique across the
application, and what does not belong in the module (connection, queue registration, workers, job
options). The backend skill that a developer reads before wiring a cross-bounded-context hand-off
SHALL point to that README.

#### Scenario: The README and the skill pointer exist

- **WHEN** the change is complete
- **THEN** `backend/src/@aurora/modules/queue-declaration/README.md` exists and covers the declaration contents, its placement, the static-value constraint, name uniqueness and the exclusions
- **AND** `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` names the queue declaration as a declaration-and-collector case and links that README
