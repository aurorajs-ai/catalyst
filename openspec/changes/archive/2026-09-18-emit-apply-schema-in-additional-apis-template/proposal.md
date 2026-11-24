## Why

Every custom write API is born unvalidated. The `additionalApis` handler template emits a
`main(payload: <Bc>Update<Mod>ByIdInput | <Bc>Update<Mod>ByIdDto)` and emits no `@ApplySchema`;
only the `create`, `update` and `upsert` templates emit it. The client's value reaches Postgres raw
and the type declared in the YAML stops being a contract.

Measured in spike T-111 (`.backlog/docs/doc-7`, sections 3 and 5). Feeding the real `sanitizeRecord`
with the real `BusinessPartnerPortalSupplierDocumentFieldSchema`, five values that the undecorated
path persists today come back as a `BadRequestException`: a date carrying a time on a `date` field,
a `Date` object on that same field, a scale-3 decimal on `decimal[12,2]`, an enum value outside
`enumOptions`, and a four-character string on `char(3)`. The endpoint that accepts them
(`business-partner-portal/supplier-document/upload-files`, an `additionalApis` mutation) is reached
by an external supplier account.

doc-7 section 8 records the owner's decision on 2026-09-17: close the generator cause now (option
A), and leave moving sanitization down to the write service (option C) to its own change, T-118.

## What Changes

- The `additionalApis` handler template emits `@ApplySchema({ schema: <Aggregate>FieldSchema,
  operation: 'update' })` on the MUTATION branch only, above `main()`, together with the two imports
  it needs: `ApplySchema` from the Catalyst core package and `<Aggregate>FieldSchema` from the
  module's `domain` sub-barrel. This mirrors, token for token, what the update-by-id template
  already emits.
- `operation: 'update'` is FIXED, not inferred. It mirrors exactly the payload type the same
  template already emits (`<Bc>Update<Mod>ByIdInput | <Bc>Update<Mod>ByIdDto`). Per the project's
  golden rule, the framework never infers: the YAML declares a path, a resolver type and an HTTP
  method, and nothing in it says whether the custom verb inserts or updates rows.
- A short guiding comment above the decorator tells the developer the three edits that are theirs:
  switch `operation` to `'create'` when the API only ever inserts rows, add `payloadIndex: N` when
  they move `payload` off argument 0, and remove the decorator when the payload stops being
  aggregate-shaped.
- The QUERY branch keeps emitting nothing. It has no payload, so there is nothing to sanitize.
- No `payloadIndex` is emitted. In the mutation branch `payload` is always argument 0, and
  `hasTenant: true` inserts `account` AFTER it. The existing guard
  (`packages/cli/test/codegen/backend/payload-first-auth-arg-order.test.ts`) already asserts that no
  handler emits `payloadIndex` and that the query branch emits no `@ApplySchema`; both assertions
  keep passing unchanged.
- Two tests carry the evidence, in two runners, because neither can produce it alone (see
  `design.md`, D3): a template-render test under `pnpm cli:test`, and a backend contract spec that
  feeds the REAL `@ApplySchema` with the REAL aggregate `FieldSchema` and asserts the rejection.
- The `additionalApis` documentation is updated in both copies of the handler-composer skill
  reference, which are byte-identical mirrors and must stay so.
- **NOT breaking at compile time, breaking at regeneration time.** A module regenerated after this
  change gets a decorator its handler did not carry. A hand-written payload whose keys collide by
  NAME with the aggregate's fields starts being validated; a caller that was sending a value the
  `FieldSchema` rejects starts getting a 400. That is the intended effect of the change, and
  `design.md` D4 records the measured blast radius.

## Architectural Artifact Gate

The gate was traversed with the human owner in the implementing session and consent was given on
**2026-09-18**. This section records the traversal; it does not re-open it.

1. **Reason.** The change alters the generation contract: every `additionalApis` mutation handler
   generated from now on carries a decorator it never carried. The concrete failure it closes is
   doc-7 finding #8/#9, the only `alto` risk of the inventory, with the five measured rejections of
   doc-7 section 5 as evidence.
2. **Conflict with what exists.** Nothing else covers the gap, mechanism by mechanism. The generated
   DTO (`<Bc>Update<Mod>ByIdDto`) carries only `@ApiProperty` (Swagger), no `class-validator`. The
   write service only forwards to the repository, and `DrizzleCatalystRepository` does not validate.
   The GraphQL input type enforces shape, not domain constraints (`maxLength`, `enumOptions`,
   `decimals`, the `date` regex). No harness rule and no business rule states the opposite. The one
   genuine tension is with T-118 (option C), which would REMOVE sanitization from the handler layer;
   doc-7 section 10 fixes the order deliberately — T-117 first, T-118 after, and T-118 retires what
   this change emits if and when it lands.
3. **Impact on the rest of the architecture.** The emitted decorator is the same one the CRUD
   templates already emit, from the same package, with the same import shape — no new dependency, no
   new layer, no change to `packages/core-back/`. What it constrains from now on: the mutation
   scaffold's payload stays at argument 0 unless the developer declares `payloadIndex`, which the
   guiding comment states in the file itself. Cost to remove later: deleting the emission from one
   `.eta` template plus the two tests, which is exactly what T-118 would do.
4. **Documentation for future executions.** `additional-apis-workflow.md` (the reference a developer
   or an agent reads before touching an `additionalApis` handler) gains the decorator row in its
   defaults table and a section stating what the decorator does, what it does NOT do, and the three
   edits that belong to the developer. The edit lands in both mirrored copies.
5. **Consent.** Given explicitly by the human owner on 2026-09-18, for exactly the emission
   described above. No other artifact is created by this change.

## Business rules affected

The four active rules of `business-partner-portal/supplier-document` were reviewed because this
change adds a spec file inside that aggregate's module. All four are `mantiene` — referenced,
untouched. None of them governs field-level type validation; they govern status transitions, the
document-to-invoice cardinality and the private-file/signed-URL policy, and this change alters none
of that behaviour.

- `BR-BPP-SUPPLIER-DOCUMENT-001` — mantiene
- `BR-BPP-SUPPLIER-DOCUMENT-002` — mantiene
- `BR-BPP-SUPPLIER-DOCUMENT-003` — mantiene
- `BR-BPP-SUPPLIER-DOCUMENT-004` — mantiene

No new business rules are declared: the change adds no domain invariant, it makes an existing
declarative contract (the aggregate's `FieldSchema`) run where it did not run.

## Harness rules applicable

No `byPath` pattern in `blueprint/harness-rules-index.json` covers `packages/cli/**`, so the template
and its render test are governed by no rule. The backend contract spec lands under
`backend/src/@app/**`, which the following ACTIVE rules govern:

- `HR-CODEGEN-001` — **COMPLY**. The change edits the template, not the emitted files; already
  generated handlers stay hand-editable and reconcile through `.origin` on the next `--force` regen.
  No shadow module, no parallel structure.
- `HR-PERSISTENCE-001` — **COMPLY**. The change computes no persistence delta; it neither introduces
  nor touches an `Obj.diff` / `Obj.diffAtomic` call.
- `HR-FLOWS-001` — **COMPLY**. No hand-written protocol flow is added; the scaffold keeps its single
  `main()` entry point.
- `HR-ACL-001` — **COMPLY**. No `as unknown as` double cast is introduced; the spec imports the
  aggregate's real `FieldSchema` and the real decorator.
- `HR-BARRELS-002` — **COMPLY**. No `@bridges/` barrel is touched.
- `HR-BARRELS-004` — **COMPLY**. The emitted `FieldSchema` import targets the module's `domain`
  sub-barrel (`@app/<bc>/<mod>/domain`), the same public entry point the update-by-id template
  already uses, never a deep path and never the module's own root barrel.
- `HR-MODES-001` — **COMPLY**. The fix is in the generator (Framework mode), which is precisely what
  this rule prescribes for a defect that would otherwise be worked around handler by handler.

`HR-BRIDGES-002` governs `backend/src/@app/**/domain/**/*.field-schema.ts`; the new spec file is
`*.field-schema.spec.ts` and does not match that pattern, nor does the change edit any field schema.
No rule is VIOLATED and none is DEROGATED.

## Impact

Touched:

- `packages/cli/src/templates/codegen/backend/additional-@app/__module_name__/application/__additional_api_action__/__additional_api_name__.handler.ts.eta`
  — the emission.
- `packages/cli/test/codegen/backend/` — one new render test.
- `backend/src/@app/business-partner-portal/supplier-document/domain/` — one new contract spec.
- `backend/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md` and its
  byte-identical mirror at
  `packages/cli/src/templates/backend/application/.claude/skills/catalyst-handler-composer/references/additional-apis-workflow.md`.

Not touched, deliberately: `packages/core-back/` (the decorator already does what is needed), the
Aurora YAML grammar (no new field), and every already-generated module (nothing is regenerated by
this change — `design.md` D4 records the pending inventory and where it is written down).

Runners: `pnpm cli:test` for the render test, `pnpm --filter aurora-back test <spec>` for the
contract spec. The second needs `packages/core-back/dist` present (`pnpm core:build`) — see
`tasks.md`, task 0.
