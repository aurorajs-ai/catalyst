# Archive Memo: generator-payload-first-auth-arg-order

## What changed

Reordered the `hasTenant` account argument from FIRST to AFTER payload in all
15 write-endpoint templates under `src/templates/codegen/backend/`:

- 5 write resolvers (`@api/__module_name__/resolvers/`)
- 5 write controllers (`@api/__module_name__/controllers/`)
- 5 write handlers (`@app/__module_name__/application/{create×2,update×2,upsert}/`)
- 3 additional-api templates (mutation `!isQuery` branch only — handler, resolver, controller)

`@ApplySchema(<Aggregate>FieldSchema)` array form is preserved verbatim with
NO `payloadIndex` override — the payload at index 0 makes the default correct.

## Consumer impact

**No backend regeneration is needed today.** No `hasTenant: true` module has
been generated in the consumer repo (`aurora-catalyst`). The two schemas that
declare `hasTenant: true` — `blueprint/message/inbox.aurora.yaml` and
`blueprint/message/message.aurora.yaml` — have never been generated.

When those modules (or any future `hasTenant: true` module) are generated for
the first time, they will inherit the corrected payload-first ordering
automatically.

## Modules that already exist (NOT affected)

The hand-written `account` module in `backend/src/@app/iam/account/` is a
snowflake: it uses `hasTenant: false` with a manually injected `@CurrentAccount`
and an explicit `@ApplySchema({ payloadIndex: 1 })` interim patch. This module
is **out of scope** — it was not touched by this change and keeps its patch
until a dedicated refactor targets it.

## Task 3.1–3.2 adaptation

The design called for `pnpm build` + dev-runner scratch generation. The CLI
repo's hard rule is **"Never build after changes"**: `pnpm build` is forbidden
after template edits in the same session. The scratch-gen step was therefore
replaced by an equivalent render()-based assertion in the test file (the
`task 3 adaptation` describe block in
`test/codegen/backend/payload-first-auth-arg-order.test.ts`). This asserts, for
a realistic `hasTenant: true` schema with representative properties, that the
emitted handler signature is `main(payload, account, meta)`, the
resolver/controller call `main(payload, account, ...)`, and
`@ApplySchema(MessageMessageFieldSchema)` is present in array form — identical
semantic coverage to the scratch-gen approach, without requiring a build.

## Test coverage

`test/codegen/backend/payload-first-auth-arg-order.test.ts` — 72 assertions
covering:
- payload-before-account in param list AND dispatch call (resolvers ×5, controllers ×5, handlers ×5)
- @ApplySchema array form + no payloadIndex (handlers ×5)
- hasTenant:false negative gate (all 15 templates)
- @TenantPolicy() still present (all 10 write transports)
- Additional-api: mutation branch payload-first AND query branch account-first
- Realistic hasTenant schema render verification (task 3 adaptation)
