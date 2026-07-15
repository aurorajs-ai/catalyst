# task-model-selector Specification

## Purpose
TBD - created by archiving change add-gap-finder-ai-costs-view. Update Purpose after archive.

## Requirements

### Requirement: The selector edits the task→provider/model map via the generated CRUD mutation

The `task-model-selector` component SHALL render, per `ai_task_config` returned by `gapFinderAiCosts`, its task name, its current-month cost and mono unit cost, and an editable model `select`; on change it MUST persist the new `provider`/`model` through the generated `gapFinderUpdateAiTaskConfigById` mutation (input `GapFinderUpdateAiTaskConfigByIdInput` from `@api/graphql`) gated by the existing `gapFinder.aiTaskConfig.update` permission — no new write permission is introduced. The selector MUST show the copy «el cambio aplica a los estudios siguientes» (the middleware resolves `ai_task_config` per call, so the change is effective for the next study, not retroactive).

#### Scenario: Changing the model persists via the CRUD mutation

- **WHEN** the operator picks a different model for a task
- **THEN** `gapFinderUpdateAiTaskConfigById` is invoked with the config `id` and the new provider/model, gated by `gapFinder.aiTaskConfig.update`

#### Scenario: The edit is rejected without the write permission

- **WHEN** a user lacking `gapFinder.aiTaskConfig.update` attempts the edit
- **THEN** the mutation is rejected (401/403) and the task config is unchanged

### Requirement: The edit refetches rather than updating optimistically

On a successful edit the selector SHALL trigger a refetch of `gapFinderAiCosts` rather than updating the displayed config optimistically, so a config that fails to persist is never shown as applied and the per-task cost/unit figures stay consistent with server truth. A refetch that fails after a successful mutation MUST fall to the shell error state (honest) rather than leaving the view silently inconsistent.

#### Scenario: A successful edit shows server truth after refetch

- **WHEN** the mutation succeeds
- **THEN** the view refetches `gapFinderAiCosts` and renders the task's new provider/model with its recomputed cost, not an optimistic guess

#### Scenario: A failed refetch surfaces an error, not an inconsistent view

- **WHEN** the mutation succeeds but the subsequent refetch fails
- **THEN** the view enters its error state, never showing the old cost against the new model silently

### Requirement: Available models come from the priced tariff, never fabricated

The model `select` SHALL offer the available models derived from the DISTINCT `(provider, model)` rows of `ai_price` (the tariff is the catalogue of priced models), so the operator cannot route a task to a model with no active price (which would produce `costUsd: null` on every call). When `ai_price` holds no rows, the `select` MUST offer only the task's current model — never a fabricated alternative — without blocking the view.

#### Scenario: Options are the priced models

- **WHEN** `ai_price` holds three distinct `(provider, model)` rows
- **THEN** the `select` offers exactly those three models as options

#### Scenario: An empty tariff offers only the current model

- **WHEN** `ai_price` has no rows
- **THEN** the `select` shows only the task's current model and offers no fabricated alternatives, and the view still renders
