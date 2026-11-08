## Purpose

Inject deterministic, keyword-driven pointers to relevant skills into the prompt context at runtime. This capability allows the Claude Code harness to match user prompts against skill metadata without loading entire skill bodies, protecting context by referencing only paths and matched terms. The system enables developers to discover applicable skills organically as they write prompts on specific topics, reducing the burden of manual skill discovery and improving the accessibility of the skill catalog.

## Requirements

### Requirement: Skill trigger vocabulary declared in frontmatter

A skill SHALL declare its prompt-trigger vocabulary explicitly in its own `SKILL.md` frontmatter, under the free-form `metadata` object, as a list of terms. The vocabulary MUST NOT be derived from the prose of `description` or `metadata.auto_invoke`, so that rewording persuasive prose can never silently change trigger behavior.

#### Scenario: A skill declares its trigger vocabulary

- **WHEN** `.claude/skills/catalyst-langs/SKILL.md` declares `metadata.triggers` with terms such as `idiomas`, `CommonLang`, `switcher de idioma`
- **THEN** those exact terms become the skill's matching vocabulary, and no term is inferred from its `description`

#### Scenario: A skill without the field is not indexed

- **WHEN** a `SKILL.md` declares no `metadata.triggers` field
- **THEN** the skill is absent from the generated trigger index and never produces a pointer

### Requirement: Trigger index is generated, deterministic and version-controlled

The system SHALL emit `.claude/skills-triggers-index.json` from the SessionStart generator `.claude/scripts/generate-skills-index.ts`, with content that is a pure function of the scanned `SKILL.md` files. The file MUST contain no timestamp and no volatile counter, because it is regenerated on every session and mirrored verbatim into the CLI scaffold.

#### Scenario: Regeneration with unchanged skills produces identical bytes

- **WHEN** the generator runs twice with no change to any `SKILL.md`
- **THEN** both runs write byte-identical content to `.claude/skills-triggers-index.json`, leaving no diff in the working tree

#### Scenario: The index is scope-agnostic and data-driven

- **WHEN** any `SKILL.md` in any discovered scope declares `metadata.triggers`
- **THEN** the generator indexes it without any hardcoded allowlist of skill names or scopes

#### Scenario: Each entry carries name, path and terms

- **WHEN** the index is read
- **THEN** every entry exposes the skill name, the repo-relative path to its `SKILL.md`, and its declared trigger terms

### Requirement: Prompt-time injection of skill pointers

The `UserPromptSubmit` hook `.claude/hooks/inject-prompt-context.ts` SHALL, in addition to its Business Rules and Harness Rules blocks, load the skill trigger index, score the prompt against each indexed skill, and emit the highest-scoring matches as a separate labeled block with its own budget, so skills never compete for BR or HR slots.

#### Scenario: A prompt matching a declared term produces a pointer

- **WHEN** the user prompt contains a term declared in `metadata.triggers` of an indexed skill
- **THEN** the hook emits a skill block naming that skill's `SKILL.md` path

#### Scenario: Mentioning the skill by name is the strongest signal

- **WHEN** the prompt contains the skill's own name literally
- **THEN** that skill scores above any skill matched only by vocabulary terms, and is ranked first

#### Scenario: Short terms do not match

- **WHEN** a declared trigger term is shorter than four characters
- **THEN** it contributes nothing to the score, matching the existing keyword noise floor of the rule scorer

#### Scenario: The block is capped

- **WHEN** more than three indexed skills score above zero for one prompt
- **THEN** at most three pointers are emitted, ordered by descending score

### Requirement: The skill block injects pointers, never skill bodies

The skill block SHALL emit only the path of each matched `SKILL.md`, together with the terms that matched, and MUST NOT read or inject the body of any skill file. A skill body is orders of magnitude larger than a rule section, so injecting it on every prompt would consume the context the pointer is meant to protect.

#### Scenario: No skill body reaches the prompt

- **WHEN** the hook emits a skill block for a matched skill
- **THEN** the emitted text contains the skill's path and matched terms, and contains no content read from inside the skill file

#### Scenario: The block instructs the agent to read before answering

- **WHEN** the skill block is emitted
- **THEN** it states that the listed `SKILL.md` files must be read before answering on those topics

### Requirement: Fail-open degradation of the skill block

The skill block SHALL emit nothing and never throw when the index is absent, unreadable, invalid JSON, structurally malformed, or when no skill scores above zero. The hook MUST always exit zero so a prompt is never lost, matching the contract already honored by the Business Rules and Harness Rules blocks.

#### Scenario: Index absent

- **WHEN** `.claude/skills-triggers-index.json` does not exist
- **THEN** the hook emits no skill block, exits zero, and emits no stderr notice

#### Scenario: Index corrupt or malformed

- **WHEN** the index is unparseable JSON, or parses to a shape lacking the expected skills array
- **THEN** the hook emits no skill block and exits zero

#### Scenario: No skill matches

- **WHEN** no indexed skill scores above zero for the prompt
- **THEN** the hook emits no skill block

### Requirement: Business-rule and harness-rule injection are unchanged

The Business Rules and Harness Rules blocks SHALL remain byte-identical to their pre-change output for any given prompt and catalog state. Extracting the shared keyword-scoring primitive MUST be a pure refactor with no change to weights, to the four-character noise floor, to block ordering, or to the missing-index stderr notice for harness rules.

#### Scenario: Rule blocks are preserved with the skill index absent

- **WHEN** the hook runs with the skill index absent and a prompt that matches business and harness rules
- **THEN** its stdout is byte-identical to the output produced before this change

#### Scenario: The skill block is emitted last

- **WHEN** all three blocks match the same prompt
- **THEN** the order on stdout is business rules, then harness rules, then skills

### Requirement: Indexed skill roster excludes non-discriminating triggers

The seven orphaned root skills SHALL declare trigger vocabularies: `catalyst-business-rules-guard`, `catalyst-delegation`, `catalyst-langs`, `catalyst-query-dsl`, `catalyst-report-creator`, `catalyst-skill-creator` and `judgment-day`. The `typescript` skill MUST be excluded, because its real trigger is "any TypeScript file" and a keyword vocabulary for it would fire on nearly every prompt or on none.

#### Scenario: The seven skills are indexed

- **WHEN** the trigger index is generated after this change
- **THEN** it contains exactly those seven root skills

#### Scenario: typescript is not indexed

- **WHEN** the trigger index is generated
- **THEN** `.claude/skills/typescript/SKILL.md` has no `metadata.triggers` field and produces no entry

### Requirement: Commands reference the skill that governs them

A slash command whose governing skill declares that command as a trigger SHALL reference that skill's `SKILL.md` path in its own body, so the contract is declared in both directions and the command cannot be executed without the skill in context.

#### Scenario: The business-rules commands name their skill

- **WHEN** any of `.claude/commands/business-rules/{audit,check,document,promote}.md` is read
- **THEN** it references `.claude/skills/catalyst-business-rules-guard/SKILL.md`

### Requirement: Scope routing tables list every skill of their scope

The "Skills (Auto-invoke based on context)" table of a nested `CLAUDE.md` SHALL list every skill present in that scope's `.claude/skills/` directory. An incomplete table lies by omission, because the agent reads it as a closed catalog of the scope.

#### Scenario: The frontend table is complete

- **WHEN** `frontend/CLAUDE.md` routing table is compared against `frontend/.claude/skills/`
- **THEN** every skill directory has a row, including `catalyst-form-composer-auditor` and `spartan`

#### Scenario: The backend table is complete

- **WHEN** `backend/CLAUDE.md` routing table is compared against `backend/.claude/skills/`
- **THEN** every skill directory has a row, including `catalyst-cross-bounded-context-ports` and `catalyst-schema-migrations`

### Requirement: Competing skills declare their mutual boundary

Two skills that can fire on the same context SHALL each state in their `description` when the other one applies instead. Without that discriminator the model picks between them at random, which is the ambiguity failure documented in `catalyst-skill-creator`.

#### Scenario: Widget authoring and layout design cross-reference each other

- **WHEN** the descriptions of `catalyst-widget-creator` and `layout-design-system` are read
- **THEN** each names the other and states the condition that routes to it

### Requirement: Explore checks the archive before proposing options

The explore procedure SHALL require searching `openspec/changes/archive/*/design.md` and `openspec/changes/archive/*/proposal.md` for the topic's keywords before laying out any option, because the decision has often already been made and re-deriving it produces contradictions.

#### Scenario: The step exists in both copies of the procedure

- **WHEN** `.claude/skills/openspec-explore/SKILL.md` and `.claude/commands/opsx/explore.md` are read
- **THEN** both contain the archive-search step, placed before options are presented

#### Scenario: The step precedes option framing

- **WHEN** the explore procedure runs on a topic with prior archived decisions
- **THEN** the archive search happens before any alternative is proposed to the user
