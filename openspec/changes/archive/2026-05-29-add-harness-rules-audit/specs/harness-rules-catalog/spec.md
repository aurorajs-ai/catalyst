## ADDED Requirements

### Requirement: Catalog audit tool

The project SHALL provide a read-only `/harness-rules:audit` command backed by `scripts/harness-rules/audit.ts` that reports the health of and drift in the Harness Rules catalog, following the "structural script + LLM continuation" pattern: the script emits the mechanical sections and exits 0 (clean) or 2 (warnings present); the slash command then has the agent produce the semantic section by continuing the session. The script MUST be read-only (no mutation of any catalog file or index), MUST support a `--json` flag for tooling, and MUST NOT be exposed as a `pnpm` alias (consistent with the BR audit/document/promote convention).

#### Scenario: Health section

- **WHEN** `npx tsx scripts/harness-rules/audit.ts` runs against the catalog
- **THEN** it reports a health section with rule counts (active / derogated / proposed / total), total files, topics covered, and an estimated-size bucket (OK / INFO / WARN / SOFT_ERROR / REARCHITECT)

#### Scenario: Drift — dead path/anchor globs

- **WHEN** a rule's `paths` glob or a glob in its `### Anchor patterns` section matches zero files on disk
- **THEN** the audit reports it as dead/too-narrow enforcement

#### Scenario: Drift — dead detect pattern

- **WHEN** an active rule declares a `detect.pattern` that matches no file under its governed `paths`
- **THEN** the audit reports it as dead content-enforcement (the pattern never fires)

#### Scenario: Drift — bc-bound rule with uninstalled BC

- **WHEN** a `scope: bc-bound` rule names a bounded context whose `blueprint/<bc>/` directory does not exist
- **THEN** the audit reports the rule as governing an uninstalled BC

#### Scenario: Drift — scope/bounded_contexts incoherence

- **WHEN** a rule's `scope` disagrees with its `bounded_contexts` cardinality (project with non-empty; bc-bound without exactly one; multi-bc with fewer than two)
- **THEN** the audit reports the incoherence

#### Scenario: Drift — orphan and zombie citations

- **WHEN** code contains an `@rule HR-…` citation whose identifier is not in the index, or an active rule older than 30 days has no citation anywhere
- **THEN** the audit reports the orphan citation, respectively the zombie rule (and reports none when there are no HR citations)

#### Scenario: Read-only

- **WHEN** the audit runs (with or without `--json`)
- **THEN** no catalog file, `blueprint/harness-rules-index.json`, or any other tracked file is modified

#### Scenario: Exit codes

- **WHEN** the audit finds no drift
- **THEN** it exits 0; and when it finds warnings (drift/assumptions/size over threshold) it exits 2

#### Scenario: Semantic section via continuation

- **WHEN** the audit is invoked through the `/harness-rules:audit` slash command
- **THEN** after the script's mechanical sections, the agent continues the session to produce a semantic-tensions section (e.g. contradictory anchor patterns across rules on overlapping paths, contradictory decision matrices, or a `detect.pattern` too broad/narrow to judge structurally), mirroring the BR audit section E
