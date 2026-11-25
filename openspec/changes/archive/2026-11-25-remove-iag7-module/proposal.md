# Proposal

Backlog task: T-451

## Why

The `iag7` bounded context (the BTP sender, the file-storage archiver and the custom-field seeding of one
installation) is authored in catalyst and copied by hand into the IAG7 project, where it is the only copy that
runs: catalyst never binds it (`business-partner-portal.providers.ts` binds the empty adapters). Two copies of
one client's code drift, and catalyst's product specs, rules and packager tests describe a client adapter the
product does not ship. The owner fixed the ownership model: the supplier portal (`business-partner-portal`)
changes in catalyst and reaches IAG7 through `pnpm release:cli` + `catalyst upgrade`; everything specific to
IAG7 changes only in the IAG7 repository. `diff -rq` of `backend/src/@app/iag7` and `backend/src/@bridges/iag7`
against the IAG7 repository shows no difference (measured 2026-11-25), so nothing is lost.

## What Changes

- Delete `backend/src/@app/iag7/`, `backend/src/@bridges/iag7/` and `blueprint/iag7/` (the IAG7 repository keeps
  its own `blueprint/iag7/CONTEXT.md`).
- Delete the two guards that only protect against iag7 code leaking into the product:
  `backend/src/@config/business-partner-portal/business-partner-portal.providers.iag7-isolation.spec.ts` and
  `scripts/packager/iag7-exclusion.test.mjs`; drop the iag7 assertions of
  `scripts/packager/business-partner-portal-package.test.mjs`.
- Rewrite the comments of the portal composition point
  (`backend/src/@config/business-partner-portal/business-partner-portal.providers.ts`) without the client
  name, keeping the WHY (an installation replaces the empty entry with its own bindings).
- Replace the `@bridges/iag7/...` fixture strings of the barrels lint test (and its CLI mirror copy) with a
  product bridge path.
- Remove the dead `iag7` evidence lines from two derogated rules of the business-rules catalog.
- Specs: remove the requirements that describe the IAG7 adapters (BTP token, BTP body, BTP tax and credit-note
  encoding, file-storage archiving, the mirror iag7 guard); restate the portal-side requirements of sending
  neutrally; add one requirement that carries the portal-side snapshot behavior the removed BTP requirements
  used to express.
- No runtime change: no module, provider, path alias, composition file or package manifest registers `iag7`
  (measured with `git grep -i iag7`). The ports, the empty adapters and the composition point stay.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `business-partner-portal-purchase-invoice-sending`: removes the BTP adapter requirements (token, body, tax
  and credit-note encoding); restates the port, acknowledgement, idempotency and failure requirements without
  BTP; adds the neutral send-snapshot requirement.
- `business-partner-portal-purchase-invoice-archiving`: removes the IAG7 archiver requirements (write through
  the linked file storage, failure translation, connection test through the file storage).
- `scaffold-build-verification`: removes "The mirror carries no installation-specific iag7 code".
- `package-installer-cli`: the business-partner-portal SQL requirement stops naming `iag7` in its
  composition-point sentence.

## Processes affected

None. No `processes.yaml` or `actions.yaml` mentions `iag7`, and no screen of the navigation tree is added or
removed (`iag7` declares no module).

## Business rules affected

- BR-BPP-PURCHASE-INVOICE-HEADER-036 — mantiene (derogated; its `### Implementa` and `### Tests` lose the six
  `@app/iag7`/`@bridges/iag7` lines, which would point at deleted files; statement untouched).
- BR-BPP-PURCHASE-INVOICE-HEADER-037 — mantiene (derogated; same evidence cleanup, ten lines).
- BR-BPP-PURCHASE-INVOICE-HEADER-050 — mantiene (referenced by the restated sending requirements).
- BR-BPP-PURCHASE-INVOICE-HEADER-058 — mantiene (owns the portal side of a failed archive, which the removed
  archiving requirements pointed to; its `@rule` citation inside the deleted iag7 archiver goes with it and
  three citations remain in the portal).
- BR-BPP-PURCHASE-INVOICE-HEADER-078 — mantiene (referenced by the new send-snapshot requirement).

No contradiction found. Every iag7 evidence line of the catalog belongs to a derogated rule; no active rule
cites iag7 code. The `Origen` fields that cite IAG7 documents or archived changes are history and stay.

## Harness rules applicable

- HR-BRIDGES-004 — COMPLY: the deleted adapters were the installation-side implementation of portal ports; the
  ports in `@bridges/business-partner-portal/` and the composition point stay as they are.
- HR-BARRELS-002 — COMPLY: no adapter sub-barrel is imported anywhere outside a composition root after the
  deletion; the lint test keeps the same three 002-B cases with a product bridge path.
- HR-BARRELS-005, HR-FLOWS-001, HR-PERSISTENCE-001, HR-ACL-001, HR-CODEGEN-001 — COMPLY: they govern the
  deleted paths; deletion writes no code under them.
- HR-ARTIFACTS-001 — COMPLY: the CLI mirror copy of `lint-barrels.test.ts` is regenerated by the packager, not
  edited by hand, and the drift check runs in `pnpm test:packager`.

## Impact

- Backend: 36 files under `@app/iag7` and `@bridges/iag7` removed; one spec removed; one comment block
  rewritten. No runtime behavior of catalyst changes (iag7 was never bound).
- Tooling: `scripts/packager/` loses one test file and two assertions; `scripts/harness-rules/lint-barrels.test.ts`
  and its mirror change fixture strings only.
- Catalog: two derogated rules lose dead evidence lines; `pnpm br:validate` keeps exit 0.
- Specs: four capabilities change as listed above; the `## Purpose` paragraphs of the sending and archiving
  specs are edited directly (a delta cannot carry Purpose).
- IAG7 project: unaffected at runtime; its next `catalyst upgrade` merges the rewritten comment block of the
  package-owned composition point.
