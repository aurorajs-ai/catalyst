import { GapFinderGetAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { LlmTaskNotConfiguredError } from '../domain/errors';

export interface ResolvedTaskConfig {
  provider: string;
  model: string;
  params: unknown;
  fallback: { provider: string; model: string; params?: unknown } | null;
}

/**
 * Resolves `ai_task_config` by task (design D4, step 1). Uses the GET (list) handler with a
 * bounded `where`/`limit: 1` rather than the generated FIND handler — FIND throws
 * `NotFoundException` on a miss, and "no config for this task" is an expected, typed-error case
 * here (`LlmTaskNotConfiguredError`, F6 fix — previously mis-thrown as `LlmDownError(task, ...)`,
 * mislabeling the task as a provider id), not an exceptional one. Mirrors `LaunchStudyHandler`'s
 * `resolveExistingRecentStudy` Get-handler-plus-destructure style.
 */
@Injectable()
export class ResolveTaskConfigService {
  constructor(private readonly getAiTaskConfigsHandler: GapFinderGetAiTaskConfigsHandler) {}

  async resolve(task: string, handlerMeta?: HandlerMeta): Promise<ResolvedTaskConfig> {
    const rows = await this.getAiTaskConfigsHandler.main(
      { where: { task: { eq: task } }, limit: 1 },
      undefined,
      handlerMeta,
    );
    const [config] = rows;

    if (!config) {
      throw new LlmTaskNotConfiguredError(task);
    }

    return {
      provider: config.provider,
      model: config.model,
      params: config.params ?? null,
      fallback: config.fallback ?? null,
    };
  }
}
