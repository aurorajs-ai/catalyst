# Design: generator-payload-first-auth-arg-order

## Context

The backend codegen emits NestJS handlers, resolvers, and controllers from
`*.aurora.yaml` via `.eta` templates under `src/templates/codegen/backend/`.
When a module declares `hasTenant: true`, every write endpoint is generated to
receive the authenticated caller as its first positional argument.

Verified emission shape today (all `hasTenant` gates confirmed present, on the
exact templates listed below):

- **Resolver** (`@api/.../resolvers/...`):
  ```eta
  async main(
    <% if (it.schema.hasTenant) { -%>
    @CurrentAccount() account: IamAccountResponse,
    <% } -%>
    @Args('payload') payload: ...Input,
    ...
  ) {
    return await this.handler.main(
      <% if (it.schema.hasTenant) { -%>
      account,
      <% } -%>
      payload,
      ...
    );
  }
  ```
- **Controller** (`@api/.../controllers/...`): identical, with `@Body() payload`
  (or `@Body('payload') payload` for the update-bulk variant) instead of
  `@Args('payload')`.
- **Handler** (`@app/.../application/<op>/*.handler.ts.eta`):
  ```eta
  @EmitEvent('...')
  @ApplySchema(<Aggregate>FieldSchema)
  async main(
    <% if (it.schema.hasTenant) { -%>
    account: IamAccountResponse,
    <% } -%>
    payload: ...Input,
    ...handlerMeta?: HandlerMeta,
  ): Promise<...> { ... }
  ```

`@ApplySchema(<Aggregate>FieldSchema)` is the **array form**. Upstream
(`@aurorajs.dev/core-back`) defaults that form's `payloadIndex` to `0`, so the
decorator validates/sanitizes `arguments[0]`. With `account` at index 0, the
account is sanitized and the payload is not — the latent bug.

**Why only the write set is buggy.** Only five aggregate write handlers
(create single, create bulk, update-by-id, update bulk, upsert) plus the
additional-api mutation scaffold carry `@ApplySchema`. The read templates
(`find`, `find-by-id`, `get`, `get-raw`, `paginate`, `count`, `delete`, and the
additional-api **query** branch) ALSO inject `@CurrentAccount() account` first
under `hasTenant`, but they have **no `@ApplySchema`** and **no payload** —
there is nothing to sanitize, so there is no bug. They scope reads via the
method decorator `@TenantConstraint()`. Reordering them would be cosmetic.

Therefore the literal phrasing "reads do not inject account-first" is imprecise
(they do), but the SCOPE is exactly right: the fix touches only templates where
`@ApplySchema` + an `account`-first positional argument coexist.

## Goals / Non-Goals

**Goals:**

- Every generated tenant-aware write endpoint passes `payload` at positional
  index 0 to `main()`, so the array-form `@ApplySchema` default
  (`payloadIndex: 0`) sanitizes the payload, not the account.
- Keep `@ApplySchema(<Aggregate>FieldSchema)` in array form, with NO
  `payloadIndex` override — the reorder makes the default correct.
- Bulk write handlers (payload is an array) remain correct with the payload
  array at index 0.
- No regression on read endpoints, method decorators, or non-tenant modules.

**Non-Goals:**

- The hand-written backend `account` module (snowflake, keeps its interim
  `@ApplySchema({ payloadIndex: 1 })`). No backend application code is touched.
- A `requiresCaller` knob decoupled from `hasTenant` (deferred).
- Read templates and the additional-api query branch (no `@ApplySchema`).
- Backend regeneration (no `hasTenant` module is generated yet).

## Decisions

### D1 — Payload-first reorder, NOT `payloadIndex: 1`

The user chose reordering over emitting `@ApplySchema({ payloadIndex: 1 })`.
Reordering keeps the array form (the simplest, default-correct configuration),
makes the positional contract self-evident in the generated signature
(`main(payload, account, meta)`), and matches the natural NestJS convention of
putting the request body first. `payloadIndex: 1` would leave the misleading
`account`-first ordering in place and rely on a numeric override that the next
template editor could drift away from.

### D2 — The gate stays `if (it.schema.hasTenant)`

No new schema flag. The exact same conditional that injects the account today
is the one that moves it. `@TenantPolicy()` (writes) and `@TenantConstraint()`
(reads) are method decorators that read the request — unaffected by the
positional reorder. They stay where they are.

### D3 — Bulk handlers: payload-as-array stays at index 0, correct

For create-bulk (`payload: ...Input[]`) and update-bulk
(`payload: ...Input`, with a `queryStatement` and `constraint` following), the
payload is the first non-account argument. After the flip, the array (or the
bulk update payload) sits at index 0, which is exactly what the array-form
`@ApplySchema` iterates over. The decorator's array handling is unchanged; the
only change is that index 0 is now the payload, as the decorator expects.

### D4 — Additional-api: mutation branch only

The additional-api templates have two branches keyed on `isQuery`:

- `!isQuery` (mutation): signature is `account, payload, constraint, meta`. This
  is the branch a developer extends with real persistence and may add
  `@ApplySchema`. Flip it to `payload, account, constraint, meta` so a future
  `@ApplySchema` is correct by default — consistent with the standard write set.
- `isQuery` (query): signature is `account, queryStatement, constraint, meta`.
  No payload, no `@ApplySchema`, read-only. Out of scope; `account` stays first.

The scaffold handler itself ships with `// TODO: implement business logic` and
no `@ApplySchema`, so there is no live bug today — the flip is preventive
consistency for the mutation branch, matching the rest of the write set.

### D5 — Template-level TDD with the established `render()` pattern

The CLI has **no snapshot/golden-file mechanism**. The verification model is
pure string assertions over the output of `render(templatePath, { schema })`
from `src/generator/engine/template-engine.js`, run under Mocha + Chai (`pnpm
test`). `render()` auto-injects the helper namespaces (`it.fmt`, `it.filters`,
`it.gen`, `it.config`, `it.mappers`, …), so a test passes only a minimal
`{ schema: { aggregateName, aggregateProperties, boundedContextName,
moduleName, hasTenant: true } }` literal (additional-api templates also need
`currentAdditionalApi`). Pattern precedent: `test/generator/engine/field-schema-render.test.ts`
(inline schema) and `test/codegen/backend/snake-case-naming.test.ts`
(fixture-loaded). There is no "golden update" step to run — adding/adjusting an
assertion IS the workflow.

## Exact template edits

All 15 edits are the same mechanical move: relocate the `hasTenant` `account`
block from BEFORE the payload to AFTER it, in both the parameter list and the
`main()` dispatch call. Paths are relative to
`src/templates/codegen/backend/`.

### Write resolvers (5) — `@api/__module_name__/resolvers/`

Files:
- `__bounded_context_name__-create-__module_name__.resolver.ts.eta`
- `__bounded_context_name__-create-__module_names__.resolver.ts.eta`
- `__bounded_context_name__-update-__module_name__-by-id.resolver.ts.eta`
- `__bounded_context_name__-update-__module_names__.resolver.ts.eta`
- `__bounded_context_name__-upsert-__module_name__.resolver.ts.eta`

Param list — BEFORE:
```eta
  async main(
    <% if (it.schema.hasTenant) { -%>
    @CurrentAccount() account: IamAccountResponse,
    <% } -%>
    @Args('payload') payload: ...Input,
```
Param list — AFTER:
```eta
  async main(
    @Args('payload') payload: ...Input,
    <% if (it.schema.hasTenant) { -%>
    @CurrentAccount() account: IamAccountResponse,
    <% } -%>
```

Dispatch call — BEFORE:
```eta
    return await this.handler.main(
      <% if (it.schema.hasTenant) { -%>
      account,
      <% } -%>
      payload,
      ...
```
Dispatch call — AFTER:
```eta
    return await this.handler.main(
      payload,
      <% if (it.schema.hasTenant) { -%>
      account,
      <% } -%>
      ...
```

(For update-by-id the next call arg is `constraint`; for update-bulk it is
`queryStatement, constraint`; for create/upsert it is the meta object. The
account block moves to sit immediately after `payload` in every case — the
remaining args keep their order.)

### Write controllers (5) — `@api/__module_name__/controllers/`

Files:
- `__bounded_context_name__-create-__module_name__.controller.ts.eta`
- `__bounded_context_name__-create-__module_names__.controller.ts.eta`
- `__bounded_context_name__-update-__module_name__-by-id.controller.ts.eta`
- `__bounded_context_name__-update-__module_names__.controller.ts.eta`
- `__bounded_context_name__-upsert-__module_name__.controller.ts.eta`

Same move; the payload param is `@Body() payload` (or `@Body('payload')
payload` in the update-bulk controller). The account block moves to AFTER the
`@Body(...) payload` line, and `account` moves to AFTER `payload` in the
`this.handler.main(...)` call.

### Write handlers (5) — `@app/__module_name__/application/<op>/`

Files:
- `create/__bounded_context_name__-create-__module_name__.handler.ts.eta`
- `create/__bounded_context_name__-create-__module_names__.handler.ts.eta`
- `update/__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta`
- `update/__bounded_context_name__-update-__module_names__.handler.ts.eta`
- `upsert/__bounded_context_name__-upsert-__module_name__.handler.ts.eta`

`main()` signature — BEFORE:
```eta
  @EmitEvent('...')
  @ApplySchema(<%= it.schema.aggregateName %>FieldSchema)
  async main(
    <% if (it.schema.hasTenant) { -%>
    account: IamAccountResponse,
    <% } -%>
    payload: ...Input,            // create-bulk: ...Input[]
    ...
  ): Promise<...>
```
`main()` signature — AFTER:
```eta
  @EmitEvent('...')
  @ApplySchema(<%= it.schema.aggregateName %>FieldSchema)
  async main(
    payload: ...Input,            // create-bulk: ...Input[]
    <% if (it.schema.hasTenant) { -%>
    account: IamAccountResponse,
    <% } -%>
    ...
  ): Promise<...>
```

Handler bodies do not reference `account` (the generated logic uses only
`payload`, `constraint`, `handlerMeta`), so no body edit is needed — only the
signature order changes. `@ApplySchema(...FieldSchema)` array form is kept
verbatim; no `payloadIndex`.

### Additional-api (3) — mutation (`!isQuery`) branch only

Files:
- `additional-@app/__module_name__/application/__additional_api_action__/__additional_api_name__.handler.ts.eta`
- `additional-@api/__module_name__/resolvers/__additional_api_name__.resolver.ts.eta`
- `additional-@api/__module_name__/controllers/__additional_api_name__.controller.ts.eta`

These use `<% if (it.schema.hasTenant) { %>account ...<% } %>` followed by an
`<% if (isQuery) { %> ... <% } else { %> payload, constraint <% } %>` block, in
BOTH the parameter list and the dispatch call. Edit ONLY the `else` (mutation)
branch so that, when `!isQuery`, `payload` precedes `account`:

- Param list (mutation): emit `@Args('payload')` / `@Body() payload` first,
  then the `hasTenant` `@CurrentAccount() account` block, then `constraint`,
  `@Timezone()`, etc.
- Dispatch call (mutation): emit `payload,` then the `hasTenant` `account,`
  block, then `constraint,`.
- The `isQuery` branch is untouched: `account` stays first, since there is no
  payload and no `@ApplySchema`.

Because the account block and the query/mutation block are separate `if`s in
these templates, the cleanest edit folds the account block INTO the `else`
branch (after `payload`) and removes the standalone account block — taking care
that the `isQuery` branch keeps emitting `account` first. The test in §
Verification asserts both branches.

## Verification strategy

Grounded in the real test setup (Mocha + Chai, `pnpm test`, `render()` string
assertions — no snapshots):

1. **Per-template render tests** in a new `test/codegen/backend/payload-first-auth-arg-order.test.ts`.
   For a `hasTenant: true` schema, render each of the 15 templates and assert:
   - The `payload` parameter appears BEFORE the `account` / `@CurrentAccount()`
     parameter in `main(...)`.
   - The `this.handler.main(...)` call lists `payload` before `account`.
   - The handler still emits `@ApplySchema(<Aggregate>FieldSchema)` in ARRAY
     form and does NOT contain `payloadIndex`.
   - `@TenantPolicy()` (writes) / method decorators are still present and
     unmoved.
   - A `hasTenant: false` schema emits NO `account` parameter at all (gate
     still works; no accidental always-on injection).
   - Bulk create handler: `payload: ...Input[]` is the first non-account arg.
   - Additional-api: the mutation branch is payload-first; the query branch
     keeps `account` first.
2. **Scratch generation of the `message` module** (the real `hasTenant: true`
   schema): generate `message/message` to a throwaway output directory and
   assert the emitted handler signature is `main(payload, account, meta)`, the
   resolver/controller call `main(payload, account, ...)`,
   `@ApplySchema(MessageFieldSchema)` is present (array form), and the output
   compiles (`tsc --noEmit` over the scratch dir, or at minimum a structural
   assertion if a full compile is impractical for an isolated module).
3. **Full suite**: `pnpm test` (runs Mocha across `test/**/*.test.ts`, then
   `pnpm lint` via `posttest`). Zero regressions in existing codegen suites.

The test target is always the generator OUTPUT or the `.eta` — never a
hand-written spec for a generated handler (framework-mode testing gate).

## Risks / Trade-offs

- **Incomplete flip.** Moving the param but forgetting the dispatch call (or
  vice-versa) would compile but pass `account` where the handler expects
  `payload` — a worse bug than today. Mitigation: each per-template test
  asserts BOTH the param order AND the call order; a half-flip fails red.
- **Bulk-array correctness.** If the array-form `@ApplySchema` did not iterate
  arrays at index 0 the bulk handler could regress. Mitigation: the decorator
  already sanitizes index 0 today (that is the whole bug); putting the array
  there is precisely the contract it expects. Asserted by the bulk test.
- **Snapshot/golden regeneration.** None exists — there is no golden corpus to
  rebuild, so no stale-snapshot risk. The only artifacts are the new assertions.
- **Additional-api dual-branch edit.** Folding the account block into the
  mutation `else` risks accidentally dropping `account` from the query branch.
  Mitigation: the test asserts the query branch still emits `account` first.
- **Consumer drift.** A `hasTenant` module generated under the old templates
  (none today) would diverge until its next regen reconciles via `.origin`.
  Since `message/*` is not yet generated, there is nothing to reconcile now.

## Migration Plan

1. Red tests (15 templates + hasTenant:false negative + bulk + additional-api
   dual-branch) → 2. Template edits to green (resolvers, controllers, handlers,
   additional-api mutation branch) → 3. Scratch-generate `message/message` and
   verify the emitted handler/transport ordering + array-form `@ApplySchema` +
   compile → 4. Full `pnpm test` green → 5. `archive-memo.md`: no backend regen
   needed today; the next `hasTenant` module generation inherits the fix.

Rollback: revert the templates. No emitted consumer code depends on the new
ordering yet (no `hasTenant` module is generated).

## Open Questions

(none — the scope boundary (writes-with-`@ApplySchema` vs. reads) and the
additional-api query/mutation split were resolved by reading the actual
templates; both confirm the writes-only + mutation-only scope.)
