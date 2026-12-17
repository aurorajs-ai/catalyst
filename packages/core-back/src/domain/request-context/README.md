# Request context

`RequestContext` gives every unit of work (an HTTP request, a queued job, a scheduled run, a
WebSocket turn) an asynchronous context that any layer reads without receiving it by parameter. It is
a static facade over one `AsyncLocalStorage`; callers never touch the storage.

## What it holds

| Read | Type | Meaning |
| --- | --- | --- |
| `RequestContext.actor` | `{ kind, id } \| null` | Who acts. `kind` is `account`, `system` or `anonymous` (`REQUEST_CONTEXT_ACTOR_KIND`). `null` in a request that never passed the authentication guard. |
| `RequestContext.impersonatedBy` | `string \| null` | Id of the real account behind an impersonation. |
| `RequestContext.tenants` | `readonly string[]` | Tenant ids of the actor; `[]` when there is none. |
| `RequestContext.correlationId` | `string` | Trace key of the unit of work. Never an authorization input. |

## What it does NOT hold

- No database transaction: transactions keep travelling by parameter (`repositoryOptions.transaction`).
- No business data. Only the four values above.

`tenants: []` on a `system` actor means "not acting for a tenant", not "no access". How a system write
is scoped is up to the reader.

## The throw rule

Every read, and `setIdentity`, outside an open context throws `RequestContextNotOpenError`. There is no
default actor, no invented correlation id and no `isOpen()`: a unit of work that never opened a context
is a wiring bug, and the throw makes it visible. Code that never reads the context runs without one.

## Recipes

### HTTP (REST and GraphQL)

Nothing to do. `requestContextMiddleware` (`backend/src/@aurora/modules/request-context/`), registered
by `RequestContextModule`, opens the context with `actor: null` and the correlation id (the valid
`x-correlation-id` header, or a new UUID, echoed in the response). `AuthenticationJwtGuard` then calls
`RequestContext.setIdentity` with the authenticated account. `setIdentity` is reserved for that guard.

### Worker (`@Processor … extends WorkerHost`)

Wrap the body of `process(job)` in `RequestContext.runFromJob(job.data, fn)`. A job with no valid
`__requestContext` envelope throws `RequestContextEnvelopeMissingError` before `fn` runs: the worker
never substitutes a system actor.

```ts
async process(job: Job<MyJobData>): Promise<void> {
  return RequestContext.runFromJob(job.data, () => this.service.handle(job.data));
}
```

An `@OnWorkerEvent('failed')` hook runs outside `process()`, so it opens no context of its own. When
it writes (marks the job dead-lettered, records the failure), wrap those writes in
`RequestContext.runFromJob(job.data, fn)` as well: the failure record keeps the actor, tenants and
correlation id of the job. Log-only guards stay outside the wrapper.

### Producer (`queue.add`)

Wrap the job data in `RequestContext.toJobData(data)`. It snapshots the open context under
`__requestContext` and throws outside one. The snapshot is taken at enqueue time.

```ts
await this.queue.add('my-job', RequestContext.toJobData({ id }), options);
```

### Job scheduler (`upsertJobScheduler`)

A scheduler stores ONE template that every run copies, so it must not capture the current context. Use
`RequestContext.toScheduledJobData(data, '<bounded-context>.<job>')` in the template: it writes that
system actor, `tenants: []` and `correlationId: null`, and each run gets its own generated id.

```ts
await queue.upsertJobScheduler(id, repeat, {
  name: 'pull',
  data: RequestContext.toScheduledJobData({}, 'sap-integration.sap-pull'),
});
```

### Cron or interval (`@Cron`, `@Interval`)

Add `@WithSystemContext('<bounded-context>.<job>')` to the method. It runs inside a new context with
that system actor, `tenants: []` and a new correlation id per execution. Decorator order does not
matter: the wrapper copies the metadata `@nestjs/schedule` reads. The framework never wraps a scheduled
method that does not declare it.

```ts
@Cron(CronExpression.EVERY_HOUR)
@WithSystemContext('o-auth.token-retention')
async purge(): Promise<void> { … }
```

Jobs a cron enqueues carry the cron's context through `toJobData`.

### Event listener (`@OnEvent`)

Nothing to do: the listener inherits the emitter's context, `async: true` included (EventEmitter2
defers with `setImmediate` or `process.nextTick`, and `AsyncLocalStorage` propagates through both).
Inheritance breaks only when work leaves the process, through a queue: that path is the envelope.

### WebSocket gateway

Open a context per turn with `RequestContext.run(seed, fn)`, once the account is authenticated. Build
the identity with `authenticatedAccountToRequestIdentity(account)` and generate a fresh correlation id
per turn. A message that writes nothing needs no context.

## Not covered

Seeders, the REPL and `onApplicationBootstrap` hooks run without a context. An audited write reads the context (actor, tenants, correlation id of its audit record) and
throws `RequestContextNotOpenError` outside one, so a boot-time writer of an audited entity must open
a system context first with `RequestContext.run` and a declared system actor.
