## Why

Two pre-existing vulnerabilities on the `business-partner-portal` surface are still open. First, the bulk update of `partner-contact` writes the client payload straight to the repository without passing through the IAM provisioning service, so a caller holding `businessPartnerPortal.partnerContact.update` can point a contact of its own tenant at ANOTHER person's IAM account — an administrator included — and then, with an individual update carrying `password`, reset that account's password. Second, tenant scoping is applied only to the ROOT table's `where`, so a read of `business-partner` asking for `relations: contacts` returns the contacts of every tenant, with e-mail, phone and `accountId`.

Both defects are live on `main` after `T-82` merged. `T-82` closed the `businessPartnerId` leg of the first chain and activated tenant scoping on `partner-contact`'s own reads; neither of the two legs described here was touched.

## What Changes

**Leg 1 — the bulk write path stops accepting provisioning-owned fields.**

- Every BULK write handler of `partner-contact` (update, and any bulk create) rejects a payload carrying `accountId`, `isUser` or `isPrincipal`, the same way it already rejects `businessPartnerId`. The rejection is wholesale: one offending item rejects the whole payload.
- Rationale for rejecting rather than silently ignoring: the bulk path has no single "previous contact" to resolve an account against, so it cannot run the `isUser` lifecycle (BR-BPP-003) nor the principal-uniqueness guard (BR-BPP-004). Accepting these fields there would require duplicating the whole provisioning flow per item. `BR-BPP-005`'s case table already established this exact precedent for `businessPartnerId` on the bulk path.

**Leg 2 — the account provisioner verifies provenance before it synchronises.**

- Before any `syncAccount` call, the provisioning path verifies that the target account was provisioned by THIS portal (its `clientId` matches the portal's OAuth client) and belongs to the contact's tenant. A mismatch is rejected, not skipped.
- This closes the asymmetry the codebase already carries: `deprovisionContactAccount` loads the account and compares `clientId` before deprovisioning; nothing equivalent runs before synchronising. The guard reuses that exact pattern and the ports already injected into the service.
- Rejecting (rather than skipping, as the deprovision path does) is deliberate: on the deprovision path a foreign account means "nothing of ours to remove", which is safe; on the sync path it means the stored `accountId` was poisoned, which must surface as an error.

**Leg 3 — tenant scoping reaches eager-loaded relations.**

- `@TenantConstraint` gains an OPTIONAL declaration of which relations of the aggregate carry a tenant column, and scopes those relations when — and only when — the caller actually requests them. A relation the caller did not ask for is never injected, so the response shape is unchanged.
- The four reads of `business-partner` gain `@TenantConstraint`, scoping both the root rows and the `contacts` relation. The four reads of `partner-contact` gain the mirror declaration for its `businessPartner` relation.
- **Not done on purpose**: `business-partner.aurora.yaml` stays at `hasTenant: false`. Turning it on would make codegen emit `@TenantPolicy` on the CREATE path with `requireProperty: true`, and a business-partner create payload legitimately carries no `tenantId` — BR-BPP-001 derives it from the child `IamTenant` created in the same transaction. Read-side scoping is therefore applied to the generated transport files by hand, which `HR-CODEGEN-001` explicitly permits.

## Capabilities

### New Capabilities

None. Both affected behaviours belong to capabilities that already exist.

### Modified Capabilities

- `tenant-scope-decorators`: a read that eager-loads a relation whose rows carry a tenant column SHALL scope that relation to the caller's tenant scope. Today the capability constrains the root table only, and its own requirement on caller-supplied filters does not reach the `relations` block.
- `business-partner-portal-iam-provisioning`: two new requirements — bulk writes reject provisioning-owned properties, and account synchronisation verifies the target account's provenance before writing to it.

## Business rules affected

- `BR-BPP-003` — **mantiene**. The rule already states that the service OWNS `accountId` and ignores the client's value. This change does not alter the rule; it closes the path on which the rule was never enforced (bulk write) and adds the provenance check that makes "owns" true for an `accountId` already stored in the database.
- `BR-BPP-004` — **mantiene**. Principal uniqueness is unchanged. The bulk path rejects `isPrincipal` precisely because it cannot run this rule per item.
- `BR-BPP-005` — **mantiene**. The tenant-scope check before a write is unchanged. This change extends the SAME reasoning to the read direction, which the rule does not cover.
- `BR-BPP-001`, `BR-BPP-002` — **mantiene**. `BR-BPP-001` is the reason `business-partner` keeps `hasTenant: false`; see "Leg 3" above.

No contradiction was found, so no resolution is recorded here.

### Nuevas

None. The change enforces existing invariants and adds a capability-level read requirement; it crystallises no new domain invariant.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — **COMPLY**. The change hand-edits files headed `@aurora-catalyst-generated` (the bulk handler, the `business-partner` controllers and resolvers). The rule states such files ARE hand-editable and that `.origin` reconciles the edits on the next regeneration.
- `HR-BRIDGES-002` (blocking) — **COMPLY**. The provenance guard stays in `@app/business-partner-portal/shared/services/`, and reads the account through the port already injected there. No cross-BC behaviour is added under `@app/` or `@api/`, and the `@bridges/iam/account/` adapter keeps its current shape.
- `HR-BARRELS-002` (blocking) — **COMPLY**. No adapter is exported from a `@bridges` module barrel; nothing changes in the consumption surface.
- `HR-BARRELS-004` (informational) — **COMPLY**. Every new import resolves through a module barrel.
- `HR-ACL-001` (blocking, content-blocked) — **COMPLY**. No double cast is introduced; the canonical types are imported directly.
- `HR-PERSISTENCE-001` (blocking) — **COMPLY**. The individual update handler keeps `Obj.diffAtomic`; no delta computation changes.
- `HR-FLOWS-001` (blocking) — **COMPLY**. No hand-written protocol flow is added; every touched endpoint is a generated aggregate operation.
- `HR-MODES-001` (informational) — **COMPLY**. Legs 1 and 2 are scoped to the named properties, with no defensive generalisation. Leg 3 extends an existing framework primitive rather than working around it per handler, which is the direction this rule points to.

`packages/core-back/**` carries NO active harness rule today: none of the catalogue's path globs match it. This is recorded as a measured gap, not resolved here — amending the catalogue is its own architectural decision, not a side effect of this proposal.

## Impact

**Backend, hand-edited generated files**

- `backend/src/@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.handler.ts` — the rejection list grows.
- Any bulk CREATE handler of `partner-contact` — the same guard, if such a handler is generated.
- `backend/src/@api/business-partner-portal/business-partner/controllers/` and `.../resolvers/` — the four reads gain `@CurrentAccount()` and `@TenantConstraint`.
- `backend/src/@app/business-partner-portal/business-partner/application/` — the four read handlers and services gain the account parameter the transport now passes.
- `backend/src/@api/business-partner-portal/partner-contact/controllers/` and `.../resolvers/` — the existing `@TenantConstraint` gains the relation declaration.

**Backend, hand-written**

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts` — the provenance guard.

**Framework package**

- `packages/core-back/src/domain/decorators/tenant-constraint.decorator.ts` — the optional relation declaration. The option is additive, so every current call site keeps its behaviour unchanged.

**Not changed**

- `packages/cli/` and the generation contract. A module whose YAML declares `hasTenant: true` still emits exactly what it emits today; the relation declaration is applied by hand.
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.ts`. The provenance check needs the portal's OAuth client id, which is portal configuration; a bridge adapter must not know it.

**Tests**

- New unit tests beside the touched handlers, and new cases in `backend/test/acceptance/business-partner-portal/` for the takeover chain and the relation read.
