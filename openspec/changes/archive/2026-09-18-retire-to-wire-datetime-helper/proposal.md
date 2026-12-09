## Why

`toWireDateTime` was kept on the premise that the raw Postgres text a `dateTime` property reads back
as (`2026-08-19 22:22:57.995+00` — a space instead of `T`, `+00` instead of `Z`) had to be normalised
to UTC ISO before it could enter the form model. A browser measurement of the whole chain, executed
with the helper REMOVED from a live form, shows the premise is false: both downstream consumers parse
that text correctly on their own, because it always carries an explicit offset.

The measurement (recorded in full in `design.md`, «The measurement») proved three things on
`o-auth/authorization-code` with `expires_at = 2026-08-19 22:22:57.995+00` — an instant deliberately
chosen because it falls on a different calendar DAY in the browser's `Europe/Madrid` zone, so any
offset drift would be unmistakable rather than a rounding artifact:

- the picker rendered the driver's raw text as `20-08-2026` / `00:22:57`, the correct local
  wall-clock time of that instant;
- when the user did NOT touch the control, the raw text travelled to the server verbatim and Postgres
  held `2026-08-19 22:22:57.995+00` afterwards — the instant survived to the millisecond;
- when the user DID touch the control, the picker's own `commit()` sent
  `2026-08-19T22:22:58.000Z` and Postgres held exactly the instant the user picked.

A framework export that reshapes a value nothing downstream needs reshaped is worse than absent: it
is maintained, mirrored into every scaffolded application, emitted by two templates, and it teaches
the next reader that a `dateTime` read needs normalising when it does not. This change retires it.

This closes the sequence the archived change `retire-to-wire-date-normaliser` opened: that one
removed `toWireDate` after proving it was the identity function on every input the backend can
produce; this one removes its surviving sibling after proving the same about the only input shape
that ever justified it.

## What Changes

- Delete `frontend/src/@aurora/lib/to-wire-date.ts` and `to-wire-date.spec.ts`, and drop
  `export * from './to-wire-date'` from `frontend/src/@aurora/lib/index.ts`. Nothing else lives in
  that file, so it goes whole — unlike the previous change, where `toWireDateTime` still lived in it.
- Both `.eta` form templates stop wrapping a `DATE_TIME` field: the branch collapses into the generic
  seeding line (`<field>: init?.<field> ?? null`), and the conditional `toWireDateTime` import push
  disappears. The ten-line comment that justified the wrapper is replaced by a short factual one
  stating why no normalisation happens, so the next reader does not reintroduce one.
- Align the 15 live generated form components that call the helper (25 call sites, 15 import sites)
  with the new template output.
- Invert `packages/cli/test/codegen/frontend/date-wire-normalization.test.ts`: it asserted the helper
  IS emitted for a `dateTime`; it must now assert no wire normaliser is emitted for any of the three
  date-like types, and that neither symbol reaches the `@aurora` import. Without this inversion the
  retirement has no regression guard.
- Delete the one `it` in `packages/cli/test/codegen/frontend/form-tab-emission-parity.test.ts` that
  pinned the helper's import gate against the model initializer, and the fixture property that
  existed only as its witness.
- Update the `Form model seed` row of the `How a date value travels` table in
  `.claude/skills/catalyst-schema/types-reference.md`: all three date-like types now seed generically.
- Retire the spec requirement that MANDATES the helper and amend the one that specifies the model
  seed, so removing the code does not leave `openspec/specs/frontend-module-generator/spec.md` lying.
- Regenerate the CLI scaffold mirror so the five packager-owned twins follow. The mirror is packager
  output under a CI drift gate, never hand-edited.
- **BREAKING** for a scaffolded application: `toWireDateTime` disappears from the `@aurora` public
  surface. A hand-written import of it stops compiling after the upgrade. The replacement is no
  replacement — seed the field directly.

Explicitly OUT of scope, and stated so the next reader does not reopen them:

- Any backend change. `DateTimeTypeHandler.sanitize()` keeps normalising the write value to UTC ISO;
  that is what makes the verbatim-raw-text path work, and this change depends on it rather than
  touching it.
- The `au-datetime-picker` component. Its `valueAsDate` already parses both shapes and its `commit()`
  already emits UTC ISO; both are load-bearing for this change and neither is modified.
- Making `GraphQLISODateTime` a real scalar. That would move normalisation to the server and is a
  different change with a different blast radius.
- The display formatters (`formatIsoDateTime`, `DateCell`). They are not normalisers; the premise of
  this change does not reach them.
- The `T-103` change documents (`generate-date-type-as-real-date-column`), which instructed the
  helper's use for `production-planning` `startDate`/`endDate`. They are the truthful record of what
  that change did and are NOT rewritten here — see `design.md`, decision D4.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `frontend-module-generator`: the emitted `*-form.component.ts` / `*-form-embed.component.ts`
  contract loses the `dateTime` exception to the generic model-seed rule and loses the
  `toWireDateTime` import gate; the requirement that specifies a date wire normaliser in the
  `@aurora` frontend lib is removed outright, because after this change the lib exposes none. The
  model-seed requirement is expressed as a removal plus an addition under a corrected name rather
  than as a MODIFIED block — see the delta spec's `**Reason**` for why the tool leaves no other way
  to retire two scenarios named after the retired behaviour.

## Business rules affected

None.

Verified, not assumed: no rule in `blueprint/business-rules-index.json` (117 rules across 12 bounded
contexts) mentions `toWireDateTime`, `toWireDate` or the form-model seed, and a scoped search of
`blueprint/*/business-rules/*.md` finds only six `*-form.component.ts:<line>` pointers — into `biller`
`customer` and `device`, `iam/account` and `hub/app` — none of which is among the 15 files this
change edits, so no `### Implementa` pointer drifts. The rules that do govern an affected aggregate's
date fields are backend invariants about where a value COMES FROM, not about how the form seeds it:
`BR-PROD-POSITION-003` / `-004` (stamping and resetting `position.startDate` from the event handler)
and `BR-OAUTH-AUTHCODE-002` (the `expiresAt` window) all cite backend handlers only. Seeding
`<field>: init?.<field> ?? null` instead of `toWireDateTime(init?.<field>)` preserves provenance
exactly: same source, same instant, one wrapper fewer — the same argument the previous change
recorded for `BR-BILLER-001`.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — **COMPLY**. The 15 live form components carry the
  `@aurora-catalyst-generated` header and are edited by hand, which is case 1 of the rule's matrix.
  No parallel or shadow module is created, and both templates change in the same change, so the hand
  edit and the next regen agree.
- `HR-MODES-001` (informational) — **COMPLY**. The session runs in Framework mode and the change
  lands in the generator and the framework lib, not as a per-module workaround. Deleting an export is
  the opposite of the defensive generalisation the rule forbids.
- `HR-PORTS-001` (blocking) — **COMPLY**. No cross-layer `@aurora ↔ app` dependency is introduced;
  the change removes a pure function from `@aurora/lib` and adds nothing app-coupled to it.
- `HR-BARRELS-004` (informational) — **COMPLY**. The generated components keep importing from the
  `@aurora` root barrel; no deep-path import is introduced. `frontend/src/@aurora/lib/index.ts` loses
  one `export *` line because the file it re-exported no longer exists — the barrel stays the single
  public surface.
- `HR-BARRELS-002` (blocking) — **COMPLY**, vacuously. Its `paths` include `frontend/src/@aurora/**`,
  but its `### Enunciado` governs the content split between a `@bridges/<bc>/<module>` module barrel
  and its `adapters/` sub-barrel in the BACKEND. This change touches no `@bridges` module and creates
  no barrel.
- `HR-ARTIFACTS-001` (informational) — **COMPLY**. Its `byPath` matches `scripts/packager/**`, which
  this change RUNS and does not edit; the substance that applies is case 2 of its matrix, which names
  `packages/cli/src/templates/{backend,frontend,monorepo}` as the tracked mirror that is allowed
  BECAUSE it has a drift gate. The five twins are regenerated with the packager and committed, never
  hand-edited, so `cli-template-drift-check.yml` stays the proof that mirror and source match.

No `blocking` rule is violated, so nothing halts. `HR-DOCS-001` does not govern: its `paths` are the
two `docs/**/README.md` orientation maps, and its `detect` content-guard fires on rule-format content
written there — this change writes none, and touches neither file.

## Impact

- `frontend/src/@aurora/lib/to-wire-date.ts`, `to-wire-date.spec.ts` — deleted.
- `frontend/src/@aurora/lib/index.ts` — one `export *` line removed.
- 15 generated form components under `frontend/src/app/domains/admin/apps/**/features/` — 25 call
  sites collapse to the generic seed, 15 import sites lose one symbol: `reporting/report`;
  `o-auth/authorization-code`; `tools/procedure` (2 fields), `tools/migration`;
  `production-planning/production-order-header`, `production-order-position` (form AND form-embed),
  `production-order-position-event`; `business-partner-portal/supplier-document` (4 fields),
  `payment-collection-mode`; `biller/transit`, `service`, `remittance`, `billing-run-stage`,
  `billing-run-error`.
- `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`
  and `…-form-embed.component.ts.eta` — the `DATE_TIME` seed branch and the conditional import push.
- `packages/cli/test/codegen/frontend/date-wire-normalization.test.ts` — assertions inverted.
- `packages/cli/test/codegen/frontend/form-tab-emission-parity.test.ts` and its fixture
  `__fixtures__/blueprint/iam/tab-scoped-emission.aurora.yaml` — one `it` and its witness property
  removed.
- `.claude/skills/catalyst-schema/types-reference.md` — one table row.
- `openspec/specs/frontend-module-generator/spec.md` — via the delta spec.
- Packager mirror, regenerated and committed:
  `packages/cli/src/templates/frontend/application/src/@aurora/lib/{to-wire-date.ts,to-wire-date.spec.ts,index.ts}`,
  `packages/cli/src/templates/frontend/packages/o-auth/src/app/domains/admin/apps/o-auth/authorization-code/features/authorization-code-form.component.ts`,
  `packages/cli/src/templates/monorepo/.claude/skills/catalyst-schema/types-reference.md`.
- No database change, no GraphQL schema change, no migration.
- Test commands: `pnpm cli:test` (the declared command for this task) plus `pnpm front:test` and
  `pnpm front:build` — the frontend must still compile once the export is gone.
