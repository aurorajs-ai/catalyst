## Context

See `proposal.md` — Why. The constraints that shape the approach, all measured in this session:

- The template under change is
  `packages/cli/src/templates/codegen/backend/additional-@app/__module_name__/application/__additional_api_action__/__additional_api_name__.handler.ts.eta`
  (68 lines). It branches on `isQuery`. The mutation branch emits `payload`, then `account:
  IamAccount` when `hasTenant`, then `constraint?`, then `handlerMeta?`, and returns
  `Promise<boolean>`.
- `@ApplySchema` is `Format(schema)` + `Sanitize({ schema, payloadIndex, operation })`
  (`packages/core-back/src/modules/type-handlers/decorators/apply-schema.decorator.ts`). `Format`
  returns a primitive untouched (`format.decorator.ts`, the `typeof result !== 'object'` guard), so
  the scaffold's `Promise<boolean>` return is safe.
- The write pipeline is SCHEMA-driven, not payload-driven: `sanitize-record.function.ts` iterates
  the schema and skips any field with `if (!(field.name in result)) continue;`. A payload key the
  aggregate does not declare passes through untouched. The decorator therefore validates by NAME
  COINCIDENCE and never rejects a field it does not know.
- `operation` governs exactly one thing: rejecting a `createOnly` field when it is `'update'`. There
  is currently ZERO `createOnly: true` in all of `blueprint/` (measured: 0 matches), so `'create'` and
  `'update'` behave identically today.
- `packages/cli` declares NO dependency on `@aurorajs.dev/core-back` (measured in its
  `package.json`), and is deliberately not a pnpm workspace member. Its mocha suite cannot import
  the real write pipeline.
- `packages/cli/test/codegen/backend/payload-first-auth-arg-order.test.ts` already asserts that no
  handler emits `payloadIndex` and that the additional-API QUERY branch emits no `@ApplySchema`.
  Both assertions must keep passing.
- The canonical emission to mirror is the update-by-id template
  (`.../@app/__module_name__/application/update/...-update-...-by-id.handler.ts.eta`), which emits
  `@ApplySchema({ schema: <Aggregate>FieldSchema, operation: 'update' })` and imports the schema
  from `${APP_CONTAINER}/<bc>/<mod>/domain`.

## Goals / Non-Goals

**Goals:**

- One `.eta` template change that makes every future `additionalApis` mutation handler validate its
  payload by default.
- Evidence that survives review: a render assertion and a runtime rejection against the real
  pipeline, with the honest boundary of each stated in the spec.
- Documentation a future developer or agent reads BEFORE refining an `additionalApis` handler.

**Non-Goals:**

- Moving sanitization down to the write service. That is doc-7 option C, task T-118, and it would
  RETIRE what this change emits. The order is deliberate (doc-7 section 10).
- Fixing the `DateTimeTypeHandler` timezone shift of doc-7 section 5 block B. That is T-119.
- Any new YAML field to declare the operation per `additionalApis` entry.
- Regenerating any module. Nothing on disk changes behaviour because of this change.
- Touching `packages/core-back/`.

## Decisions

### D1 — Emit on the mutation branch only, with `operation: 'update'` FIXED

The mutation branch emits the decorator; the query branch keeps emitting nothing.

`'update'` is not an inference about the custom verb. It mirrors exactly the payload type the same
template already emits: `<Bc>Update<Mod>ByIdInput | <Bc>Update<Mod>ByIdDto`. Declaring the operation
that matches the declared payload type is the only choice that is internally consistent with what
the template already says.

Alternatives considered:

- **Infer the operation from the verb** (`create*` → `'create'`, everything else → `'update'`).
  Rejected: the golden rule of this repo is that the YAML declares and the framework never infers. A
  path segment is a name, not a declaration, and `business-partner-portal/supplier-document/tenant/create`
  and `.../upload-files` would be classified by a string match on a label the developer chose freely.
- **A new YAML field on each `additionalApis` entry** (for example `operation: create | update`).
  Rejected on YAGNI, which is a golden rule here: there is no present incident that a fixed
  `'update'` causes. With zero `createOnly: true` in `blueprint/`, `'create'` and `'update'` are
  behaviourally identical TODAY, so the field would widen the grammar to change nothing. It stays
  available as the answer if a `createOnly` property ever meets a create-shaped custom API.
- **Emit nothing and document the gap** (status quo). Rejected: it is the cause of the only `alto`
  finding of doc-7.

Consent for exactly this emission was given by the human owner on 2026-09-18 (see `proposal.md` —
Architectural Artifact Gate).

### D2 — No `payloadIndex` is emitted; a guiding comment carries what the template cannot know

Measured: on the mutation branch `payload` is always argument 0, and `hasTenant: true` inserts
`account` AFTER it. The decorator's default `payloadIndex` of 0 is therefore correct in both shapes,
and the existing test already forbids the token.

The one real hazard is a handler that a developer later re-signs. Of the 32 generated
`additionalApis` handlers doc-7 found on disk, exactly one
(`backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.ts`)
moved `payload` to argument 1 by hand. The template cannot know that, and no static check can: the
signature is the developer's. The answer is not a defensive emission — per the golden rule, a
visible problem is fixed where it is born, not netted downstream. The emission states the default
and the comment names the edit.

Normative text of the guiding comment (emitted into the generated file, above the decorator):

```
// @ApplySchema validates and normalizes `payload` against the aggregate's FieldSchema. The
// pipeline is driven by the SCHEMA, so a key the aggregate does not declare passes through
// untouched and a custom payload type stays safe. Yours to adjust: switch `operation` to
// 'create' if this API can only ever insert rows, declare `payloadIndex: N` if you move
// `payload` off argument 0, and remove the decorator if the payload stops being
// aggregate-shaped.
```

### D3 — Two runners, because neither can produce the evidence alone

`packages/cli` has no dependency on `@aurorajs.dev/core-back`, so its mocha suite can render the
template but cannot execute the write pipeline. The backend suite can execute the pipeline but does
not render templates. The evidence therefore splits:

| Test | Runner | Proves |
| --- | --- | --- |
| `packages/cli/test/codegen/backend/additional-api-apply-schema.test.ts` | `pnpm cli:test` (mocha + chai, via `render(templatePath, { schema, currentAdditionalApi })`) | The decorator, its two imports and the guiding comment are emitted on the mutation branch and NOT on the query branch; no `payloadIndex`; identical output with and without `hasTenant` |
| `backend/src/@app/business-partner-portal/supplier-document/domain/business-partner-portal-supplier-document.field-schema.spec.ts` | `pnpm --filter aurora-back test <path>` (jest) | The REAL `@ApplySchema`, over the REAL `BusinessPartnerPortalSupplierDocumentFieldSchema`, applied to a class shaped exactly like the emitted mutation scaffold, rejects each of the five doc-7 section 5 values with a `BadRequestException` whose status is 400 |

The backend spec exercises the DECORATOR, not `sanitizeRecord` directly — the anti-pattern list of
`catalyst-field-schema` forbids calling the pipeline functions by hand precisely because the
decorator is what wires the options. Driving it through a stub class with the emitted argument shape
also proves the `payloadIndex` default addresses `payload` and not `account`, which is what AC2
asks for at runtime.

The aggregate is `business-partner-portal/supplier-document` deliberately: it is the aggregate doc-7
section 5 measured, so the spec reproduces that measurement rather than inventing a new one. Its
YAML declares `upload-files` and `tenant/upload-files` as `additionalApis` mutations, which is the
endpoint of the `alto` finding.

Alternatives considered:

- **Add `@aurorajs.dev/core-back` as a dependency of `packages/cli`.** Rejected: the CLI ships
  standalone from the registry; making the generator depend on the runtime framework is a new
  coupling and an architectural change of its own, for a test.
- **Deep relative import from the cli test into `packages/core-back/dist`.** Rejected: it resolves
  only inside this monorepo checkout, needs a build the cli suite does not own, and breaks in the
  published mirror.
Known cost of the backend contract spec: it pins the five values against
`business-partner-portal/supplier-document`'s real `FieldSchema`, so an edit to that aggregate's
YAML (a new enum option, a wider `currencyCode`, `supplierInvoiceDate` switched to `dateTime`) makes
it fail even though the template emission is unchanged. That is accepted deliberately: the whole
point is to reproduce the doc-7 section 5 measurement against the real schema, and a synthetic
fixture would prove less.

- **An e2e acceptance test booting the app.** Rejected: no module on disk carries the decorator
  until somebody regenerates it, and this change regenerates none (D4). The test would have nothing
  to call.

### D4 — Nothing is regenerated; the pending inventory is recorded, not executed

doc-7 counted 48 declared mutation `additionalApis` across 22 schemas, 32 of them with a generated
handler on disk. Every one of those stays without the decorator until somebody runs
`catalyst generate back module --name=<bc>/<mod> --force` for it. Regenerating them inside this
change would mix a generator change with 32 `.origin` reconciliations, each carrying its own
judgment call, and `catalyst-cli` is explicit that a bulk accept makes the per-hunk relevance
decision impossible.

The pending item is written down in two places, both existing shapes:

1. **Here**, in this design document, which is archived with the change: the task list produces the
   exact per-module inventory (see `tasks.md`, task 5.1) and appends it to this section.
2. **A Backlog follow-up task** in milestone `m-12`, created with `.claude/skills/catalyst-backlog/SKILL.md`,
   carrying that inventory and the regeneration command. Its id is recorded in this section once
   created.

The inventory MUST flag two sub-sets, because they are the ones where a regeneration is not
mechanical:

- Modules whose aggregate declares at least one `readOnly: true` property (43 such declarations
  across `blueprint/`, measured). `sanitizeRecord` rejects a `readOnly` key whenever it is PRESENT in
  the payload, regardless of operation — so a custom payload that legitimately carries that key
  starts failing on regeneration.
- The single handler that moved `payload` off argument 0 (`dashboard/save-my-layout`, D2).

**Pending regeneration inventory** — measured in this session (script: enumerate every
`resolverType: mutation` entry in `blueprint/*/*.aurora.yaml`, resolve its handler basename with
`getAdditionalApiFileName`, search `backend/src/` and `packages/` for that basename). Totals: 22
schemas declare at least one mutation `additionalApis`, 48 declared mutation entries, 32 with a
generated handler on disk, 16 with no handler generated yet (nothing to regenerate for those until
someone declares the module and runs a first generate). A hit under
`packages/cli/src/templates/backend/packages/...` is the scaffold mirror `catalyst new` copies into
a fresh project, not a module of this repo — listed because the search covers `packages/` as
instructed, not because it needs its own regeneration here.

| # | Module (bc/aggregate) | `additionalApis` path | Handler basename | On disk? | Flag |
| --- | --- | --- | --- | --- | --- |
| 1 | auditing/side-effect | auditing/side-effect/rollback | auditing-rollback-side-effect.handler.ts | no | — |
| 2 | biller/billing-run | biller/billing-run/launch-billing-run | biller-launch-billing-run-billing-run.handler.ts | backend/src/@app/biller/billing-run/application/launch-billing-run/ | readOnly |
| 3 | biller/billing-run | biller/billing-run/retry-billing-run-customer | biller-retry-billing-run-customer-billing-run.handler.ts | backend/src/@app/biller/billing-run/application/retry-billing-run-customer/ | readOnly |
| 4 | biller/billing-run | biller/billing-run/cancel-billing-run | biller-cancel-billing-run-billing-run.handler.ts | backend/src/@app/biller/billing-run/application/cancel-billing-run/ | readOnly |
| 5 | business-partner-portal/partner-address | business-partner-portal/partner-address/tenant/create | business-partner-portal-create-partner-address-tenant.handler.ts | no | — |
| 6 | business-partner-portal/partner-address | business-partner-portal/partner-address/tenant/update-by-id | business-partner-portal-update-by-id-partner-address-tenant.handler.ts | no | — |
| 7 | business-partner-portal/partner-address | business-partner-portal/partner-address/tenant/delete-by-id | business-partner-portal-delete-by-id-partner-address-tenant.handler.ts | no | — |
| 8 | business-partner-portal/partner-contact | business-partner-portal/partner-contact/tenant/create | business-partner-portal-create-partner-contact-tenant.handler.ts | backend/src/@app/business-partner-portal/partner-contact/application/create/ | — |
| 9 | business-partner-portal/partner-contact | business-partner-portal/partner-contact/tenant/update-by-id | business-partner-portal-update-by-id-partner-contact-tenant.handler.ts | backend/src/@app/business-partner-portal/partner-contact/application/update-by-id/ | — |
| 10 | business-partner-portal/partner-contact | business-partner-portal/partner-contact/tenant/delete-by-id | business-partner-portal-delete-by-id-partner-contact-tenant.handler.ts | backend/src/@app/business-partner-portal/partner-contact/application/delete-by-id/ | — |
| 11 | business-partner-portal/supplier-document | business-partner-portal/supplier-document/tenant/create | business-partner-portal-create-supplier-document-tenant.handler.ts | backend/src/@app/business-partner-portal/supplier-document/application/create/ | see D1 — `operation` should become `'create'` here |
| 12 | business-partner-portal/supplier-document | business-partner-portal/supplier-document/tenant/delete-by-id | business-partner-portal-delete-by-id-supplier-document-tenant.handler.ts | backend/src/@app/business-partner-portal/supplier-document/application/delete-by-id/ | — |
| 13 | business-partner-portal/supplier-document | business-partner-portal/supplier-document/tenant/upload-files | business-partner-portal-upload-files-supplier-document-tenant.handler.ts | backend/src/@app/business-partner-portal/supplier-document/application/upload-files/ | already hand-refined past the scaffold shape (no positional `account`, no `@ApplySchema`) — regen produces an `.origin`, reconcile per `catalyst-cli` |
| 14 | business-partner-portal/supplier-document | business-partner-portal/supplier-document/upload-files | business-partner-portal-upload-files-supplier-document.handler.ts | backend/src/@app/business-partner-portal/supplier-document/application/upload-files/ | same as #13 |
| 15 | business-partner-portal/supplier-document | business-partner-portal/supplier-document/reject | business-partner-portal-reject-supplier-document.handler.ts | backend/src/@app/business-partner-portal/supplier-document/application/reject/ | hand-refined — expect an `.origin` |
| 16 | business-partner-portal/supplier-document | business-partner-portal/supplier-document/validate | business-partner-portal-validate-supplier-document.handler.ts | backend/src/@app/business-partner-portal/supplier-document/application/validate/ | hand-refined — expect an `.origin` |
| 17 | business-partner-portal/supplier-document | business-partner-portal/supplier-document/recover | business-partner-portal-recover-supplier-document.handler.ts | backend/src/@app/business-partner-portal/supplier-document/application/recover/ | hand-refined — expect an `.origin` |
| 18 | common/attachment | common/attachment/delete | common-delete-attachment.handler.ts | no | — |
| 19 | dashboard/layout | dashboard/layout/save-my-layout | dashboard-save-my-layout-layout.handler.ts | backend/src/@app/dashboard/layout/application/save-my-layout/ | **payload off argument 0** (D2) — regenerating sanitizes `account`, not `payload`, until the handler is re-signed |
| 20 | hub/app | hub/app/toggle-favorite | hub-toggle-favorite-app.handler.ts | backend/src/@app/hub/app/application/toggle-favorite/ (+ scaffold mirror) | — |
| 21 | hub/app | hub/app/save-my-launchpad-layout | hub-save-my-launchpad-layout-app.handler.ts | backend/src/@app/hub/app/application/save-my-launchpad-layout/ (+ scaffold mirror) | — |
| 22 | iam/account | iam/account/update-me | iam-update-me-account.handler.ts | backend/src/@app/iam/account/application/update-me/ (+ scaffold mirror) | readOnly |
| 23 | iam/role | iam/role/inherit-permissions-role | iam-inherit-permissions-role-role.handler.ts | backend/src/@app/iam/role/application/inherit-permissions-role/ (+ scaffold mirror) | — |
| 24 | iam/user | iam/user/forgot-password | iam-forgot-password-user.handler.ts | backend/src/@app/iam/user/application/forgot-password/ (+ scaffold mirror) | — |
| 25 | iam/user | iam/user/reset-password | iam-reset-password-user.handler.ts | backend/src/@app/iam/user/application/reset-password/ (+ scaffold mirror) | — |
| 26 | kitchen-sink/my-module | kitchen-sink/my-module/my-custom-process | kitchen-sink-my-custom-process-my-module.handler.ts | no | — |
| 27 | message/inbox | message/inbox/check-messages | message-check-messages-inbox.handler.ts | no | — |
| 28 | message/inbox | message/inbox/delete-customer-message | message-delete-customer-message-inbox.handler.ts | no | — |
| 29 | message/inbox | message/inbox/read-customer-message | message-read-customer-message-inbox.handler.ts | no | — |
| 30 | message/inbox | message/inbox/unread-customer-message | message-unread-customer-message-inbox.handler.ts | no | — |
| 31 | message/message | message/message/remove-attachment | message-remove-attachment-message.handler.ts | no | — |
| 32 | message/message | message/message/send-message | message-send-message-message.handler.ts | no | — |
| 33 | message/message | message/message/draft-message | message-draft-message-message.handler.ts | no | — |
| 34 | production-planning/production-order-header | production-planning/production-order-header/provision | production-planning-provision-production-order-header.handler.ts | backend/src/@app/production-planning/production-order-header/application/provision/ | readOnly |
| 35 | production-planning/production-order-position-event | production-planning/production-order-position-event/finish-production | production-planning-finish-production-production-order-position-event.handler.ts | backend/src/@app/production-planning/production-order-position-event/application/finish-production/ | — |
| 36 | production-planning/production-order-position | production-planning/production-order-position/close | production-planning-close-production-order-position.handler.ts | backend/src/@app/production-planning/production-order-position/application/close/ | readOnly |
| 37 | reporting/report | reporting/report/execute-report | reporting-execute-report-report.handler.ts | backend/src/@app/reporting/report/application/execute-report/ | — |
| 38 | reporting/report | reporting/report/toggle-report-favorite | reporting-toggle-report-favorite-report.handler.ts | backend/src/@app/reporting/report/application/toggle-report-favorite/ | — |
| 39 | support/issue | support/config/create-webhook | support-create-webhook-config.handler.ts | no | — |
| 40 | support/issue | support/config/delete-webhook | support-delete-webhook-config.handler.ts | no | — |
| 41 | tools/migration | tools/migration/up-script | tools-up-script-migration.handler.ts | backend/src/@app/tools/migration/application/up-script/ | readOnly |
| 42 | tools/migration | tools/migration/down-script | tools-down-script-migration.handler.ts | backend/src/@app/tools/migration/application/down-script/ | readOnly |
| 43 | tools/migration | tools/migration/run-scripts | tools-run-scripts-migration.handler.ts | backend/src/@app/tools/migration/application/run-scripts/ | readOnly |
| 44 | tools/procedure | tools/procedure/up-script | tools-up-script-procedure.handler.ts | backend/src/@app/tools/procedure/application/up-script/ | readOnly |
| 45 | tools/procedure | tools/procedure/down-script | tools-down-script-procedure.handler.ts | backend/src/@app/tools/procedure/application/down-script/ | readOnly |
| 46 | tools/procedure | tools/procedure/check-script | tools-check-script-procedure.handler.ts | backend/src/@app/tools/procedure/application/check-script/ | readOnly |
| 47 | tools/procedure | tools/procedure/run-scripts | tools-run-scripts-procedure.handler.ts | backend/src/@app/tools/procedure/application/run-scripts/ | readOnly |
| 48 | tools/webhook | tools/webhook/digest | tools-digest-webhook.handler.ts | no | — |

Regeneration command per module: `catalyst generate back module --name=<bc>/<mod> --force`. The 16
rows marked "no" have nothing to regenerate today — the module has no handler on disk to carry the
decorator until someone runs a first generate for it.

Follow-up task: `T-120` (filled by task 5.2, milestone `m-12`).

### D5 — The documentation edit lands in both mirrors, and regenerates no skill registry

`backend/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md` and
`packages/cli/src/templates/backend/application/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md`
are byte-identical (verified with `diff -q` in this session) and must stay so: the second is what a
scaffolded project receives. The edit adds a row to the "defaults the CLI chooses" table and a short
section stating what the decorator does, what it does NOT do (it validates by name coincidence, it
does not understand the custom verb), and the three developer edits of D2.

No `SKILL.md` is created, renamed or deleted, so the `catalyst-update-skill-registry` sync rule does
NOT fire and `.claude/skills/REGISTRY.md` is not regenerated. Stating this explicitly so nobody adds
the ceremony.

### D6 — Test strategy and runners

Hand-written code in this change: two test files and one `.eta` emission. TDD applies to both tests
(red → green → refactor): the render test fails against the current template, and the backend
contract spec fails if the decorator's rejection is not what doc-7 measured.

- Template render test: `pnpm cli:test`. Requires `pnpm --dir packages/cli install` once per
  worktree (`packages/cli` is deliberately outside workspace membership).
- Backend contract spec: `pnpm --filter aurora-back test src/@app/business-partner-portal/supplier-document`.
  Requires a root `pnpm install` AND `pnpm core:build` — `packages/core-back/dist` does not exist in
  a fresh worktree, and the backend compiles against that dist.

The `.eta` emission itself is generator output and is tested at the template level, never over the
regenerable file — which is exactly the objective exemption the root `CLAUDE.md` states.

### D7 — Eta whitespace discipline

Per `packages/cli/.claude/skills/eta-templating/SKILL.md`: the conditional import pushes go inside
the existing `<%_ ... _%>` setup block (Rule 1 and Rule 3), and any new control-only line uses
`<% ... -%>` (Rule 2). The guiding comment and the decorator are OUTPUT lines, so they carry no trim
tags. The comment is emitted as plain `//` text in the output portion, which Eta treats as literal
text — Rule 4b (no quotes in `//` comments) applies to the template's JS blocks, not here; even so,
the comment's backtick-quoted identifiers must be checked against Rule 4c, which forbids a backtick
in output that lands inside a host template literal. A backend handler is not a host template
literal, so the backticks in the comment are safe.

### D8 — Relation to T-118 and the harness catalog

T-118 (doc-7 option C) would remove sanitization from the handler layer and put it in the write
service, which would retire this emission. doc-7 section 10 fixes the order on purpose: if T-118
landed first, this template would emit a decorator T-118 removes. No harness rule is derogated by
either; the applicable rules and the COMPLY declaration are in `proposal.md` — Harness rules
applicable.

## Risks / Trade-offs

- **A regenerated module starts rejecting a value a caller sends today.** → That is the point of the
  change, not a side effect. It is contained because nothing is regenerated here: regeneration
  becomes a deliberate act per module, carrying the inventory of D4 as its checklist.
- **A `readOnly` field name colliding with a custom payload key breaks a regenerated handler.** →
  Measured: 43 `readOnly: true` declarations in `blueprint/`, and the pipeline rejects a present
  `readOnly` key regardless of operation. The D4 inventory flags every module in that intersection
  so the regeneration is reviewed, not mechanical.
- **`operation: 'update'` is wrong for a create-shaped custom API.** → Behaviourally inert today
  (zero `createOnly: true` in `blueprint/`). It activates only when someone declares one on an
  aggregate whose custom API inserts rows; the guiding comment names the one-word edit, and D1
  records the YAML field as the answer if it ever becomes a real incident.
- **A handler whose `payload` is not argument 0 gets its `account` sanitized on regeneration.** →
  One known case (D2). The comment names it; no defensive emission, per the golden rule.
- **Generated handler specs of a regenerated module may start failing.** → `@ApplySchema` fires
  inside a NestJS `TestingModule` (documented in `catalyst-backend-testing`), so a spec whose fixture
  payload carries an illegal value would now throw before reaching the service mock. This surfaces
  at regeneration time, per module, and is part of the D4 checklist.
- **The evidence stops short of an HTTP 400.** → Stated plainly in the delta spec's evidence
  boundary. Closing it would require regenerating a module and booting the app, which D4 and the
  Non-Goals exclude.

## Migration Plan

None. The change alters no runtime code and no data. Rollback is reverting the template commit;
already-generated files are unaffected either way. Adoption happens per module, the next time each
one is regenerated.
