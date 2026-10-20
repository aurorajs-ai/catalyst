## MODIFIED Requirements

### Requirement: Files read by a script or written by a generator keep their path

A catalog file whose path is hardcoded by a script, or that is produced by a generator, SHALL remain at that path regardless of who its human reader is.

This fixes `docs/business-rules/_schema.json` and `docs/harness-rules/_schema.json` (read by the
catalog validators) and `docs/business-rules/INDEX.md` and `docs/harness-rules/INDEX.md` (written by
the index generators; the harness one is also asserted by the packager mirror tests, while the
business-rules one is not emitted into the scaffold mirror and is generated in each project).

#### Scenario: Catalog validation after the documentation is reorganized

- **WHEN** `pnpm br:validate` and `pnpm hr:validate` run after the documentation reorganization
- **THEN** both resolve their schema at the same path as before and exit `0`

#### Scenario: Generated index after the documentation is reorganized

- **WHEN** `pnpm br:generate` and `pnpm hr:generate` run after the documentation reorganization
- **THEN** each writes its `INDEX.md` to the same path as before
- **AND** the packager mirror tests over the emitted harness-rules `INDEX.md` still pass
