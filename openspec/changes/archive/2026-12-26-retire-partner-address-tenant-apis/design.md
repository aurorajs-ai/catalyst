# Design

## Context

See proposal.md for the motivation. Three facts shape the approach:

- `catalyst generate` never deletes the files of an `additionalApi` that left the YAML; it orphans
  them. Measured and documented in D2 of
  `openspec/changes/archive/2026-10-05-resolve-scaffold-additional-apis/design.md`.
- `partner-address` declares `hasTenant: false` with a mandatory `tenantId`, so its standard endpoints
  do not filter by tenant. This is the difference with `partner-contact`, whose standard endpoints are
  tenant-scoped.
- The standard endpoints and the retired ones share the `businessPartnerPortal.partnerAddress.*`
  permissions. No permission belongs to the retired APIs alone.

## Goals / Non-Goals

**Goals:**

- No trace of the five APIs in the YAML, the backend, the frontend or the living documentation.
- `pnpm back:lint` exits 0.

**Non-Goals:**

- Tenant scoping of the standard `partner-address` endpoints. They are back-office operations.
- Adding `back:lint` to CI or to a git hook.
- Changing the generator template that emits the scaffold body.

## Decisions

### D1 — Retire instead of implementing or renaming the parameters

| Option | Result |
| --- | --- |
| Prefix the unused parameters with `_` | Lint turns green and the endpoints keep answering `true` with no effect. It hides the defect. |
| Implement the five APIs | Builds an address flow for the supplier portal that no task or screen asks for. |
| **Retire them** | Removes the false answer and the lint errors. Chosen by the owner on 2026-12-26. |

If the supplier portal has to show or edit addresses, the APIs are declared again and implemented with
their own permissions and tenant constraint, as `supplier-document` does. The scaffold holds nothing
worth keeping for that day: its resolvers carry neither `@TenantConstraint` nor their own permissions.

### D2 — Remove by hand, then regenerate only the derived files

The procedure is the one T-175 applied: edit the YAML, delete the emitted files, remove their entries
from the module barrels, the SDL and the frontend document, and run the two type generators
(`pnpm back:graphql:types`, `pnpm front:graphql:types`). Alternative rejected: `catalyst generate
--force` leaves the orphans, brings unrelated template drift as `.origin` files and rewrites the
bounded-context `seed.ts`, navigation and icons.

`.locks/back/partner-address.lock.json` is not edited: the lock engine drops an entry whose file no
longer exists on the next regeneration.

### D3 — Replace the outdated requirement in the same delta

`business-partner-portal-modules` still requires that `partner-address` is not generated. Adding a
requirement about its operations next to that one would leave a contradiction in the main spec, so the
delta removes the old requirement and adds the new one. The Purpose paragraph repeats the exclusion
and is corrected directly in the main spec, because a delta cannot change it.

### D4 — Verification without a new test

The change deletes generated code and two unused variables, and adds no logic, so there is no failing
test to write first. A test that asserts the absence of an operation would only restate the deletion.
The proof is mechanical: `git grep` finds no reference, `tsc` compiles the backend, the frontend
builds, the scoped suite passes (`pnpm --filter aurora-back test src/@app/business-partner-portal/`)
and `pnpm back:lint` exits 0.

### D5 — No security-review task

The diff removes five authenticated endpoints. It adds no endpoint and changes no guard, permission or
constraint of the ones that stay, so the security surface only shrinks.

## Risks / Trade-offs

- [An external client calls a retired operation] → It gets a GraphQL validation error or a 404 instead
  of a false `true`. No such client is known.
- [A standard operation is deleted by mistake, because the names are alike] → The standard files end in
  `-partner-address.*` or `-partner-address-by-id.*`; only `*-partner-address-tenant.*` is deleted, and
  the fresh review checks the standard operations one by one.
