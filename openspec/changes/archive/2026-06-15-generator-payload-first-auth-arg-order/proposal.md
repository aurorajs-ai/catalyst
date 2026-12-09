# Proposal: generator-payload-first-auth-arg-order

## Why

For modules declared `hasTenant: true`, the backend codegen injects the
authenticated caller as the FIRST argument of every generated write endpoint.
The resolver/controller emit `@CurrentAccount() account: IamAccountResponse`
before `@Args('payload')` / `@Body() payload`, and call
`this.handler.main(account, payload, ...)`; the handler's `main()` signature
likewise lists `account` first, `payload` second.

Those same write handlers carry `@ApplySchema(<Aggregate>FieldSchema)` in
**array form**. The upstream `@ApplySchema` array form defaults its
`payloadIndex` to `0` — meaning the decorator sanitizes and validates
`arguments[0]`. With `account` at index 0, the decorator operates on the
**account object instead of the payload**: payload validation and sanitization
are bypassed *by construction*, and whatever the schema marks for stripping
(e.g. a write-only `password`) is never stripped from the payload.

This is the exact bug class that just caused a plaintext-password leak in a
hand-written backend handler (the IAM account handler), where `@ApplySchema`
sanitized the wrong argument. There, the interim fix was an explicit
`@ApplySchema({ payloadIndex: 1 })`. In the generator the bug is currently
**latent**: no `hasTenant: true` module has been generated yet. But two
schemas already declare it — `blueprint/message/inbox.aurora.yaml` and
`blueprint/message/message.aurora.yaml` — and would inherit the bug the moment
they are generated. Fixing the templates now closes the hole before any
vulnerable code is emitted.

The fix chosen by the user is **payload-first reordering** (not the
alternative of emitting `@ApplySchema({ payloadIndex: 1 })`): move `account`
to AFTER `payload` everywhere, so the payload sits at index 0 and the
array-form `@ApplySchema` default is correct without any index override.

## What Changes

Flip the generated auth-arg ordering to PAYLOAD-FIRST in the affected
templates, gated where they already are by `if (it.schema.hasTenant)`:

- **Resolvers** — move `@CurrentAccount() account: IamAccountResponse` to
  AFTER `@Args('payload') payload`.
- **Controllers** — move `@CurrentAccount() account: IamAccountResponse` to
  AFTER `@Body() payload`.
- **Handlers** — move `account: IamAccountResponse` to AFTER `payload` in the
  `main()` signature.
- **The dispatch call** — reorder `this.handler.main(account, payload, ...)`
  to `this.handler.main(payload, account, ...)`.
- Keep `@ApplySchema(<Aggregate>FieldSchema)` in **array form**. With payload
  at index 0 it is now correct by default. Do **NOT** add `payloadIndex`.
- `@TenantPolicy()` / `@TenantConstraint()` are **method** decorators and read
  the request, not a positional argument — they are unaffected by the reorder.

Scope is the write operations that carry `@ApplySchema` plus the additional-api
mutation scaffold, each across its handler + resolver + controller:

- create (single) — handler, resolver, controller
- create (bulk) — handler, resolver, controller
- update-by-id — handler, resolver, controller
- update (bulk) — handler, resolver, controller
- upsert — handler, resolver, controller
- additional-api **mutation** scaffold — handler, resolver, controller

## Capabilities

### New Capabilities

- `backend-module-generator`: the backend analogue of `frontend-module-generator`.
  This change introduces the first formal requirement of this capability — the
  positional-argument contract of generated tenant-aware write endpoints.

### Modified Capabilities

(none)

## Impact

- **Templates (15 files)** under `src/templates/codegen/backend/`:
  - 5 write handlers (`@app/.../application/{create×2, update-by-id, update×bulk, upsert}/*.handler.ts.eta`).
  - 5 write resolvers + 5 write controllers (`@api/.../{resolvers,controllers}/...`).
  - 3 additional-api templates (`additional-@app/.../*.handler.ts.eta`,
    `additional-@api/.../{resolvers,controllers}/...`) — the **mutation**
    (`!isQuery`) branch only.
- **Generator code**: none. The change is entirely in `.eta` templates; no
  planner, code-writer, or domain change is needed.
- **Tests**: Mocha `render()`-based template tests under
  `test/codegen/backend/` (template-level TDD — the regenerable consumer output
  is never the test subject).
- **Consumer effect**: no backend regeneration is needed today — no
  `hasTenant: true` module is generated yet. The next time a `hasTenant: true`
  module (e.g. `message/message`, `message/inbox`) is generated, it inherits
  the correct payload-first ordering. Modules already generated under the old
  templates would reconcile via the `.origin` flow on their next regen, but
  none exist.

## Non-goals / Out of scope

- **The hand-written `account` module in the backend (aurora-catalyst).** It is
  a snowflake: `hasTenant: false` with a manually-injected `@CurrentAccount`,
  and it keeps its interim `@ApplySchema({ payloadIndex: 1 })` patch. This
  change does NOT migrate it, and does NOT touch backend application code.
- **A `requiresCaller`-style knob decoupled from `hasTenant`.** Deferred future
  improvement; the gate stays `if (it.schema.hasTenant)` as today.
- **Read templates** (`find`, `find-by-id`, `get`, `get-raw`, `paginate`,
  `count`, `delete`, and the additional-api **query** branch). These DO inject
  `@CurrentAccount() account` first when `hasTenant`, but they carry **no
  `@ApplySchema`** — there is no payload to sanitize, so there is no bug. They
  use `@TenantConstraint()` to scope the read by the caller's tenant. They are
  left exactly as-is; reordering them would be cosmetic churn on a non-buggy
  path.
- **Backend regeneration.** No `hasTenant: true` module is generated, so there
  is nothing to regenerate as part of this change.
