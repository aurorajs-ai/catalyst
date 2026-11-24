## Context

See `proposal.md` — Why. Three facts shape the approach; each was re-measured on this branch.

1. **`@ApplySchema` runs before the handler body.** `sanitize.decorator.ts:56-63` calls `sanitizeRecord(payload, schema, meta?.timezone)` and only then `originalMethod.apply(this, args)`. Any defence written inside `main()` is downstream of every rule the field schema arms.
2. **`sanitizeRecord` only touches keys that are present, and a `readonly` key is an error, not a discard.** `sanitize-record.function.ts:48` skips absent keys; `:86-88` pushes `buildReadonlyFieldRejectedMessage(fieldPath)` into the error sink for a `readonly` field, BEFORE the type-handler lookup; `:135` throws `BadRequestException(errorSink)` at the root. The array rule that reddened `main` (`array.type-handler.ts:50-53`, T-29 / `b74abed68`) is unconditional and therefore never reached once the readonly branch fires first.
3. **The write path already has a generated seam for exactly this case.** `packages/cli/src/generator/domain/property-mappers.ts:700` maps YAML `readonly` onto the field-schema entry; `isAllowProperty` (`:439-477`) drops readonly properties from the create/update inputs and DTOs; and `readonly-payload-types.ts:87-99` emits `<Bc>Create<Module>Payload`, `<Bc>Update<Module>ByIdPayload`, `<Bc>Update<Modules>Payload` — the public input intersected with the readonly properties as optional members. That machinery landed with the archived change `2026-08-20-non-editable-field-codegen` (decisions D4, D5, D7, D8, D13, D14, D15, D16) and is consumed here unchanged.

Constraint from the task: no assertion that passes today in `iam-update-account-by-id.handler.spec.ts` may be weakened or deleted (AC #1), and the suite must end fully green — 2233/2233 was the pre-change baseline, and the measured result after the 8 tests this change adds is 2241/2241.

## Goals / Non-Goals

**Goals:**

- One enforcement point for the three derived columns, covering create, update-by-id and bulk update identically — the bulk handler has no defence at all today.
- Express the intent in `blueprint/iam/account.aurora.yaml` so the next regeneration reproduces it instead of fighting it.
- Keep the server-side recompute writing the three columns in the SAME write, with no second UPDATE and no second audit entry.

**Non-Goals:**

- Changing `packages/cli/` or the generation contract. Solution mode; the generator already emits everything this change needs (HR-MODES-001).
- Changing `packages/core-back/`. The task listed `type-handlers/` as a file to touch; the measurement says otherwise — neither `sanitizeRecord` nor `ArrayTypeHandler` needs a line. `pnpm --filter core-back test` is run as a regression check and is expected to be untouched, which is itself evidence for AC #4.
- Harmonising `hub/app`. `BR-HUB-APP-013` documents the opposite resolution (silent strip of `code`/`applicationId`) for a different aggregate; widening to it is scope creep and is recorded in the proposal instead.
- Implementing `IamUpdateMeAccountHandler`. It is a generated `// TODO: implement business logic` stub with no `@ApplySchema` and no persistence (`iam-update-me-account.handler.ts:15-21`), so it neither breaks nor needs the defence. Its GraphQL document reuses `IamUpdateAccountByIdInput` (`frontend/.../account.graphql.ts:277-286`), so it inherits the narrowed input for free.

## Decisions

### D1: `readonly: true` in the YAML, not a strip moved earlier in the handler

The behaviour chosen for a client-supplied derived column is **rejection**, declared once in `blueprint/iam/account.aurora.yaml` on the three properties, and enforced by the generated field schema.

Rejected alternatives — the task named three, and each is rejected on its own ground:

- **A — split `main()` into an undecorated public method plus a decorated internal one**, so the strip runs before `@ApplySchema`. It preserves today's silent contract, but it is a hand-made pattern inside a file carrying `@aurora-catalyst-generated`; it must be copy-pasted into the bulk handler (and into every future write operation on the aggregate); and it fights the next regeneration, producing an `.origin` pair forever. It also leaves the three columns in the public DTO and GraphQL input, so the contract still advertises them as writable.
- **B — accept the 400 and only rewrite the spec.** It turns main green with the smallest diff and is genuinely tempting. It is rejected because it fixes the symptom on ONE of three write paths: the columns stay in the public write surface, and `iam-update-accounts.handler.ts` keeps persisting a client-supplied `dPermissions` verbatim — the privilege-escalation path the incident comment warns about, in the handler that has no comment.
- **C — a new field-schema state, "present for output typing, stripped on input without error".** This is a new CATEGORY in the generation contract and therefore hits the Architectural Artifact Gate. It is rejected on the anti-proliferation test: `readonly` already expresses "not client-writable", the generator already emits the internal payload type for exactly the "server still writes it" case, and `readonly-property-semantics` already fixed the silent-vs-loud question (D14 of that change: a silent discard is indistinguishable from a bug, and it would leave REST permissive while GraphQL is strict).

**What each design grants a caller probing whether the column exists** (AC #2). The GraphQL SDL is introspectable, so the existence of `dApplicationCodes`, `dPermissions` and `dTenants` on `IamAccount` is already public information today — that is not something any of these designs can take back. What differs is the WRITE surface: today the columns appear in three input types, which tells a prober they are writable (and on the bulk path, they are). After D they are absent from every input type, so the probe learns strictly less than it does today, and the `400` on REST only repeats what the SDL already published. Silence (A and C) tells the caller nothing extra but also hides a client bug behind a successful response; a `400` (B and D) names the mistake. The net exposure of D is LOWER than the status quo, not higher.

### D2: the handlers adopt the internal payload type; the services follow the generator

The archived change decided "the SERVICES change, not the handlers" (D8) because there the recompute lived in downstream cascades that called services directly. `iam/account` is the other shape: the recompute lives INSIDE the handler, after sanitize (`iam-update-account-by-id.handler.ts:122-201`, `iam-create-account.handler.ts:113-157`). So here the handler's own enriched payload object must be typed with the internal type:

```
payload: IamUpdateAccountByIdInput      ← public input, sanitized, three keys impossible
   │
   ▼ recompute (clientId / roleIds / tenantIds)
enrichedPayload: IamUpdateAccountByIdPayload   ← public input ∩ { dApplicationCodes?, dPermissions?, dTenants? }
   │
   ▼ Obj.diffAtomic(enrichedPayload, existing)     ← HR-PERSISTENCE-001, unchanged
updateByIdService.main(…)
```

This does not widen the public surface: the handler's PARAMETER keeps the public input type, which is what the resolver and the controller hand it. Only the local object it builds is wider. Rejected: casting with `as` at the three assignment sites — a cast is not a contract and it is the spirit of HR-ACL-001; and re-adding an "internal" GraphQL input, which would put the columns back on the public surface.

The hand-written destructure at `iam-update-account-by-id.handler.ts:186-190` is DELETED, not moved: with the keys gone from the input type there is nothing to strip, and keeping dead defensive code that can no longer fire is the kind of comment that rots into a lie.

### D3: `readonly: true` + `nullable: false` is safe here — verified, not assumed

`catalyst-schema` warns that `readonly: true` on a `nullable: false` property with no `defaultValue`, trigger or procedure makes every INSERT fail, because no client can supply the value and nothing else will. All three columns are `nullable: false` (`blueprint/iam/account.aurora.yaml:100,107,113`) and none has a default. The warning does not bite because a fourth mechanism fills them: `iam-create-account.handler.ts:155-157` sets all three from computed values in the same object it hands to the service, and the two direct service callers (`iam-bootstrap.seeder.ts:218-220`, `business-partner-portal-iam-provisioning.service.ts` via the provisioner) supply their own. The internal `IamCreateAccountPayload` is what keeps that legal after the properties leave `IamCreateAccountInput`. This is a precondition to verify during apply, not a claim to carry on faith: a create that ends with a NOT NULL violation means D3 is wrong and the change stops.

### D4: the BPP provisioning placeholders go away, and the compiler finds them

`business-partner-portal-iam-provisioning.service.ts:534-539` sends `dApplicationCodes: []`, `dPermissions: {}`, `dTenants: []` with a comment explaining they exist only because "the input type requires them non-nullable". That payload travels through `IIamAccountProvisioner.provision`, whose port types it as `IamCreateAccountInput` and whose adapter calls `IamCreateAccountHandler` — i.e. it DOES cross `@ApplySchema`, unlike the seeder and the account-loader adapter. Left in place, BPP contact provisioning would start returning `400`. Removing the three keys is mandatory, and it is compiler-visible the moment they leave `IamCreateAccountInput`, so it cannot be forgotten silently. The port and the adapter keep their shape (HR-BRIDGES-001, HR-BARRELS-002 COMPLY).

### D5: `BR-IAM-ACCOUNT-001` is why no service may ever be decorated

The per-token-issuance recompute persists `dPermissions` through `IamUpdateAccountByIdService` (`iam-account-loader.adapter.ts:79-83`), and no `*.service.ts` carries `@ApplySchema` or `@Sanitize`. That is the mechanism the archived D16 verified and turned into a normative requirement, and this change restates it in the delta spec so that a future "let's make it consistent" refactor cannot turn every login into a `400`. Fail-soft makes the failure mode worse than a crash: the adapter would swallow the `BadRequestException`, log it, and silently serve a stale permission snapshot forever.

### D6: test strategy and runners

TDD applies to the hand-written code (Complex tier, no opt-out). CLI-generated files carrying `@aurora-catalyst-generated` are EXEMPT — the regeneration is mechanical and the next `catalyst generate` owns those files; logic that belongs to the generator would be tested at the `.eta` level in Framework mode, which this change does not enter.

| Scope | Runner |
| --- | --- |
| The two account update handlers and the create handler | `pnpm --filter aurora-back test -- --testPathPatterns 'src/@app/iam/account'` |
| Bridge + BPP + seeder fixtures that carry the three keys in a write payload | `pnpm --filter aurora-back test -- --testPathPatterns 'iam-account-provisioner\|business-partner-portal-iam-provisioning\|iam-bootstrap'` |
| Whole backend suite, the AC #1 and AC #4 evidence | `pnpm --filter aurora-back test` → 2233/2233 baseline, 2241/2241 with the 8 tests this change adds |
| `core-back` regression — nothing changes there, and that is the point | `pnpm --filter core-back test` |
| Frontend form | `pnpm --filter aurora-front test -- account-form` (the existing `account-form.component.spec.ts` does not reference the three columns; it must stay green after they leave the model) |

Test-quality bar for the rewritten tests: each must FAIL if the behaviour is reverted. `@ApplySchema` fires inside a `TestingModule` (`catalyst-backend-testing`), so `await expect(handler.main(payloadWithDTenants, caller)).rejects.toThrow(BadRequestException)` is a real assertion against the real decorator, not a mock. Each rejection test also asserts that the write service was NOT called — a test that only asserts the throw would still pass if the handler threw after persisting.

### D7: regeneration is the risky step, and it is sequenced as one

`iam/account` is a heavily customised module, so the regeneration is run with `--force` (without it every diverged file is skipped with `[INFO] <file> exist` and the YAML change propagates nowhere) and every resulting `.origin` is reconciled ONE FILE AT A TIME, hunk by hunk, relevance before authorship. `catalyst origin accept` over a directory is forbidden and blocked by the PostToolUse hook. Before any regeneration, `pnpm cli:build` — the global `catalyst` binary is a symlink to `packages/cli/dist/`, and a stale `dist/` silently reverts generator features. The three BC-scope files with no per-module lock (`backend/src/@app/iam/iam.seed.ts`, `frontend/.../apps/iam/iam.navigation.ts`, `frontend/.../apps/iam/iam-icons.providers.ts`) produce NO `.origin` and no warning: they are inspected in `git status` and reverted unless a hunk provably belongs to this change. Duplicate permission entries in the seed kill the backend at boot.

**Follow-up (deferred, no task):** `iam-account.payload-types.ts`'s JSDoc was hand-corrected during the judgment-day fix round to state that handlers ALSO type with the internal payload, not only services — true for `iam/account`, where the recompute lives inside the handler (see D2). The file carries `@aurora-catalyst-generated`; the next `catalyst generate back module --name=iam/account --force` reverts the comment to the generator's original wording, which is wrong for any module shaped like this one. The correct fix belongs to the generator template that emits this JSDoc (`readonly-payload-types.ts`, Framework mode), not to this change — recorded here so the drift is not mistaken for a regression when it reappears.

## Risks / Trade-offs

- **A REST integrator currently sending one of the three keys starts getting `400`** → Accepted and declared BREAKING in the proposal. It is the same trade-off `readonly-property-semantics` already accepted project-wide, and on the bulk path the previous behaviour was not "ignored" but "persisted", which is worse than an error.
- **The regeneration drags unrelated template drift into the diff** → Reconcile per hunk with relevance as the first question; reject drift rather than adopt it as a rider. Re-read the diff against HEAD after any file where the template restructured heavily.
- **The three BC-scope files are rewritten from a partial view with no `.origin`** → Explicit revert-unless-proven step in `tasks.md`, plus the duplicate-permission check scoped to the `permissions` array of `iam.seed.ts`.
- **`readonly` + `nullable: false` could break INSERTs if D3's premise is wrong** → A create-path test and the full suite are the gate; a NOT NULL violation stops the change rather than being patched around with a column default.
- **The frontend model edit and the SDL land at different moments** → Both are in the same change and the same PR; the frontend regeneration of `aurora.types.ts` is sequenced immediately after the backend SDL so the repo is never committed in the intermediate state where the form still sends a field the schema rejects.
- **`IamUpdateMeAccountHandler` is a stub today; whoever implements it could reintroduce the hole** → It reuses `IamUpdateAccountByIdInput`, which no longer carries the three keys, so the narrowed contract is inherited rather than re-decided.

## Migration Plan

No data migration and no schema migration: `readonly` changes the write contract and the generated artifacts, never the Drizzle column (`readonly-property-semantics`: "Readonly does not alter read surfaces or the persistence column"). Deployment is a normal release. Rollback is reverting the change and regenerating from the previous YAML; no state is left behind, since nothing was written differently — only rejected earlier.
