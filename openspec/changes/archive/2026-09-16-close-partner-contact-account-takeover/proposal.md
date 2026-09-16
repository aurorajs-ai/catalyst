## Why

A pre-existing vulnerability on the `business-partner-portal` surface is still open. The bulk update of `partner-contact` writes the client payload straight to the repository without passing through the IAM provisioning service, so a caller holding `businessPartnerPortal.partnerContact.update` can point a contact of its own tenant at ANOTHER person's IAM account — an administrator included — and then, with an individual update carrying `password`, reset that account's password.

This defect is live on `main` after `T-82` merged. `T-82` closed the `businessPartnerId` leg of this chain and activated tenant scoping on `partner-contact`'s own reads; neither of the two legs described here was touched.

## What Changes

**Leg 1 — the bulk write path stops accepting provisioning-owned fields.**

- Every BULK write handler of `partner-contact` (update, and any bulk create) rejects a payload carrying `accountId`, `isUser`, `isPrincipal` or `tenantId`, the same way it already rejects `businessPartnerId`. The rejection is wholesale: one offending item rejects the whole payload.
- Rationale for rejecting rather than silently ignoring: the bulk path has no single "previous contact" to resolve an account against, so it cannot run the `isUser` lifecycle (BR-BPP-003) nor the principal-uniqueness guard (BR-BPP-004). Accepting these fields there would require duplicating the whole provisioning flow per item. `BR-BPP-005`'s case table already established this exact precedent for `businessPartnerId` on the bulk path.

**Leg 2 — the account provisioner verifies provenance before it synchronises.**

- Before any `syncAccount` call, the provisioning path verifies that the target account was provisioned by THIS portal (its `clientId` matches the portal's OAuth client) and belongs to the contact's tenant. A mismatch is rejected, not skipped.
- This closes the asymmetry the codebase already carries: `deprovisionContactAccount` loads the account and compares `clientId` before deprovisioning; nothing equivalent runs before synchronising. The guard reuses that exact pattern and the ports already injected into the service.
- Rejecting (rather than skipping, as the deprovision path does) is deliberate: on the deprovision path a foreign account means "nothing of ours to remove", which is safe; on the sync path it means the stored `accountId` was poisoned, which must surface as an error.

**Out of scope — tenant scoping of eager-loaded relations.** `business-partner` is a catalogue shared across the whole holding (`hasTenant: false` by design); its `tenantId` is the 1:1 key to the `IamTenant` the partner extends, not a scoping column. Back-office employees read every partner and, through the `contacts` relation, their contacts; filtering by company is a UI choice, not a security boundary. The supplier portal reaches its data ONLY through the dedicated `-tenant` endpoints, which scope by tenant, and the portal contact role holds permissions only on those endpoints. Reading contacts through `relations` on the standard endpoints is therefore intended behaviour, not a leak — the YAML declares, the framework never infers (root `CLAUDE.md`, Philosophy).

## Capabilities

### New Capabilities

None. The affected behaviour belongs to a capability that already exists.

### Modified Capabilities

- `business-partner-portal-iam-provisioning`: two new requirements — bulk writes reject provisioning-owned properties, and account synchronisation verifies the target account's provenance before writing to it.

## Business rules affected

- `BR-BPP-003` — **mantiene**. The rule already states that the service OWNS `accountId` and ignores the client's value. This change does not alter the rule; it closes the path on which the rule was never enforced (bulk write) and adds the provenance check that makes "owns" true for an `accountId` already stored in the database.
- `BR-BPP-004` — **mantiene**. Principal uniqueness is unchanged. The bulk path rejects `isPrincipal` precisely because it cannot run this rule per item.
- `BR-BPP-005` — **extiende**. Row 9 of the case table (`update masivo que incluye businessPartnerId → Rechazado de plano (businessPartnerIdBulkNotAllowed)`) is extended: the bulk update path now also rejects `accountId`, `isUser`, `isPrincipal` and `tenantId` — the provisioning-owned properties Leg 1 covers — under a new translation key, `provisioningOwnedPropertyBulkNotAllowed`, which names the offending property. `businessPartnerId`'s own case and translation key are unchanged, so no existing case's result changes; the catalog entry's case table still needs the new row added by hand after archive (`/business-rules:promote` only leaves a reminder for an `extiende` action; it does not edit the rule body).

No contradiction was found, so no resolution is recorded here.

### Nuevas

None. The change enforces existing invariants and adds a capability-level read requirement; it crystallises no new domain invariant.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — **COMPLY**. The change hand-edits files headed `@aurora-catalyst-generated` (the bulk handler). The rule states such files ARE hand-editable and that `.origin` reconciles the edits on the next regeneration.
- `HR-BRIDGES-002` (blocking) — **COMPLY**. The provenance guard stays in `@app/business-partner-portal/shared/services/`, and reads the account through the port already injected there. No cross-BC behaviour is added under `@app/` or `@api/`, and the `@bridges/iam/account/` adapter keeps its current shape.
- `HR-BARRELS-002` (blocking) — **COMPLY**. No adapter is exported from a `@bridges` module barrel; nothing changes in the consumption surface.
- `HR-BARRELS-004` (informational) — **COMPLY**. Every new import resolves through a module barrel.
- `HR-ACL-001` (blocking, content-blocked) — **COMPLY**. No double cast is introduced; the canonical types are imported directly.
- `HR-PERSISTENCE-001` (blocking) — **COMPLY**. The individual update handler keeps `Obj.diffAtomic`; no delta computation changes.
- `HR-FLOWS-001` (blocking) — **COMPLY**. No hand-written protocol flow is added; every touched endpoint is a generated aggregate operation.
- `HR-MODES-001` (informational) — **COMPLY**. Legs 1 and 2 are scoped to the named properties, with no defensive generalisation.

## Impact

**Backend, hand-edited generated files**

- `backend/src/@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.handler.ts` — the rejection list grows.
- Any bulk CREATE handler of `partner-contact` — the same guard, if such a handler is generated.

**Backend, hand-written**

- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts` — the provenance guard.

**Not changed**

- `packages/cli/` and the generation contract.
- `backend/src/@bridges/iam/account/adapters/iam-account-provisioner.adapter.ts`. The provenance check needs the portal's OAuth client id, which is portal configuration; a bridge adapter must not know it.

**Tests**

- New unit tests beside the touched handlers, and a new case in `backend/test/acceptance/business-partner-portal/` for the takeover chain.
