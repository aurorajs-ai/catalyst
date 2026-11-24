## Why

`main` has been red since 2026-09-09. On a clean `main` (measured 2026-09-11) `pnpm --filter aurora-back test` reports 2232/2233; the single failure is `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts:181` — *"strips a client-supplied dTenants containing a null entry when tenantIds is not provided (production incident)"*. The dispatcher runs each task's declared test command at close, and for a backend task that command is the whole suite, so **no backend attempt can close while this is red** (T-54 burned its three dispatch attempts against it without ever touching `iam/account`).

The cause is an ORDERING conflict between two deliberate decisions, not a defect in either:

- `iam-update-account-by-id.handler.ts:186-190` destructures `dApplicationCodes` / `dPermissions` / `dTenants` out of the payload. They are derived OUTPUT columns that must never arrive from a client; the in-situ comment records a production data-corruption incident on `dTenants` and a privilege-escalation path through `dPermissions`. The chosen behaviour there is a SILENT strip.
- Commit `b74abed68` (T-29, 2026-09-09) added unconditional rejection of a `null`/`undefined` element inside an array column (`packages/core-back/src/modules/type-handlers/handlers/array.type-handler.ts:50-53`).

`@ApplySchema` runs `sanitizeRecord` BEFORE the handler body (`sanitize.decorator.ts:56-63` calls `sanitizeRecord` and only then `originalMethod.apply`), so the array rule sees `dTenants` first and the handler's strip never executes. Practical consequence: a client turns a previously ignored field into a `400` just by putting a `null` inside it.

The deeper problem the conflict exposes is that **the silent strip is a hand-written defence that only one of the three write paths has**. `iam-update-accounts.handler.ts:40-41` carries the same `@ApplySchema(IamAccountFieldSchema)` and NO strip at all — a bulk update carrying `dPermissions: { all: ['SUDO'] }` reaches the persistence delta verbatim. The three columns are also in the public write surface today: `backend/src/@api/iam/account/dto/iam-update-account-by-id.dto.ts:81,88,95` and `backend/src/@api/iam/account/graphql/iam-account.graphql:102-104,122-124,142-144` (create, update-by-id and bulk-update inputs alike), while `blueprint/iam/account.aurora.yaml:97-115` declares no `readonly`.

## What Changes

**One sentence for the chosen behaviour:** a derived column supplied by a client is REJECTED — it leaves the public write contract entirely (GraphQL inputs and REST DTOs), so GraphQL rejects it at validation and REST rejects it at `sanitizeRecord` with a `400` naming the field; it is never silently discarded.

- **Schema-first.** `blueprint/iam/account.aurora.yaml` declares `readonly: true` on `dApplicationCodes`, `dPermissions` and `dTenants`. That single flag drives every surface (`readonly-property-semantics`): the properties leave the create/update/bulk-update GraphQL inputs and the REST DTOs, the generated `iam-account.field-schema.ts` entries carry `readonly: true`, the read surfaces and the Postgres columns are untouched.
- **Regeneration, not hand edits.** `iam/account` is regenerated for backend and frontend with `catalyst generate … --force`; `.origin` pairs are reconciled hunk by hunk.
- **Internal payload types.** The generator emits `backend/src/@app/iam/account/application/iam-account.payload-types.ts` (`IamCreateAccountPayload`, `IamUpdateAccountByIdPayload`, `IamUpdateAccountsPayload`) — the public input intersected with the readonly properties as optional members. The write SERVICES take these; the server's own computation keeps writing the three columns in the same write.
- **The two account update handlers and the create handler adapt to the internal payload type.** In `iam/account` the recompute lives in the HANDLER (after sanitize), not in a downstream cascade, so the handler's enriched payload — not only the service signature — is typed with the internal type. The hand-written strip in `iam-update-account-by-id.handler.ts:186-190` is deleted: the contract it enforced now lives in the field schema and applies to all three write paths at once, the bulk handler included.
- **BREAKING (REST + GraphQL).** A create/update/bulk-update request carrying `dApplicationCodes`, `dPermissions` or `dTenants` used to succeed (silently ignored on update-by-id, silently PERSISTED on bulk update). It now fails: GraphQL with an unknown-field validation error, REST with `400` naming the field. No internal caller is affected — every server-side writer goes through a service (`iam-bootstrap.seeder.ts:205`, `iam-account-loader.adapter.ts:79` per BR-IAM-ACCOUNT-001), which is undecorated by design.
- **Server-side callers that passed placeholders stop doing so.** `business-partner-portal-iam-provisioning.service.ts:537-539` sends `dApplicationCodes: []`, `dPermissions: {}`, `dTenants: []` through `IIamAccountProvisioner.provision`, whose adapter calls `IamCreateAccountHandler` — i.e. it crosses `@ApplySchema`. Those three placeholder keys are removed (the compiler flags them once they leave `IamCreateAccountInput`).
- **Frontend.** `account-form.component.ts:96-98,563-567` carries the three columns in the form model although no template control uses them, and `use-aggregate-shell.ts:62,79` sends the whole model to the mutation unfiltered — after the SDL change every save would be rejected. The three keys leave the model, and `frontend/src/app/aurora.types.ts:2758-2760,2973-2975,2993-2995` is regenerated from the new SDL.
- **Tests.** The four `strips a client-supplied …` tests in `iam-update-account-by-id.handler.spec.ts:152-190` become "rejects with `BadRequestException` and persists nothing", the null-element case among them; the same coverage is added to `iam-update-accounts.handler.spec.ts`, which has none today. Every other assertion in both files stays untouched — in particular the two `recomputes dApplicationCodes/dPermissions when clientId/roleIds change` tests, which still pass because the recompute happens inside `main()`, AFTER sanitize, on the internal payload type.

## Capabilities

### New Capabilities

None. The change applies an existing generator capability (`readonly-property-semantics`) to an aggregate that did not use it, and tightens requirements that already exist.

### Modified Capabilities

- `iam-account-create-orchestration`: three requirements state that an incoming value in `payload.dApplicationCodes` / `payload.dPermissions` MUST be *ignored* and that untouched derived fields are simply absent from the payload handed to the service. The behaviour becomes rejection, and it extends to `dTenants` and to the bulk-update handler.

## Business rules affected

- `BR-IAM-ACCOUNT-001` — **mantiene**, and load-bearing. The per-token-issuance recompute writes `dPermissions` through `IamUpdateAccountByIdService` (`iam-account-loader.adapter.ts:79-83`), a SERVICE, and no `*.service.ts` carries `@ApplySchema` — the runtime rejection cannot fire on that path (`readonly-property-semantics`: "Runtime enforcement never fires for server-side service calls"). The rule keeps working unchanged, and it is the concrete reason the internal payload type must exist and no one may ever decorate a service with `@ApplySchema`/`@Sanitize`.
- `BR-IAM-ACCOUNT-002` — **mantiene**. Account-type immutability is enforced in the two update handlers this change touches; neither the guard nor its tests change semantics.
- `BR-HUB-APP-013` — **mantiene**, recorded because it is the sibling pattern and this change deliberately does NOT alter it. It documents the OPPOSITE resolution for `hub/app`: `code` and `applicationId` are removed from the update payload by a silent handler strip. `hub/app` is a different aggregate with a different failure history (no production corruption incident, no privilege-escalation surface), and widening this change to it would be scope creep. The divergence is now visible in the catalog for a future decision instead of being implicit.
- `BR-BPP-003` — **mantiene**. The BPP contact→account lifecycle is untouched; only the three placeholder keys leave the provisioning payload.

### Nuevas

- en `iam/account` — Las columnas derivadas `dApplicationCodes`, `dPermissions` y `dTenants` son de solo lectura para cualquier cliente: se excluyen del contrato público de escritura y un intento de escribirlas se rechaza con `400`, nunca se descarta en silencio.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — **COMPLY**. The intent is expressed in `blueprint/iam/account.aurora.yaml` and propagated by `catalyst generate … --force`; every `.origin` pair is reconciled hunk by hunk (never `origin accept` over a directory), and the three BC-scope files with no lock (`iam.seed.ts`, `iam.navigation.ts`, `iam-icons.providers.ts`) are reverted unless a hunk provably belongs to this change.
- `HR-PERSISTENCE-001` (blocking) — **COMPLY**. `iam-update-account-by-id.handler.ts:209` keeps computing its delta with `Obj.diffAtomic`; only the type of the object handed to it changes.
- `HR-MODES-001` (informational) — **COMPLY**. Solution mode: no change to `packages/cli/` or to the generation contract. `readonly-payload-types.ts` and the `readonly` mapping in `property-mappers.ts:700` already exist and are consumed as-is.
- `HR-BARRELS-002` (blocking) — **COMPLY**. No `@bridges` barrel surface changes; the provisioner port and its adapter keep their current shape.
- `HR-BARRELS-004` (informational) — **COMPLY**. The generated `iam-account.payload-types.ts` is re-exported type-only from the module barrel, which is where cross-module consumers name it.
- `HR-ACL-001` (blocking) — **COMPLY**. No `as unknown as`. The widened write type is the generated intersection type from `@api/graphql`, not a cast.
- `HR-FLOWS-001` (blocking) — **COMPLY**. No hand-written protocol flow is involved.

## Impact

- **Schema**: `blueprint/iam/account.aurora.yaml` (three `readonly: true` flags).
- **Backend, regenerated**: `@app/iam/account/domain/iam-account.field-schema.ts`, `@app/iam/account/application/iam-account.payload-types.ts` (new), the four write services, `@api/iam/account/dto/*.dto.ts`, `@api/iam/account/graphql/iam-account.graphql`, `@api/graphql.ts`.
- **Backend, hand-written**: `iam-create-account.handler.ts`, `iam-update-account-by-id.handler.ts`, `iam-update-accounts.handler.ts`, `business-partner-portal-iam-provisioning.service.ts`, and the specs of those handlers plus `iam-account-provisioner.adapter.spec.ts` / `business-partner-portal-iam-provisioning.service.spec.ts` / `iam-bootstrap.seeder.spec.ts` where fixtures carry the three keys in a write payload.
- **Frontend**: `account-form.component.ts` (model), `frontend/src/app/aurora.types.ts` (codegen from the SDL).
- **Database**: none. `readonly` does not touch the Drizzle column; no migration.
- **API consumers**: BREAKING as described above. The columns remain fully readable on every read surface.
- **Security gate**: the diff touches `iam/` and the input-sanitization path of a route whose own comment records a production data-corruption incident, so `/security-review` runs in fresh context before the tier gate.
