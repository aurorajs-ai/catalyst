## Context

See `proposal.md` — Why. The measurements below were taken on this branch and they are what the decisions rest on.

- `@ApplySchema` always runs `sanitizeRecord` before the handler body. `sanitizeRecord` REJECTS a `readOnly` property with a `BadRequest` as soon as the KEY is present, with no dependence on the operation.
- The bulk update handler carries `@ApplySchema` with the same field schema as the individual one, and calls the update service, which writes straight to the repository. It never touches the provisioning service.
- No property of the `partner-contact` field schema carries `readOnly` today.
- The provisioning service writes `payload.accountId` INSIDE the already-decorated handler body, and the `create`/`update-by-id` services carry no decorator at all, so that write never re-enters `sanitizeRecord`.
- `deprovisionContactAccount` loads the account through the `IAccountLoader` port and compares its OAuth client before acting. Nothing equivalent runs before `syncAccount`.

## Goals / Non-Goals

**Goals:**

- Close both legs of the takeover chain.
- Keep every change inside the boundary the current development mode allows: consume and extend what exists, never change the generator.

**Non-Goals:**

- Changing `packages/cli/` or the generation contract.
- Tenant scoping of eager-loaded relations. See D4.

## Decisions

### D1 — The bulk path REJECTS the three properties; it does not mark them `readOnly`

`readOnly` was the obvious first candidate and the measurements rule it out for two of the three properties.

- `accountId` COULD be `readOnly`: the provisioning service's own write happens inside the handler body and never crosses the gate again.
- `isUser` CANNOT. It is the signal a client MUST send to request or revoke portal access, and it travels in the very payload the gate inspects first. `readOnly` rejects a key merely for being present, so it would reject the legitimate flow.
- `isPrincipal` CANNOT. It is an ordinary client-editable business property (BR-BPP-004) that the provisioning service never writes.

`tenantId` joins the rejected list for a different reason: it is the anchor D2's provenance check compares the stored account against, and the individual update already forces it from the parent partner. A bulk write that moved it would shift that anchor with no provisioning behind it.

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

### D4 — Tenant scoping of eager-loaded relations is out of scope

`business-partner` is a catalogue shared across the whole holding (`hasTenant: false` by design); its `tenantId` is the 1:1 key to the `IamTenant` the partner extends, not a scoping column. Back-office employees read every partner and, through the `contacts` relation, their contacts; filtering by company is a UI choice, not a security boundary. The supplier portal reaches its data ONLY through the dedicated `-tenant` endpoints, which scope by tenant, and the portal contact role holds permissions only on those endpoints. Reading contacts through `relations` on the standard endpoints is therefore intended behaviour, not a leak.

This change does not extend `@TenantConstraint`, does not touch `packages/core-back`, and does not touch the `business-partner` read endpoints. The golden rule (root `CLAUDE.md`, Philosophy) applies: the YAML declares, the framework never infers — `business-partner.aurora.yaml` staying at `hasTenant: false` is itself the declaration that this table is not tenant-scoped.

### D5 — Test strategy and runner

Runner: `pnpm --filter aurora-back test` — the task's declared command. Scope each run to the file under test while iterating.

Test-first, per tier. Each leg gets a test that FAILS before the fix and passes after it:

- **Unit, beside the handler** — the bulk handler rejects each of the three properties, and still accepts an ordinary payload. This is the existing shape of `business-partner-portal-update-partner-contacts.handler.spec.ts`.
- **Unit, beside the provisioning service** — the provenance guard rejects a foreign OAuth client and a foreign tenant, and lets a legitimate synchronisation through.
- **Acceptance, end to end** — one new case under `backend/test/acceptance/business-partner-portal/`: the FULL takeover chain (point a contact at a victim account, then attempt the password reset, then prove the victim's password is unchanged).

The acceptance case is the one that matters for closing the takeover chain end to end, because only a real request pipeline exercises both legs together.

Every new test must fail for the RIGHT reason before the fix. A test that would pass against the unfixed code proves nothing and is a defect in itself.

## Risks / Trade-offs

- **A bulk caller that legitimately needed one of the three properties loses that path.** → Accepted, and it is the point. The individual update is the supported path and it runs the full provisioning flow. The rejection names the property so the caller knows where to go.
- **The provenance guard adds an account read to the synchronise path.** → One read per contact update that touches an account, on a path that already performs several. The cost is not measurable against the risk it removes.
