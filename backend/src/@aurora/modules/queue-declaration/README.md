# queue-declaration

Lets a bounded context (BC) that owns BullMQ queues declare them in its own module, so that no other
package has to list them. The module carries plain data only.

## What a declaration holds

One `QueueDeclaration` per queue, all fields required:

- `name` — the queue name.
- `concurrency` — jobs one worker of the queue processes in parallel.
- `retention.completed` and `retention.failed` — `{ count?, age? }` windows for finished jobs.

A declaration missing any of them fails to type-check.

## Where the call goes

In the BC's own queue module (the one that already registers its queues), built from the same
constants that register the queue and configure its worker, so name, retention and concurrency are
written once:

```ts
@Module({
  imports: [
    QueueDeclarationModule.forFeature(sapQueueDeclarations),
    BullModule.registerQueueAsync({ name: SAP_SYNC_QUEUE /* ... */ }),
  ],
})
export class SapQueueModule {}
```

Import from `@aurora/modules/queue-declaration/index.js`.

## Static value only

`forFeature` provides the declaration with `useValue`. The collector (`queue-manager`) finds it
through `DiscoveryService`, which only sees instances that exist when the module graph is scanned. A
declaration built by a factory (for example from `ConfigService`) would be invisible. Pass an array
known when the module is defined.

## Names are unique

A queue name must be unique across the whole application. Two declarations with the same name, from
one BC or from two, fail the boot with an error that names the queue.

## What does NOT belong here

- The Redis/BullMQ connection (`BullModule.forRoot*`; owned by `queue-manager`).
- Queue registration (`BullModule.registerQueue*`) and workers (`@Processor`).
- Job options (attempts, backoff, ...).
- The collector and any panel logic (they live in `queue-manager`).
- Any import of `bullmq`, `@nestjs/bullmq`, `ioredis`, `@app`, `@api`, `@bridges` or `@config`
  (HR-PORTS-001). The module spec enforces it.

A declaration that nothing collects is inert: without `queue-manager`, importing it does nothing.
