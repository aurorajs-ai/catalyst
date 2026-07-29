# Proposal: drop-preservation-region-engine

## Why

`AURORA:FORM-FIELDS` is the ONLY preservation region in the entire codegen — it wraps the form-component field block so a developer's custom HTML survives regeneration. It is both REDUNDANT and HARMFUL:

- **Redundant with `.origin`.** Three-way `.origin` reconciliation already surfaces custom-vs-generated divergence on every regen (`catalyst origin diff/accept/reject`). A modified form already produces an `.origin` the developer reviews. The region is a second, weaker mechanism solving the same problem.
- **Harmful: it freezes the field block.** `sha1WithPreservation` strips the region body before hashing the skeleton (`stripPreservationRegions`), so the integrity hash ignores everything between the markers. When the template's field markup improves (new wrapper, new binding, Signal Forms migration), the engine treats the skeleton as unchanged and **never propagates the improvement** to the body of an existing module on regen. This is the developer's complaint: *"if I change the form it doesn't propagate."* The customization seam that was meant to protect edits also silences improvements to the exact block it protects.

Decision (made with the repo owner): remove the entire engine, no trace. Removing the LOGIC — not just the markers — is mandatory; a markers-only removal is a silent-overwrite footgun (see design.md). After removal, every generated file follows one uniform rule: full-content `sha1`, with `.origin` as the single reconciliation surface.

This change **supersedes** the active change `migrate-codegen-to-signal-forms`, whose proposal lists "**PRESERVED** — `AURORA:FORM-FIELDS-START/END` preservation regions" (proposal lines 22 and 93). Those regions are no longer preserved; they are deleted. The Signal Forms migration's custom-body audit is unaffected — it still happens via `.origin`, just without a region wrapper.

## What Changes

Two coupled concerns, shipped in ONE cycle so consumer forms are not regenerated twice (once to drop the region, once to fix the options input):

- **Concern 1 — REMOVED: the entire preservation-region engine.** Markers in the two codegen `.eta` templates and the 14 scaffold form files; the engine functions (`extractPreservationRegions`, `stripPreservationRegions`, `sha1WithPreservation`, `normalizeRegionBody`, `hashRegionBodies`, `mergePreservationRegions`, `MergeResult`) and their wiring in `file-writer.ts`; the `regions` field on `LockFile`; the region-engine tests; and the `## Preservation Regions` documentation. Detail in design.md + tasks.md.
- **Concern 2 — FIXED/MODIFIED: scalar-array field with a relational widget.** A scalar `array` property carrying a relational widget (e.g. `scopeOptions` on `o-auth/client`, widget `multiple-search-select`, no `relationship`) fails to emit its options input. The relationship partial already binds `[options]="scopeOptions()"`, but the form class iterates only relational properties (those with `p.relationship`) when declaring `<rel>Options` inputs, so the input is never declared → compile error / empty options. Fix: also emit `readonly <propCamel> = input<Option[]>([])` for scalar-array-with-relational-widget fields, and null-filter the `init` projection for scalar arrays (`Maybe<string>[]` → `string[]`, mirroring the m2m `flatMap` null-guard).

## Capabilities

### New Capabilities

(none)

### Removed Capabilities

- `preservation-regions`: the capability is removed in full. Every requirement (marker grammar, linear parser, region-aware integrity hash, region body hashing, per-region hash tracking, merge-on-regeneration, ignored-file interaction, lockfile version bump, Prettier interaction, logging UX) is deleted. `.origin` reconciliation is now the sole customization-vs-regeneration seam.

### Modified Capabilities

- `frontend-module-generator`: MODIFIED requirements — (1) the form component no longer wraps its field block in an `AURORA:FORM-FIELDS` preservation region; the block is emitted as plain template markup and reconciled via `.origin` like any other generated content; (2) the form class emits an options input for scalar-array fields that carry a relational widget, and null-filters their `init` projection.

## Impact

- **Templates:** `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` and `-form-embed.component.ts.eta` (remove markers + concern-2 fix); 14 scaffold form files under `src/templates/frontend/packages/{iam,o-auth,hub}/.../features/*-form.component.ts` (and `permission-form-embed.component.ts`) — remove markers.
- **Engine:** `src/generator/engine/lock-file.ts` (delete region functions), `src/generator/engine/file-writer.ts` (drop merge wiring; integrity becomes plain `sha1(content)`), `src/generator/domain/model.ts` (drop `LockFile.regions`; update `DetailMode` JSDoc).
- **Lockfile:** old locks carrying a `regions` field are ignored on read; `LOCK_JSON_VERSION` bumped to mark the format change.
- **Tests:** delete the region-only test file; trim the region block from the file-writer test.
- **Docs:** remove `## Preservation Regions` from CLAUDE.md and the FORM-FIELDS sentence in `## Frontend module emission`.
- **Consumer transition (one-time):** on the first `catalyst generate` after this change, existing forms (markers still on disk) mismatch their old stripped-hash lock entry → they produce an `.origin`. 12 standard forms accept trivially; 2 custom forms (hub/app, o-auth/application) re-apply their custom body from `catalyst origin diff`. Documented in the archive memo. Public form-component I/O (`initial`, `mode`, `save`, `cancel`, per-relation/scalar-array option inputs) is unchanged.
