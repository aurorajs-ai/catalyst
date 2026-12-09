# Spec Delta

## MODIFIED Requirements

### Requirement: Propose-time harness-rule conflict detection

`openspec/config.yaml` MUST extend the keys OpenSpec actually injects into artifact generation — the `context:` block and the `rules.proposal` list — with Harness Rules guidance (artifact generation reads only `schema`/`context`/`rules`; `operations` feeds only the apply and archive workflows, and an unknown top-level key such as `harness_rules:` is ignored and would be inert). The guidance MUST instruct that, during the propose workflow (`/openspec-propose`), the agent loads `blueprint/harness-rules-index.json`, finds active HR rules whose `byPath` matches the change's file paths, and records a `## Harness rules applicable` section in the proposal declaring COMPLY / VIOLATE / DEROGATE per rule, halting only when the approach VIOLATES a blocking HR. The Business Rules guidance that `context` and `rules` give to artifact generation MUST be preserved; the post-archive `/business-rules:promote` step lives in `operations.archive.guidance` (see the `sdd-workflow-integration` capability), not in `rules.tasks`.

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
- **THEN** the Business Rules `context` and the `rules.proposal`, `rules.design` and `rules.specs` entries are unchanged and the `## Business rules affected` requirement still applies

#### Scenario: BR promote step reaches the archive workflow

- **WHEN** `openspec instructions archive --change <name> --json` runs
- **THEN** its `operationGuidance` carries the `/business-rules:promote` step, and `rules.tasks` carries no entry that schedules it as a task
