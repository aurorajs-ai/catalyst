# Design

## Context

See proposal.md (Why). The approach is predetermined: delete the `iag7` trees and clean every reference. Nothing
in catalyst registers `iag7` at runtime: `git grep -i iag7` finds no import in a module, `project.composition.ts`,
`app.module.ts`, `tsconfig` path, drizzle schema or `blueprint/packages/*.yaml` manifest, and the composition point
binds the two empty adapters. The `business-partner-portal` manifest copies an explicit file list, so neither the
iag7 trees nor the isolation spec ever reached the published package.

## Goals / Non-Goals

**Goals:** catalyst holds no `iag7` code, no guard that exists only because of it, and no spec or catalog evidence
that points at it.

**Non-Goals:**

- Sample values that only borrow the name (`'IAG7 Sur SA'` in portal specs, `APPLICATION_CODE = 'IAG7'` in o-auth
  specs and their CLI template copy, the identification and oauth-token-issuance spec examples, the e2e comment in
  `purchase-invoice-download-supplier-document.e2e-spec.ts`), the `packages/cli/README.md` mentions of the IAG7
  project, the `Origen` fields of business rules, `.backlog/`, `openspec/changes/archive/` and the in-flight
  `openspec/changes/add-encrypted-property-type/`. They depend on nothing that is deleted.
- `bc-package-installation` scenario "A framework solution from a repository is package-owned": it uses `iag7` as
  the example of a project-owned bounded context of an installed project, which stays true (the IAG7 project
  holds it). Not modified.
- The word "BTP" in portal code (`cannotFormKey`, the `describe('data the BTP key needs')` block of the payload
  spec). It names no iag7 module and is not in scope.

## Decisions

**D1 — Composition point comment.** Rewrite lines 21-36 of
`backend/src/@config/business-partner-portal/business-partner-portal.providers.ts` so each port bullet keeps its
WHY without the client: sending — the product binds the empty adapter; an installation that sends to its ERP
replaces that entry with its own sender bindings, which bind `BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER`;
archiving — the empty adapter declares the archive disabled (kept verbatim); an installation that archives
replaces that entry with its own archiver bindings, which bind `BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER`;
custom fields — an installation that needs portal custom-field definitions spreads its own bindings here to seed
them at boot. Drop the "The product file never imports `iag7`" sentences: with no iag7 code they guard nothing.
The file is package-owned, so IAG7 receives the new comment on its next `catalyst upgrade`; its own lines
(imports and spreads) are outside the rewritten block (HR-BRIDGES-004 unchanged).

**D2 — Packager guards, per assertion.**

| Assertion | Decision | Evidence |
| --- | --- | --- |
| `iag7-exclusion.test.mjs` (whole file) | Delete | Its four tests scan the mirror and the portal tree for `iag7`; with no `iag7` source in the repository the packager has nothing to copy. |
| `business-partner-portal-package.test.mjs` `:79-81`, isolation spec absent | Delete the assertion, keep the three positive ones and retitle the test "ships the provider bindings" | The manifest copies an explicit list (`blueprint/packages/business-partner-portal.yaml:110-112`); the spec it guards is deleted from the repository. |
| `business-partner-portal-package.test.mjs` `:117-129`, no iag7 directory or import | Delete the test and its comment | Same reason; it was the package-level twin of the mirror scan. |
| Header `:4-5` "and no trace of the installation-only `iag7` context" | Drop the clause | Describes the deleted test. |

**D3 — Barrels lint fixture.** `checkAdaptersImportOutsideCompositionRoots` is a pure string check
(`scripts/harness-rules/lint-barrels.ts:600`, regex on the specifier, `REPO = '/repo'` in the test): no file must
exist at the specifier. Still, the test file is mirrored to every installed project
(`packages/cli/src/templates/monorepo/scripts/harness-rules/`), so the client name ships to other clients. Replace
the three `@bridges/iag7/purchase-invoice-sending/adapters/index.js` strings (`:977`, `:987`, `:997`) with
`@bridges/business-partner-portal/country/adapters/index.js`, a real adapter sub-barrel that matches the same
regex, and regenerate the mirror with the packager instead of editing it (HR-ARTIFACTS-001).

**D4 — Specs.** A requirement that describes what the IAG7 adapter does is REMOVED (BTP token, BTP body, BTP tax
and credit-note encoding, archiving through the file storage, failure-code translation, connection test through
the file storage, the mirror iag7 guard). A requirement that describes the portal is MODIFIED to name the adapter
neutrally. The portal-side behavior that only the removed BTP requirements carried (the neutral snapshot, the
withholding classification of BR-BPP-PURCHASE-INVOICE-HEADER-078, the missing-key-data failure) becomes one ADDED
requirement, so no product behavior loses its spec. `openspec validate` refuses a MODIFIED block that drops a
scenario by name, so four scenario names that mention BTP or error shapes stay, with neutral bodies. The two
`## Purpose` paragraphs that name IAG7 (sending, archiving) are edited directly in `openspec/specs/`, because a
delta cannot carry Purpose.

**D5 — Business-rules catalog.** Every `iag7` evidence line belongs to a derogated rule
(BR-BPP-PURCHASE-INVOICE-HEADER-036, -037). The validator checks `### Implementa` paths of every rule, derogated
included (`scripts/_catalog-runtime/validate.ts:179`), and a warning turns `pnpm br:validate` to exit 2. Delete the
lines (036: `:3608-3609`, `:3621-3624`; 037: `:3715-3716`, `:3744-3751`) instead of replacing them: the same
sections already cite the product evidence (the send worker, the empty sender, the port error `isRetryable`), and
the HTTP classification they described lives only in the adapter. Editing broken paths is allowed by
`catalyst-business-rules-guard`; the statements stay untouched, including the 036 statement that names "el
adaptador de IAG7" (a derogated rule is history, so no tension).

**D6 — Tests and gates.** Pure deletion: no TDD task. Verification is the existing suites over the touched areas.
No security-review task: the diff deletes token/secret handling code and adds none; no remaining path of the
security surface changes.

## Risks / Trade-offs

- [IAG7 depends on a symbol only catalyst held] → none found: the IAG7 trees are identical (`diff -rq`, re-measured
  2026-11-25) and IAG7's composition point imports only from its own `@bridges/iag7`.
- [The comment rewrite conflicts on `catalyst upgrade` in IAG7] → IAG7's copy holds the same comment lines as
  catalyst today; a three-way merge applies the new block cleanly unless IAG7 edited those lines.
