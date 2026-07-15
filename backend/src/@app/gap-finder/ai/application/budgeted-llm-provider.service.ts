import { GapFinderCreateAiUsageHandler } from '@app/gap-finder/ai-usage';
import { uuid } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { isCriticalTask } from '../domain/criticality/critical-tasks';
import {
  BudgetExceededError,
  LlmDownError,
  LlmInvalidJsonError,
  LlmRateLimitedError,
} from '../domain/errors';
import {
  GAP_FINDER_LLM_TRANSPORT,
  LlmCapabilities,
  LlmJsonResponse,
  LlmProvider,
  LlmRequest,
  LlmResponse,
  LlmTransport,
  LlmUsage,
  ResolvedLlmRequest,
  ZodSchema,
} from '../domain/ports';
import { BudgetCheckService } from './budget-check.service';
import { CostCalculatorService } from './cost-calculator.service';
import { ResolveTaskConfigService } from './resolve-task-config.service';

interface DispatchResult {
  providerId: string;
  /** The model actually ECHOED by the transport/SDK response (may be a dated snapshot). */
  model: string;
  /** The model actually CONFIGURED for this dispatch (`ai_task_config` alias, primary or fallback — F2 fix). */
  configuredModel: string;
  result: { text: string; usage: LlmUsage; model: string; stopReason?: string };
}

/**
 * The mandatory `LlmProvider` (design D4) — bound to `GAP_FINDER_LLM_PROVIDER` in
 * `gap-finder.module.ts`. Consumers NEVER inject a transport directly; this is the ONLY
 * implementation, so a call can never bypass accounting/budget (BR-029). Flow: resolve
 * `ai_task_config` → criticality gate → budget check (non-critical only) → dispatch (+ one
 * fallback retry on `LlmDownError`/`LlmRateLimitedError`) → cost + persist `ai_usage` → return.
 */
@Injectable()
export class BudgetedLlmProviderService implements LlmProvider {
  readonly id = 'budgeted-llm-provider';
  readonly capabilities: LlmCapabilities = {
    jsonMode: true,
    webSearch: false,
    promptCache: false,
    batch: false,
  };

  private readonly logger = new Logger(BudgetedLlmProviderService.name);
  private readonly transportsByProviderId: Map<string, LlmTransport>;

  constructor(
    @Inject(GAP_FINDER_LLM_TRANSPORT) transports: LlmTransport[],
    private readonly resolveTaskConfig: ResolveTaskConfigService,
    private readonly budgetCheck: BudgetCheckService,
    private readonly costCalculator: CostCalculatorService,
    private readonly createAiUsageHandler: GapFinderCreateAiUsageHandler,
  ) {
    this.transportsByProviderId = new Map(
      transports.map((transport) => [transport.providerId, transport]),
    );
  }

  async complete(req: LlmRequest): Promise<LlmResponse> {
    return this.executeCall(req, false);
  }

  async completeJson<T>(req: LlmRequest, schema: ZodSchema<T>): Promise<LlmJsonResponse<T>> {
    const response = await this.executeCall(req, true);
    const parsed = schema.safeParse(this.parseJsonSafely(response.text));

    if (!parsed.success) {
      throw new LlmInvalidJsonError(req.task, parsed.error);
    }

    return { ...response, data: parsed.data };
  }

  private async executeCall(req: LlmRequest, jsonMode: boolean): Promise<LlmResponse> {
    const config = await this.resolveTaskConfig.resolve(req.task);
    const critical = isCriticalTask(req.task);

    if (!critical) {
      const budget = await this.budgetCheck.checkBudget();

      if (budget.exceeded) {
        this.logger.warn(
          `Task "${req.task}" blocked by budget cap (monthToDate=${budget.monthToDateUsd}, budget=${budget.budgetUsd}).`,
        );
        throw new BudgetExceededError(req.task, budget.monthToDateUsd, budget.budgetUsd ?? 0);
      }
    }

    const calledAt = new Date();
    const dispatch = await this.dispatchWithFallback(config, req, jsonMode);

    // F5 fix (defensive accounting): tokens were ALREADY spent by this point (the transport call
    // above succeeded) — a failure from here on must NEVER surface as a failure of the caller's
    // response. A `computeCost` failure (e.g. a DB read for `ai_price`) degrades to an honest
    // `costUsd: null`, exactly like "no price row found" — it's just as unable to price the call.
    let costUsd: number | null;

    try {
      costUsd = await this.costCalculator.computeCost(
        dispatch.providerId,
        dispatch.model,
        dispatch.configuredModel,
        dispatch.result.usage,
        calledAt,
      );
    } catch (error) {
      this.logger.warn(
        `Cost computation failed for task "${req.task}" — recording ai_usage with costUsd: null. ` +
          `${(error as Error).name}: ${(error as Error).message}.`,
      );
      costUsd = null;
    }

    try {
      await this.createAiUsageHandler.main(
        {
          id: uuid(),
          calledAt: calledAt.toISOString(),
          provider: dispatch.providerId,
          model: dispatch.model,
          task: req.task,
          inputTokens: dispatch.result.usage.inputTokens,
          outputTokens: dispatch.result.usage.outputTokens,
          cachedTokens: dispatch.result.usage.cachedTokens ?? null,
          costUsd,
          studyRunId: req.studyRunId ?? null,
          promptVersion: req.promptVersion,
        },
        undefined,
      );
    } catch (error) {
      // Honesty over silence: accounting failed for a call that DID consume tokens — say so loudly
      // (this is the scenario BR-029 exists to catch), but the caller's response must still land.
      this.logger.error(
        `ai_usage write FAILED for task "${req.task}" after a successful LLM call — tokens were ` +
          `spent but NOT recorded. ${(error as Error).name}: ${(error as Error).message}.`,
      );
    }

    return {
      text: dispatch.result.text,
      usage: dispatch.result.usage,
      providerId: dispatch.providerId,
      model: dispatch.model,
      costUsd,
      stopReason: dispatch.result.stopReason,
    };
  }

  private async dispatchWithFallback(
    config: {
      provider: string;
      model: string;
      fallback: { provider: string; model: string } | null;
    },
    req: LlmRequest,
    jsonMode: boolean,
  ): Promise<DispatchResult> {
    try {
      return await this.dispatchToProvider(config.provider, config.model, req, jsonMode);
    } catch (error) {
      const isRetryable = error instanceof LlmDownError || error instanceof LlmRateLimitedError;

      if (isRetryable && config.fallback) {
        return await this.dispatchToProvider(
          config.fallback.provider,
          config.fallback.model,
          req,
          jsonMode,
        );
      }

      throw error;
    }
  }

  private async dispatchToProvider(
    providerId: string,
    model: string,
    req: LlmRequest,
    jsonMode: boolean,
  ): Promise<DispatchResult> {
    const transport = this.transportsByProviderId.get(providerId);

    if (!transport) {
      throw new LlmDownError(
        providerId,
        new Error(`no LlmTransport registered for provider "${providerId}".`),
      );
    }

    if (jsonMode && !transport.capabilities.jsonMode) {
      throw new LlmDownError(providerId, new Error('transport does not support jsonMode.'));
    }

    const resolvedReq: ResolvedLlmRequest = {
      model,
      system: req.system,
      messages: req.messages,
      maxOutputTokens: req.maxOutputTokens,
      temperature: req.temperature,
      jsonMode,
    };
    const result = await transport.invoke(resolvedReq);

    return { providerId, model: result.model, configuredModel: model, result };
  }

  private parseJsonSafely(text: string): unknown {
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }
}
