# Update Handler

> **Prerequisite**: this reference applies only when the handler file already exists on disk — the
> CLI generated it from a standard `update` or `updateById` operation declared in the module's YAML.
> If the file does not exist, return to Step 0 of `SKILL.md`: edit the YAML, run
> `catalyst generate back module --name=<bc>/<module> --force`, and the CLI emits the handler,
> service, resolver, controller, DTO, and GraphQL fragment together. Hand-writing the handler
> bypasses the generator and breaks on the next regeneration.

## When it applies

File matches `*-update-*.handler.ts` under `@app/<pkg>/<module>/application/update/`. The primary
archetype is `update-by-id`, which accepts a partial payload, fetches the existing row, computes a
delta, and persists only the changed fields. Bulk updates (no `-by-id`) share the skeleton but skip
the find-first step.

## Canonical signature

Canonical shape emitted today by the current
`*-update-*-by-id.handler.ts.eta` template — every handler adopts it on its next
regeneration; `iam/tag`'s handler below hasn't regenerated since the `atomic-update-payload-diff`
change and still calls `Obj.diff`. For a handler that already calls `Obj.diffAtomic` on disk, see
`backend/src/@app/tools/custom-field-group/application/update/tools-update-custom-field-group-by-id.handler.ts`:

```typescript
/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
import { IamTag, IamUpdateTagByIdInput } from '@api/graphql';
import { IamFindTagByIdService, IamUpdateTagByIdService } from '@app/iam/tag';
import { IamTagFieldSchema } from '@app/iam/tag/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateTagByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdateTagByIdService,
    private readonly findByIdService: IamFindTagByIdService,
  ) {}

  @EmitEvent('iam.tag.updated')
  @ApplySchema({ schema: IamTagFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateTagByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTag> {
    const tag = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!tag) {
      throw new NotFoundException(`IamTag with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, tag);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
```

Role of each moving part:

- **`constraint?: QueryStatement`** — extra criteria that scope the operation. Most commonly used
  for multi-tenant isolation (ensuring the updated row belongs to the caller's tenant). Pass it
  through to every service call unchanged.
- **`Obj.diffAtomic(payload, tag)`** — from `@aurorajs.dev/core-back`. Computes the subset of
  top-level fields that differ between the incoming payload and the persisted row, deep-comparing
  each one but emitting a changed field's COMPLETE value verbatim (no recursion). The service
  therefore receives only the fields that actually change, which keeps the UPDATE statement minimal
  and plays well with auditing — and an array or a jsonb map that changed is never written as a
  corrupting fragment. **`HR-PERSISTENCE-001`** (`blueprint/harness-rules/persistence-integrity.md`)
  makes this mandatory: an update payload is computed with `Obj.diffAtomic`, never with `Obj.diff`.
  `Obj.diff` still exists and is correct for change DETECTION or a structural/positional report —
  just never as the object handed to an update service.
- **Two `findByIdService.main()` calls** — the first validates existence (throw on missing); the
  second returns the freshly-updated entity. Both receive the same `constraint`.
- **`@EmitEvent('iam.tag.updated')`** — fires after a successful `main()`. If `NotFoundException`
  throws, no event is emitted.

## `Obj.diffAtomic()` pattern

`Obj.diffAtomic(payload, existing)` answers the question "which fields in `payload` differ from
`existing`, and what is each one's complete new value?". Unlike `Obj.diff`, it never recurses into
an object or array it decides to emit — the whole value goes out verbatim, which is what a single
database column needs. Apply it so the service receives:

- fields the client actually changed, each whole, plus
- the `id` (explicitly re-added via `{ ...dataToUpdate, id: payload.id }`).

The `id` is re-added because `Obj.diffAtomic` would omit it when both sides match, but the service
needs it as the target key.

## `NotFoundException` handling

The handler owns "not found" semantics. The service does not throw on missing rows; it would simply
perform a no-op UPDATE. Letting that happen silently masks client errors, so the handler fetches
first and throws if the row is absent. Same pattern in `delete-by-id` and `find-by-id`.

## Expected errors

- **`NotFoundException`** — missing row after the first `findByIdService.main()` call.
- **`ValidationException`** / field-level throws from `@ApplySchema` — surface automatically; no
  manual re-throw.
- **`BadRequestException`** / `ConflictException` — when business rules reject the transition (e.g.,
  status `archived` cannot be updated, or the new slug collides in-tenant).

## `HandlerMeta` flow

```
resolver.main()            constructs { timezone }
  ↓
handler.main(payload, constraint, handlerMeta)
  ↓
findByIdService.main(id, constraint, handlerMeta)  ← unchanged passthrough
  ↓
updateByIdService.main(payload, constraint, handlerMeta)  ← unchanged passthrough
```

The handler never mutates `handlerMeta`. It only forwards it. The repository layer reads the timezone from the meta on the way in. Auditing needs nothing
from it: an audited repository records the write from `RequestContext`.

### Managed records (`meta.managedBy`)

`HandlerMeta.meta.managedBy` names the module that owns the rows being written — see
`backend/src/@app/iam/shared/functions/iam-managed-by.function.ts` for the read/assert/filter
helpers and their JSDoc (the canonical statement of the convention). What belongs in it: a stable
bounded-context identity (e.g. `business-partner-portal`), set only by a
`@bridges/<supplier-bc>/…/adapters/*.adapter.ts` that receives it explicitly from its consumer.
What does not: anything derived from the request (headers, body, arguments, JWT claims), a user or
permission identity (that is `@Auth` / `dPermissions` / `currentAccount`), or tenant scope
(`dTenants`). A REST controller or a GraphQL resolver never sets `meta.managedBy` — transports build
`HandlerMeta` server-side and forward only `{ timezone }`, so a
client can never smuggle a managing identity through the wire.

## Archetype-specific anti-patterns

- **Sending the full payload to the update service.** Use `Obj.diffAtomic()`. Writing all fields,
  changed or not, pollutes the audit log and masks real changes.
- **Computing the update payload with `Obj.diff()`.** `Obj.diff` recurses into nested objects and,
  for arrays, emits only the changed indices (a sparse array) — either one silently corrupts a
  column that stores a jsonb map or an array whole. `HR-PERSISTENCE-001` forbids this: use
  `Obj.diffAtomic()` for any object handed to an update/upsert service. `Obj.diff` stays correct for
  change detection or a structural report, never for a persistence payload.
- **Omitting the second `findByIdService.main()` call.** The handler contract returns the persisted
  entity, not the payload-with-id. The second fetch accounts for server-side mutations (timestamps,
  derived fields).
- **Validation duplicated inside the update service.** `@ApplySchema` already validated the payload;
  any domain check lives in the handler. The service stays a thin persistence step.
- **Mutating `constraint` between calls.** Treat it as read-only and forward verbatim.
