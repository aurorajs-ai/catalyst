## Context

See `proposal.md` — Why. The measurements below were taken on this branch and they are what the decisions rest on.

- `@ApplySchema` always runs `sanitizeRecord` before the handler body. `sanitizeRecord` REJECTS a `readOnly` property with a `BadRequest` as soon as the KEY is present, with no dependence on the operation.
- The bulk update handler carries `@ApplySchema` with the same field schema as the individual one, and calls the update service, which writes straight to the repository. It never touches the provisioning service.
- No property of the `partner-contact` field schema carries `readOnly` today.
- The provisioning service writes `payload.accountId` INSIDE the already-decorated handler body, and the `create`/`update-by-id` services carry no decorator at all, so that write never re-enters `sanitizeRecord`.
- `deprovisionContactAccount` loads the account through the `IAccountLoader` port and compares its OAuth client before acting. Nothing equivalent runs before `syncAccount`.
- `@TenantConstraint` writes only to `args[constraintIndex].where`. It contains no reference to `relations` on any code path.
- The Query DSL already carries a per-relation `where`, and the Drizzle translation already emits it. The mechanism exists; the tenant predicate simply never reaches it.
- `business-partner` is `hasTenant: false` and none of its four reads carries a tenant decorator. `partner-contact` is `hasTenant: true` and all four of its reads do.
- Both tables have a scalar, non-nullable `tenant_id`, and neither has a foreign key on it, so a test can seed a cross-tenant row directly.
- One bidirectional edge reaches `partnerContact`: `contacts` from `business-partner` and `businessPartner` back. No other bounded context declares one.

## Goals / Non-Goals

**Goals:**

- Close both legs of the takeover chain, and close the relation read leak, with a mechanism that a future module can reuse by declaration.
- Keep every change inside the boundary the current development mode allows: consume and extend what exists, never change the generator.
- Leave every existing call site of the touched framework primitive behaving exactly as it does today.

**Non-Goals:**

- Changing `packages/cli/` or the generation contract. A module declaring `hasTenant: true` will keep emitting what it emits today.
- Making `business-partner` a fully tenant-scoped module on the WRITE side. See D6.
- Scoping relations nested more than one level below the root. See "Risks".
- Covering internal callers that bypass the transport layer. The capability already says the boundary is the transport layer.

## Decisions

### D1 — The bulk path REJECTS the three properties; it does not mark them `readOnly`

`readOnly` was the obvious first candidate and the measurements rule it out for two of the three properties.

- `accountId` COULD be `readOnly`: the provisioning service's own write happens inside the handler body and never crosses the gate again.
- `isUser` CANNOT. It is the signal a client MUST send to request or revoke portal access, and it travels in the very payload the gate inspects first. `readOnly` rejects a key merely for being present, so it would reject the legitimate flow.
- `isPrincipal` CANNOT. It is an ordinary client-editable business property (BR-BPP-004) that the provisioning service never writes.

A remedy that closes one property and breaks two features is not a remedy. Rejecting on the bulk path closes all three uniformly, and it is the pattern this very handler already uses for `businessPartnerId` (BR-BPP-005's case table). Extending an existing guard list beats introducing a second, differently-shaped mechanism beside it.

**Alternative considered and rejected**: mark `accountId` `readOnly` AND reject the other two. This mixes two mechanisms for one rule, and it pulls in the whole compile-time half of the `readonly-property-semantics` capability — the property leaves the public write inputs and the service needs the widened internal payload type, which is generator territory. The cost is real and the benefit is nil: rejection already covers `accountId` on the bulk path, and on the individual path the provisioning service overwrites the client's `accountId` on every branch.

**Scope note**: the guard applies to EVERY bulk write handler of `partner-contact`, not just the update. The apply phase must enumerate them; a bulk create writing `accountId` straight to the repository is the same hole under another name.

### D2 — The provenance guard lives in the provisioning service, not in the bridge adapter

The verification needs the portal's OAuth client id, which is portal configuration read through the key-value port. `@bridges/iam/account/` is the supplier side of a cross-BC port; teaching it a configuration key that belongs to the consumer would invert the dependency and break `HR-BRIDGES-002`.

The service is also where the precedent already lives: `deprovisionContactAccount` performs exactly this check, with the same ports, already injected. The guard is a sibling private method, called before every path that reaches `syncAccount`.

**Which tenant the guard compares, refined during implementation.** The account's DIRECT tenant membership is compared against the contact's PERSISTED tenant, not against the effective tenant the payload would move it to. Two reasons. Comparing against the effective tenant would reject every legitimate re-parent, because moving the account to the new tenant is exactly what the synchronisation does. And comparing against the account's EXPANDED tenant set would let an account whose direct tenant is an ancestor — an administrator's — pass as though it belonged to the contact's own tenant.

**Alternative considered and rejected**: widen the `syncAccount` port signature to accept the expected OAuth client and tenant. This moves the decision to the caller anyway, adds two parameters to a cross-BC contract, and leaves the adapter trusting values the caller computed — the same trust the current defect is made of.

### D3 — A provenance mismatch REJECTS; it does not skip

The deprovision path SKIPS a foreign account, and that is correct there: a foreign account means there is nothing of the portal's to remove. On the synchronise path the meaning is the opposite. A foreign account means the stored `accountId` is not trustworthy, which is the signature of the attack this change closes. Silently skipping would return a success the caller could not distinguish from a real synchronisation, and would leave the poisoned row in place unreported.

### D4 — Extend `@TenantConstraint` with an OPTIONAL relation declaration

Three options were on the table.

1. **Post-filter the loaded rows in the handler.** Rejected. It reads the foreign rows before discarding them, which leaks through counts and aggregations and depends on every handler remembering to do it.
2. **A second, relation-only decorator.** Rejected. An endpoint would then declare its tenant scoping in two places, and a reader would have to know both exist to know what an endpoint scopes. It also duplicates the predicate-building logic that already exists.
3. **An optional option on the existing decorator.** Chosen. It states WHAT the endpoint scopes in one declaration, it reuses the predicate shapes the decorator already builds (scalar, multi-valued, NULL-is-global, fail-closed), and it is additive: an endpoint that declares no relation behaves exactly as today. This is the direction `HR-MODES-001` points to — a recurring gap belongs upstream in the primitive, not worked around per handler.

The option is a declaration of which relations carry a tenant column and under which property. It is NOT a request to load them.

### D5 — The relation predicate is combined by hand, never through the deep merge

The query statement and the constraint are combined downstream with a deep merge that combines ARRAYS BY INDEX. The root predicate already avoids that trap by building its conjunction by hand, and the relation predicate must avoid it for the same reason: a caller-supplied `and`/`or` array inside a relation's filter would otherwise be merged element by element with the server's, producing a predicate neither side wrote.

The decorator therefore reads the caller's effective relation node and writes back a conjunction it built itself, exactly as it does for the root `where`. This is also why the decorator needs to see the query statement and not only the constraint: the caller normally declares its relations in the query statement, and a predicate written only into the constraint would depend on the merge to arrive.

### D6 — `business-partner` gets read-side scoping by hand; its YAML stays `hasTenant: false`

Turning `hasTenant: true` on would make codegen emit the write-side tenant policy on the CREATE path, requiring the payload to carry `tenantId`. A business-partner create payload legitimately carries none: BR-BPP-001 creates the child `IamTenant` in the same transaction and derives `partner.tenantId` from it. Flipping the flag would therefore break partner creation to fix a read leak.

The four read endpoints get the caller account and the tenant declaration applied by hand to the generated transport files. `HR-CODEGEN-001` states such files are hand-editable and that the `.origin` three-way merge reconciles the edits on the next regeneration.

Scoping the ROOT rows of `business-partner`, and not only the `contacts` relation, is deliberate. The same leak reads foreign partners directly today; scoping the child while leaving the parent open would be incoherent. Administrators are unaffected because the tenant scope is the EXPANDED set derived at token issuance, so a caller on the portal's parent tenant carries every child tenant in its scope — which is exactly why `partner-contact`'s own scoping could be activated.

The mirror declaration is added to `partner-contact`'s existing reads for the `businessPartner` edge. Today no leak flows that way, because a contact's tenant follows its parent partner's. Leaving the one remaining edge of the graph undeclared would be a hole waiting for the next rule change.

### D7 — A declared relation is scoped only when the caller requested it

Injecting a declared relation the caller did not ask for would eager-load data and change the response shape of endpoints nobody asked to change. The decorator therefore inspects what the caller requested and scopes the intersection.

### D8 — Test strategy and runner

Runner: `pnpm --filter aurora-back test` — the task's declared command. Scope each run to the file under test while iterating.

Test-first, per tier. Each leg gets a test that FAILS before the fix and passes after it:

- **Unit, beside the handler** — the bulk handler rejects each of the three properties, and still accepts an ordinary payload. This is the existing shape of `business-partner-portal-update-partner-contacts.handler.spec.ts`.
- **Unit, beside the provisioning service** — the provenance guard rejects a foreign OAuth client and a foreign tenant, and lets a legitimate synchronisation through.
- **Unit, on the framework primitive** — the relation declaration produces the expected predicate, combines a caller filter under a conjunction, never touches an undeclared relation, and never adds a relation the caller did not request. This sits beside the existing decorator spec.
- **Acceptance, end to end** — two new cases under `backend/test/acceptance/business-partner-portal/`: the FULL takeover chain (point a contact at a victim account, then attempt the password reset, then prove the victim's password is unchanged), and a read of `business-partner` requesting `contacts` with a cross-tenant contact seeded by raw SQL, proving it is absent.

The acceptance cases are the ones that matter for the task's criteria 3 and 4, because only a real request pipeline exercises decorators that sit on the transport layer. The existing suite already seeds cross-tenant fixtures by raw SQL, which the absent foreign key makes possible.

Every new test must fail for the RIGHT reason before the fix. A test that would pass against the unfixed code proves nothing and is a defect in itself.

## Risks / Trade-offs

- **The hand-applied decorators on `business-partner` diverge from its YAML.** → The divergence is recorded in D6 with its reason, and `HR-CODEGEN-001`'s `.origin` reconciliation is the mechanism that carries it across a regeneration. Anyone who later flips `hasTenant: true` must first resolve the create-path conflict D6 describes.
- **Scoping `business-partner` reads changes what existing callers see.** → Intended, and it is the defect being closed. The expanded tenant scope keeps administrators whole. The acceptance suite must cover an administrator read to prove it.
- **Only top-level relations are scoped.** → A nested traversal two levels down is not covered by this change. The requirement is written so an undeclared relation is explicitly untouched rather than implicitly trusted, so the gap is visible rather than assumed closed. Closing it is a separate change.
- **The deep-merge trap.** → D5 avoids it by construction. A test asserts that a caller-supplied disjunction inside a relation filter survives as ONE operand of the conjunction, which is the regression guard the root predicate already has.
- **A bulk caller that legitimately needed one of the three properties loses that path.** → Accepted, and it is the point. The individual update is the supported path and it runs the full provisioning flow. The rejection names the property so the caller knows where to go.
- **The provenance guard adds an account read to the synchronise path.** → One read per contact update that touches an account, on a path that already performs several. The cost is not measurable against the risk it removes.
- **`packages/core-back/**` carries no harness rule today.** → Recorded in the proposal as a measured gap. Amending the catalogue is its own architectural decision and is deliberately not done here.
