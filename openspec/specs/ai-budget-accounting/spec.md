# ai-budget-accounting Specification

## Purpose
TBD - created by archiving change add-gap-finder-ai-layer. Update Purpose after archive.

## Requirements

### Requirement: Every token-consuming call records ai_usage

The middleware SHALL persist an `ai_usage` row for every LLM call that returns usage data, without exception, capturing `calledAt`, `provider`, `model`, `task`, `inputTokens`, `outputTokens`, `cachedTokens`, `costUsd`, `studyRunId`, and `promptVersion` via the generated `GapFinderCreateAiUsageHandler.main(fields, handlerMeta)`. Accounting is not optional and applies to critical tasks too; only a call that never reached the provider (missing config, budget-blocked, transport down with no fallback) writes no row.

#### Scenario: Successful call is accounted

- **WHEN** a transport returns a response with usage
- **THEN** the middleware writes an `ai_usage` row with the resolved provider, model, task, tokens, cost, studyRunId, and promptVersion

#### Scenario: Invalid JSON still accounts the consumed tokens

- **WHEN** the model returns usage but its text fails zod validation
- **THEN** the middleware writes the `ai_usage` row first, then throws `LlmInvalidJsonError` (the tokens were consumed, so they are recorded)

#### Scenario: A call that never reached the provider writes no row

- **WHEN** the budget check blocks the call, or `ai_task_config` has no row for the task
- **THEN** no `ai_usage` row is written (nothing was consumed) and the block/miss is logged

### Requirement: Monthly budget lives in tools key-value, editable without redeploy

The monthly budget SHALL be read from the tools key-value key `gapFinder.ai.monthlyBudgetUsd` (type NUMBER), seeded at boot via `TOOLS_KEY_VALUE_SEEDER` with `value: null` and a description (never overwriting an operator-set value). When the key is null or absent, the check MUST fall back to the `AI_MONTHLY_BUDGET_USD` env var as the default; when neither is configured, the check MUST fail-open (do not block) and log a warning.

#### Scenario: Operator value takes precedence over env

- **WHEN** an operator sets `gapFinder.ai.monthlyBudgetUsd` to a value
- **THEN** the budget check uses that value, ignoring `AI_MONTHLY_BUDGET_USD`

#### Scenario: Env default until the key is set

- **WHEN** the key-value is null and `AI_MONTHLY_BUDGET_USD` is set
- **THEN** the check uses the env value as the budget

#### Scenario: No budget configured fails open with a warning

- **WHEN** neither the key-value nor the env var yields a valid number
- **THEN** the check does not block the call and logs a warning (a misconfigured cap must not silently break studies)

### Requirement: Hard cap blocks non-critical tasks before executing

The middleware SHALL compute the month-to-date `SUM(costUsd)` over `ai_usage` (rows with `calledAt` inside the current UTC month and `deletedAt IS NULL`) and, for NON-critical tasks only, MUST throw `BudgetExceededError` BEFORE calling the provider when month-to-date is greater than or equal to the budget. Critical tasks skip the cap but still record `ai_usage`.

#### Scenario: Non-critical task blocked over budget

- **WHEN** a non-critical task is requested and month-to-date cost is at or above the budget
- **THEN** the middleware throws `BudgetExceededError` without calling the provider and without writing an `ai_usage` row

#### Scenario: Critical task proceeds over budget but is accounted

- **WHEN** a task listed in `CRITICAL_TASKS` is requested and month-to-date cost is at or above the budget
- **THEN** the middleware executes the call anyway and records the `ai_usage` row (the cap does not kill critical tasks; accounting still applies)

### Requirement: Task criticality is an in-code catalog defaulting to non-critical

Task criticality SHALL be defined by an in-code catalog (`CRITICAL_TASKS: Set<string>`), with every task not listed treated as non-critical. In v1 the catalog is empty (the sole task, peer-curation, is non-critical) and changing criticality MUST require a code change reviewed through a PR, not a runtime data flag.

#### Scenario: Unknown task is non-critical

- **WHEN** the middleware evaluates a task absent from `CRITICAL_TASKS`
- **THEN** it treats the task as non-critical and subjects it to the hard cap

### Requirement: Cost resolved from ai_price, rounded to scale, null when absent

The cost SHALL be computed from the latest applicable `ai_price` row (`provider`, `model`, greatest `validFrom` ≤ `calledAt`) as `tokens/1e6 × perMtok` summed over input/output/cached, and MUST be rounded to scale `[12,6]` before persisting. When no `ai_price` row applies, `costUsd` MUST be persisted as `null` (honest missing-data), never a fabricated `0`.

#### Scenario: Cost rounded before persist

- **WHEN** the raw computed cost has more than six decimal places
- **THEN** it is rounded to six decimals before being written to `ai_usage.costUsd` (avoiding the decimal-precision persist failure)

#### Scenario: Missing price yields null cost

- **WHEN** there is no `ai_price` row for the provider/model at `calledAt`
- **THEN** `costUsd` is persisted as `null`, and the month-to-date sum ignores that row rather than counting a fabricated zero
