## MODIFIED Requirements

### Requirement: Write-time rule-aware checkpoint messaging

When the existing `architecture-checkpoint.ts` `PreToolUse` hook blocks a Write under its current structural conditions, its message MUST additionally (a) list the active HR identifiers whose `byPath` patterns match the target file, and (b) surface any content-detectable violation in the same first message — i.e. when a governing active rule declares a `detect.pattern` and the to-be-written content contains it, the checkpoint names that rule and its `detect.message` alongside the structural section. Both lookups resolve via the shared `rulesByPath`/`globToRegex`/`loadCatalogIndex` from `scripts/_catalog-runtime/`. The hook MUST NOT introduce any new blocking condition: its `exit(2)` stays governed solely by the structural gate, and both the HR-id and content-violation sections are produced by isolated lookups that degrade to omission on any error.

#### Scenario: Block message cites governing HR

- **WHEN** the checkpoint already blocks a new file at `backend/src/@bridges/foo/x.ts` (structural gate)
- **THEN** the block message additionally names the HR rules whose paths cover that file (e.g. `HR-BRIDGES-001`)

#### Scenario: Block message surfaces a content violation in one shot

- **WHEN** the checkpoint blocks a NEW file under `backend/src/@app/**` (structural gate) whose to-be-written content contains a governing active rule's `detect.pattern` (e.g. `as unknown as` for `HR-ACL-001`)
- **THEN** the same first block message names that rule and its `detect.message`, so the model sees the structural objection AND the content objection together (no second round-trip needed to discover the content violation)

#### Scenario: No new blocks introduced

- **WHEN** a Write would NOT have been blocked by the checkpoint's structural gate before this change
- **THEN** it is still NOT blocked by the checkpoint after this change (the HR-id and content-violation awareness only enrich messages on already-structurally-blocked writes)

#### Scenario: Content lookup degrades on error

- **WHEN** the HR index is missing/corrupt, or the content lookup throws for any reason
- **THEN** the checkpoint omits the content-violation section and still emits its structural block (`exit(2)`) with, at most, the HR-id section it could resolve

#### Scenario: Degrades when HR index missing

- **WHEN** `blueprint/harness-rules-index.json` does not exist
- **THEN** the checkpoint emits its prior structural message (no HR-id section, no content section) without error

## ADDED Requirements

### Requirement: Missing-index signal

When the Harness Rules index (`blueprint/harness-rules-index.json`) is absent, the catalog hooks SHALL surface a single, NON-blocking notice telling the developer to run `pnpm hr:generate`, so the otherwise-silent degradation (no HR injection, no content enforcement) becomes visible. The notice MUST NOT change any hook's exit code or block any action, and MUST NOT fire when the index is present (including present-but-empty).

#### Scenario: Notice emitted when the index is absent

- **WHEN** a user prompt is submitted and `blueprint/harness-rules-index.json` does not exist
- **THEN** the `inject-prompt-context.ts` hook emits a one-line non-blocking notice (to stderr) instructing the developer to run `pnpm hr:generate`, and exits 0 without affecting the prompt

#### Scenario: No notice when the index exists

- **WHEN** the index exists (even with zero rules)
- **THEN** no missing-index notice is emitted

#### Scenario: Notice never blocks

- **WHEN** the notice is emitted
- **THEN** no exit code changes and no tool or prompt is blocked; the hooks still degrade exactly as before (clean failsafe)

#### Scenario: Notice not spammed per tool call

- **WHEN** the index is absent during a series of Write/Edit/MultiEdit tool calls
- **THEN** the per-tool-call hooks (architecture-checkpoint, content-guard) do NOT each emit the notice; the signal comes from the once-per-prompt hook only
