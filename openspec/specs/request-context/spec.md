# request-context Specification

## Purpose
Gives every unit of work in the backend — an inbound request, a queued job, a scheduled run, a
WebSocket turn — an asynchronous context that any layer reads without receiving it by parameter: who
acts, on whose behalf, on which tenants and under which correlation id.

## Requirements

### Requirement: The context holds the actor, the impersonator, the tenants and the correlation id

An open context SHALL expose exactly four values: the actor (its kind — `account`, `system` or
`anonymous` — and its id), the id of the real account behind an impersonation, the list of tenant ids,
and the correlation id. It SHALL NOT hold a database transaction or business data.

#### Scenario: An authenticated request exposes its four values

- **WHEN** a request authenticated with a normal token for account `A` with tenants `[T1, T2]` reads the
  context
- **THEN** the actor is `{ kind: account, id: A }`
- **AND** the impersonator is `null`
- **AND** the tenants are `[T1, T2]`
- **AND** the correlation id is a non-empty string

#### Scenario: An impersonated request exposes the real actor

- **WHEN** a request authenticated with a token for account `B` that carries the impersonation claim of
  account `A` reads the context
- **THEN** the actor is `{ kind: account, id: B }`
- **AND** the impersonator is `A`

#### Scenario: Tenants are always a list

- **WHEN** the authenticated account carries no tenant
- **THEN** the tenants read as an empty list, never as a single value or `null`

### Requirement: Reading outside an open context fails

A read of any context value from code that runs outside an open context SHALL throw an explicit error
naming the missing context. It SHALL NOT return a default actor, an empty tenant list or a generated
correlation id.

#### Scenario: A read with no context throws

- **WHEN** code that runs outside any open context reads the actor
- **THEN** an error is thrown stating that no request context is open
- **AND** no value is returned

#### Scenario: Code that does not read the context runs without one

- **WHEN** a unit under test never reads the context and no context is open
- **THEN** it runs as before, with no error

### Requirement: A context without an actor is valid

A context opened for a request that never passes the authentication guard (an endpoint without
`@Auth`) SHALL read its actor and impersonator as `null` and its tenants as an empty list, while its
correlation id SHALL be set.

#### Scenario: A public endpoint reads a null actor

- **WHEN** a request to an endpoint without `@Auth` reads the context
- **THEN** the actor is `null`
- **AND** the tenants are an empty list
- **AND** the correlation id is set

### Requirement: Anonymous mode yields an anonymous actor

When the authentication strategy is `none`, a request that passes the authentication guard SHALL read
an actor of kind `anonymous`.

#### Scenario: OAUTH_STRATEGY=none

- **WHEN** `OAUTH_STRATEGY=none` and a request reaches an endpoint protected by `@Auth`
- **THEN** the actor is `{ kind: anonymous, id: anonymous }`
- **AND** the tenants are an empty list

### Requirement: Every inbound REST and GraphQL request opens a context with a correlation id

Each inbound HTTP request, REST or GraphQL, SHALL run inside its own context. Two concurrent requests
SHALL never read each other's values.

#### Scenario: REST and GraphQL both get a context

- **WHEN** a REST request and a GraphQL request each read the context inside their handler
- **THEN** both read a correlation id

#### Scenario: Concurrent requests stay isolated

- **WHEN** two requests authenticated as different accounts run concurrently
- **THEN** each reads its own actor and its own correlation id

### Requirement: The correlation id comes from a valid header or is generated

The request SHALL adopt the incoming `x-correlation-id` header when its value has 1 to 128 characters
from `A-Z a-z 0-9 . _ : -`; otherwise, or when the header is absent, a new UUID SHALL be generated. The
response SHALL carry the adopted or generated value in its `x-correlation-id` header.

#### Scenario: A valid header is adopted and echoed

- **WHEN** a request arrives with `x-correlation-id: order-2026_000123`
- **THEN** the context's correlation id is `order-2026_000123`
- **AND** the response header `x-correlation-id` is `order-2026_000123`

#### Scenario: An absent header gets a generated id

- **WHEN** a request arrives with no `x-correlation-id` header
- **THEN** the context's correlation id is a UUID
- **AND** the response header carries that UUID

#### Scenario: An invalid header is replaced, not echoed

- **WHEN** a request arrives with an `x-correlation-id` longer than 128 characters or containing a
  character outside the allowed set (for example a CR/LF or a space)
- **THEN** the context's correlation id is a newly generated UUID
- **AND** the response header carries the generated UUID, never the received value

### Requirement: The authentication guard writes the actor into the open context

The authentication guard SHALL copy the actor, the impersonator and the tenant list of the
authenticated account into the context already open for the request. The account SHALL remain the
source of truth; the context SHALL be a copy taken when the guard runs.

#### Scenario: The guard fills the context it finds open

- **WHEN** the guard accepts a token for account `A`
- **THEN** a read of the context after the guard returns actor `A`, the account's impersonator and the
  account's tenants

#### Scenario: A rejected token leaves no actor

- **WHEN** the guard rejects a token with 401
- **THEN** the context's actor stays `null`

### Requirement: A queued job carries its producer's context

A job enqueued on a BullMQ queue SHALL carry, in a reserved key of its data, the correlation id, the
actor, the impersonator and the tenants of the context it was enqueued from. Enqueuing outside an open
context SHALL fail.

#### Scenario: A job enqueued during a request carries the request's context

- **WHEN** a request with correlation id `C` and actor `A` enqueues a job
- **THEN** the worker that processes the job reads correlation id `C` and actor `A`

#### Scenario: Enqueuing outside a context fails

- **WHEN** code running outside any open context enqueues a job through the helper
- **THEN** the enqueue throws the missing-context error and no job is added

### Requirement: A worker runs each job inside the job's context

Each BullMQ worker SHALL process every job inside a context opened from the job's envelope. A job whose
data has no valid envelope SHALL fail with an explicit error; the worker SHALL NOT substitute a system
actor.

#### Scenario: A job without an envelope fails

- **WHEN** a worker takes a job whose data has no context envelope
- **THEN** the job fails with an error naming the missing envelope
- **AND** the job's own processing logic does not run

### Requirement: A repeatable job declares a system actor and gets a fresh correlation id per run

A repeatable job scheduler SHALL declare a system actor id in its job template. Each run of that job
SHALL read that system actor, an empty tenant list and a correlation id generated for that run, whatever
context was open when the scheduler was registered.

#### Scenario: Two runs of a scheduler have different correlation ids

- **WHEN** a repeatable job declared with system actor `sap-integration.sap-pull` runs twice
- **THEN** both runs read actor `{ kind: system, id: sap-integration.sap-pull }`
- **AND** the two runs read different correlation ids

#### Scenario: A scheduler registered during a request does not inherit the request's actor

- **WHEN** a request by account `A` causes a repeatable job scheduler to be registered
- **THEN** the scheduled runs read the declared system actor, not `A`

### Requirement: A scheduled method declares its system actor

Each method that runs on a schedule (`@Cron`, `@Interval`) SHALL declare its own system actor id, and
SHALL run inside a new context with that actor, an empty tenant list and a new correlation id per
execution. The framework SHALL NOT wrap scheduled methods that declare nothing.

#### Scenario: A cron run reads its declared system actor

- **WHEN** a cron method declared with system actor `o-auth.token-retention` runs
- **THEN** it reads actor `{ kind: system, id: o-auth.token-retention }`
- **AND** a correlation id different from the previous run's

#### Scenario: Jobs enqueued by a cron inherit the cron's context

- **WHEN** a cron run with correlation id `C` enqueues a job
- **THEN** the worker reads correlation id `C` and the cron's system actor

### Requirement: An event listener inherits the emitter's context

A listener invoked by an in-process event SHALL read the context of the code that emitted the event,
with no context of its own.

#### Scenario: A listener reads the emitting request's actor

- **WHEN** a handler running in a request by account `A` emits an event
- **THEN** the listener reads actor `A` and the request's correlation id

### Requirement: Each voice turn runs inside its own context

Each `voice:phrase` message on the voice WebSocket channel SHALL run inside a new context whose actor is
the account reasserted for that message and whose correlation id is generated for that turn. The
impersonator on this channel SHALL read `null`, a known limitation of the handshake.

#### Scenario: Two turns on one socket get different correlation ids

- **WHEN** one socket sends two `voice:phrase` messages in sequence
- **THEN** both turns read the reasserted account as actor
- **AND** the two turns read different correlation ids
