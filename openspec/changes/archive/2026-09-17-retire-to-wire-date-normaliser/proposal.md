## Why

The frontend carries two wire normalisers for date-like form fields, `toWireDate` and
`toWireDateTime`, both seeded into the form model at read time. A chain measurement of the actual
serialisation path shows they are not peers: only one of them normalises anything.

The GraphQL scalar `GraphQLISODateTime` is a **passthrough** in this backend. It is declared in SDL
(`backend/src/@aurora/modules/graphql/core.graphql:8`) with no implementation attached;
`graphql-config.module.ts:24-26` registers only `JSON: GraphQLJSON`; the only `@Scalar()`
implementations in the project are `Any`, `Upload` and `JSON`; and a scalar with no `serialize`
falls back to `identityFunc` in graphql-js. No `setTypeParser` override exists in `backend/src` or
`packages/core-back/src`. The browser therefore receives the Postgres driver's raw text.

That raw text differs per Aurora type:

| Aurora type | Drizzle column | What the browser receives | Consequence |
| --- | --- | --- | --- |
| `date` | `date(col, { mode: 'string' })` | `"2026-08-01"` | already the write-side contract shape — `toWireDate` is the identity function here |
| `dateTime` | `timestamp(col, { mode: 'string', withTimezone: true })` | `"2026-08-30 22:00:00+00"` (space, `+00`) | not the contract shape — `toWireDateTime` converts it to UTC ISO for the form model |

`toWireDate` is therefore dead code on every input the backend can produce, and its own spec proves
it (`frontend/src/@aurora/lib/to-wire-date.spec.ts:5` asserts the identity case). The justification
recorded for keeping it — "defence against third-party data" — has no evidence behind it: a search
of `HttpClient` usage, route query params, the `sap-integration` module, and the file/paste import
paths under `frontend/src/app/**` found no entry path that reaches a form model bypassing the
Aurora backend contract.

A framework export that does nothing is worse than absent: it is maintained, mirrored into every
scaffolded application, and it teaches the next reader that `date` needs normalising when it does
not.

## What Changes

- Remove the `toWireDate` export from `frontend/src/@aurora/lib/to-wire-date.ts` and its `describe`
  block from `to-wire-date.spec.ts`. The file survives — `toWireDateTime` lives in it and stays.
  The now-unused `utcDatePrefix` import goes with it; the helper itself stays (three other call
  sites).
- Both `.eta` form templates stop wrapping a `DATE` field: the branch collapses into the generic
  seeding line (`<field>: init?.<field> ?? null`), while the `DATE_TIME` branch keeps calling
  `toWireDateTime`. The conditional `toWireDate` import push disappears from both templates.
- Align the 9 live generated form components that call `toWireDate` (18 call sites, 9 import sites)
  with the new template output.
- Replace the "defence against third-party data" comment on `toWireDateTime` (in the helper's JSDoc
  and in both `.eta` templates) with a short factual one citing this measurement: the GraphQL scalar
  is a passthrough, so the driver's raw text reaches the browser, and this helper converts it to UTC
  ISO for the form model.
- Regenerate the CLI scaffold mirror (`node scripts/packager/publish.mjs`) so the twin under
  `packages/cli/src/templates/frontend/application/src/@aurora/lib/` follows. The mirror is packager
  output under a CI drift gate, never hand-edited.
- Update `packages/cli/test/codegen/frontend/date-wire-normalization.test.ts` to assert the new
  contract.
- **BREAKING** for a scaffolded application: `toWireDate` disappears from the `@aurora` public
  surface. A hand-written import of it stops compiling after the upgrade. The replacement is no
  replacement — seed the field directly.

Explicitly OUT of scope, and stated so the next reader does not reopen them:

- The `dateTime` normalisation itself. `toWireDateTime` is load-bearing every day and is not touched
  beyond its comment.
- The display formatters. `formatIsoDate` (`frontend/src/@aurora/lib/format-iso-date.ts:33-43`) is
  NOT a normaliser — it converts `YYYY-MM-DD` to `DD-MM-YYYY` for display. The premise of this
  change does not apply to it and it stays exactly as it is.
- Any backend change. Making `GraphQLISODateTime` a real scalar would move the normalisation to the
  server; that is a different change with a different blast radius, and this one deliberately does
  not open it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `frontend-module-generator`: the emitted `*-form.component.ts` / `*-form-embed.component.ts`
  contract gains an explicit rule for how a date-like field is seeded into the form model — `date`
  directly, `dateTime` through `toWireDateTime` — and the `@aurora` frontend lib is specified to
  expose exactly one wire normaliser, following the precedent of the existing
  `arrayMinLengthValidator` requirement.

## Business rules affected

- `BR-BILLER-001` — **mantiene**. The rule states that a device's annual-fee anniversary is its
  `deliveredAt`, seeded only from the existing record and never from `createdAt` or from customer
  data. Seeding `deliveredAt: init?.deliveredAt ?? null` instead of
  `toWireDate(init?.deliveredAt)` preserves that exactly: same source, same value, one wrapper
  fewer. The rule's `### Implementa` pointer
  (`frontend/.../device-form.component.ts:333`) quotes the wrapped expression, so it needs a
  pointer refresh — a maintenance edit to a citation, which
  `business-rules-guard` allows without derogation, not a semantic change.

No other business rule references either normaliser (verified against
`blueprint/business-rules-index.json` and a scoped search of `blueprint/`).

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — **COMPLY**. The 9 live form components carry the
  `@aurora-catalyst-generated` header and are edited by hand, which is case 1 of the rule's matrix.
  No parallel or shadow module is created, and the template is changed in the same change so the
  hand edit and the next regen agree.
- `HR-ARTIFACTS-001` (informational) — **COMPLY**. The scaffold twin under
  `packages/cli/src/templates/frontend/application/` is a tracked generated artifact WITH a drift
  gate (`.github/workflows/cli-template-drift-check.yml`). It is regenerated with
  `node scripts/packager/publish.mjs` and committed, never hand-edited, so the gate stays the proof
  that mirror and source match.
- `HR-MODES-001` (informational) — **COMPLY**. The work is Framework mode: the fix lands in the
  generator and in the framework lib, not as a per-module workaround. Removing a helper is the
  opposite of the defensive generalisation the rule forbids.
- `HR-PORTS-001` (blocking) — **COMPLY**. No cross-layer `@aurora ↔ app` dependency is introduced;
  the change removes a pure function from `@aurora/lib` and adds nothing app-coupled to it.
- `HR-BARRELS-004` (informational) — **COMPLY**. The generated components keep importing from the
  `@aurora` root barrel; no deep-path import is introduced, and `frontend/src/@aurora/lib/index.ts`
  keeps re-exporting `./to-wire-date` because the file survives.

## Impact

- `frontend/src/@aurora/lib/to-wire-date.ts` — one export removed, one comment rewritten, one
  import dropped.
- `frontend/src/@aurora/lib/to-wire-date.spec.ts` — the `toWireDate` `describe` block removed; the
  `toWireDateTime` block untouched.
- `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`
  and `…-form-embed.component.ts.eta` — the `DATE` branch and the conditional import push.
- `packages/cli/test/codegen/frontend/date-wire-normalization.test.ts` — assertions inverted for the
  `date` case.
- 9 generated form components under `frontend/src/app/domains/admin/apps/**/features/` (biller:
  `charge`, `customer`, `device`, `tariff`; business-partner-portal: `payment-collection-mode`,
  `purchase-invoice-header`, `sales-invoice-header`, `supplier-document`; production-planning:
  `production-order-header`).
- `packages/cli/src/templates/frontend/application/src/@aurora/lib/to-wire-date.ts` and
  `.spec.ts` — packager output, regenerated.
- `blueprint/biller/business-rules/device.md` — `### Implementa` pointer refresh.
- No live `*-form-embed.component.ts` consumes `toWireDate` today, so the embed template change
  has no live counterpart to align.
- Test commands: `pnpm cli:test` for the generator, `pnpm front:test` plus `pnpm front:build` for
  the frontend.
