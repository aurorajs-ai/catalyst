## ADDED Requirements

### Requirement: Harness-rules-guard skill

The project SHALL provide a `harness-rules-guard` skill at `.claude/skills/harness-rules-guard/` (SKILL.md + references) that guides an agent to consult active Harness Rules with CONSTRAINT framing (not the post-implementation "memory" framing of business-rules-guard), references `blueprint/harness-rules-index.json` by `byPath`/`byKeyword`, documents the `HR-<TOPIC>-<NNN>` identifier convention, and explains the COMPLY/VIOLATE semantics.

#### Scenario: Skill auto-invokes on harness-topic work

- **WHEN** an agent is about to modify code under a path covered by an active HR rule, or the user references an HR identifier (e.g. `HR-BRIDGES-001`)
- **THEN** the `harness-rules-guard` skill's triggers cover that situation and its SKILL.md points to the index lookup and the relevant reference file

#### Scenario: Skill frames rules as constraints, not post-hoc memory

- **WHEN** a reader opens `.claude/skills/harness-rules-guard/SKILL.md`
- **THEN** it describes HR as enforce-able architectural/framework constraints to honor (COMPLY) or deliberately change (DEROGATE via an architectural decision), and does NOT describe an HR `/promote` post-archive crystallization lifecycle (that is BR-specific)

### Requirement: Prompt-time harness-rule injection

The `UserPromptSubmit` hook (`.claude/hooks/inject-prompt-context.ts`) MUST, in addition to its existing Business Rules injection, load `blueprint/harness-rules-index.json` and inject the most relevant active Harness Rules as a SEPARATE labeled block with constraint framing, using its own top-N budget so HR and BR do not compete for slots.

#### Scenario: Relevant HR injected alongside BR

- **WHEN** a prompt contains a keyword matching an active HR rule (e.g. "shadow module", "cross-BC", "ports")
- **THEN** the hook injects a distinct Harness Rules block (framed as governing constraints) in addition to any Business Rules block, each with its own budget

#### Scenario: BR injection behavior preserved

- **WHEN** the HR index is absent or empty
- **THEN** the hook produces exactly the Business Rules injection output it produced before this change (no regression)

#### Scenario: Single hook process

- **WHEN** a prompt is submitted
- **THEN** HR injection happens within the same `inject-prompt-context.ts` invocation (no second hook process is spawned for HR)

### Requirement: Write-time rule-aware checkpoint messaging

When the existing `architecture-checkpoint.ts` `PreToolUse` hook blocks a Write under its current structural conditions, its message MUST additionally list the active HR identifiers whose `byPath` patterns match the target file, resolved via the shared `rulesByPath`/`globToRegex` from `scripts/_catalog-runtime/glob.ts`. The hook MUST NOT introduce any new blocking condition.

#### Scenario: Block message cites governing HR

- **WHEN** the checkpoint already blocks a new file at `backend/src/@bridges/foo/x.ts` (structural gate)
- **THEN** the block message additionally names the HR rules whose paths cover that file (e.g. `HR-BRIDGES-001`)

#### Scenario: No new blocks introduced

- **WHEN** a Write would NOT have been blocked by the checkpoint before this change
- **THEN** it is still NOT blocked after this change (HR awareness only enriches messages on already-blocked writes)

#### Scenario: Degrades when HR index missing

- **WHEN** `blueprint/harness-rules-index.json` does not exist
- **THEN** the checkpoint emits exactly its prior structural message without error

### Requirement: Content-based enforcement of mechanical rules

The project SHALL provide a `PreToolUse` hook (`.claude/hooks/harness-rules-content-guard.ts`, matching `Write`, `Edit`, and `MultiEdit`) that BLOCKS (exit code 2, citing the rule) when the tool's content matches a mechanically-detectable pattern declared by an active HR rule. The patterns MUST be read from the HR index (catalog-driven), not hardcoded in the hook.

#### Scenario: Blocks an unambiguous mechanical violation

- **WHEN** a Write/Edit targeting a path governed by `HR-ACL-001` contains the substring `as unknown as`
- **THEN** the hook exits with code 2 and the message cites `HR-ACL-001` with that rule's `detect.message`

#### Scenario: Catalog-driven, not hardcoded

- **WHEN** a maintainer inspects `harness-rules-content-guard.ts`
- **THEN** the set of detection patterns is derived from the active rules' `detect` fields in `blueprint/harness-rules-index.json`, with no rule-specific pattern literal embedded in the hook

#### Scenario: Semantic rules are not content-blocked

- **WHEN** a Write creates a new `*.module.ts` or a file under `@bridges/`
- **THEN** the content-guard does NOT block it on account of HR-MODULES-001 / HR-BRIDGES-001 (those have no `detect` field; they are advisory)

#### Scenario: Only active rules with a detect field participate

- **WHEN** an HR rule is `derogated` or lacks a `detect` field
- **THEN** the content-guard ignores it

### Requirement: Detect field in the harness-rules schema and index

The harness-rules frontmatter schema (`docs/harness-rules/_schema.json`) MUST allow an OPTIONAL `detect` object (`pattern` string, `message` string), and `pnpm hr:generate` MUST propagate a present `detect` into the rule's entry in `blueprint/harness-rules-index.json`. Adding `detect` MUST NOT change the validity or count of existing rules.

#### Scenario: Rule with detect validates and indexes

- **WHEN** an HR rule declares `detect: { pattern: '...', message: '...' }` and `pnpm hr:generate && pnpm hr:validate` run
- **THEN** generate places `detect` in `byId[id]` and validate exits 0

#### Scenario: Existing rules unaffected

- **WHEN** the schema gains the optional `detect` property
- **THEN** the six existing seed rules (none of which need declare `detect` except HR-ACL-001) still validate, and `pnpm hr:generate` still reports 6 active rules

#### Scenario: Detect is optional

- **WHEN** an HR rule omits `detect`
- **THEN** it validates and indexes normally, and the content-guard simply has no pattern from it

### Requirement: Propose-time harness-rule conflict detection

`openspec/config.yaml` MUST extend the keys OpenSpec actually injects — the `context:` block and the `rules.proposal` list — with Harness Rules guidance (OpenSpec reads only `schema`/`context`/`rules`; an unknown top-level key such as `harness_rules:` is silently ignored and would be inert). The guidance MUST instruct that, during `/opsx:propose`, the agent loads `blueprint/harness-rules-index.json`, finds active HR rules whose `byPath` matches the change's file paths, and records a `## Harness rules applicable` section in the proposal declaring COMPLY / VIOLATE / DEROGATE per rule, halting only when the approach VIOLATES a blocking HR. The existing Business Rules guidance in `context`/`rules` MUST be preserved verbatim.

#### Scenario: Proposal declares applicable HR

- **WHEN** a change touches files under paths governed by active HR rules
- **THEN** its `proposal.md` contains a `## Harness rules applicable` section listing each governing rule with COMPLY, VIOLATE, or DEROGATE

#### Scenario: Halt on violation of a blocking rule

- **WHEN** the proposed approach would VIOLATE an active HR rule of severity `blocking`
- **THEN** proposal generation halts and presents the resolution options (derogate the rule / create an exception / justify no conflict), recording the choice in the section

#### Scenario: No false promote lifecycle

- **WHEN** a proposal declares applicable HR rules
- **THEN** it does NOT use the BR `mantiene/deroga/extiende` vocabulary nor schedule a `/harness-rules:promote` task (HR rules are stable constraints, not per-change crystallized invariants)

#### Scenario: BR propose behavior preserved

- **WHEN** the Harness Rules guidance is folded into `openspec/config.yaml`'s `context`/`rules`
- **THEN** the existing Business Rules `context` and per-artifact `rules` are unchanged and the `## Business rules affected` requirement still applies
