import { LlmProviderUnavailableError } from './llm-provider-unavailable.error';

/**
 * Thrown by `ResolveTaskConfigService` when there is no `ai_task_config` row for the task (F6
 * fix — previously this case mis-threw `LlmDownError(task, ...)`, mislabeling the TASK as if it
 * were a PROVIDER id in `LlmDownError.providerId`). Distinct from `LlmDownError`: a task with no
 * config row is not "a provider that is down" — it is "nothing configured to call at all".
 */
export class LlmTaskNotConfiguredError extends LlmProviderUnavailableError {
  constructor(
    public readonly task: string,
    public readonly cause?: unknown,
  ) {
    super(`No ai_task_config row for task "${task}".`);
    this.name = 'LlmTaskNotConfiguredError';
  }
}
