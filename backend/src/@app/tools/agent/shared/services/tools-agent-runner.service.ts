import {
  ToolsAgentMajor,
  ToolsAgentRunStatusEnum,
  ToolsAgentVersion,
  ToolsAgentVersionStatusEnum,
} from '@api/graphql.js';
// The files and not the module barrels: their handlers import the barrel of these services, and
// the cycle leaves the classes declared after this one undefined.
import { toolsAgentCaseTable } from '@app/tools/agent-case/infrastructure/drizzle/tools-drizzle-agent-case.schema.js';
import { toolsAgentCorrectionTable } from '@app/tools/agent-correction/infrastructure/drizzle/tools-drizzle-agent-correction.schema.js';
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import { ToolsDrizzleAgentRunRepository } from '@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.repository.js';
import { toolsAgentRunTable } from '@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.schema.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import {
  TOOLS_AGENT_PROVIDERS,
  type ToolsAgentProvider,
  type ToolsAgentProviderAnswer,
  type ToolsAgentProviderRequest,
} from '@app/tools/agent/domain/index.js';
import { ToolsDrizzleAgentRepository } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.repository.js';
import { DRIZZLE_CONNECTION, uuid } from '@aurorajs.dev/core-back';
import {
  ToolsAgentRunError,
  type IToolsAgentRunner,
  type ToolsAgentCollectResult,
  type ToolsAgentDeferredRun,
  type ToolsAgentDefinition,
  type ToolsAgentRunOptions,
  type ToolsAgentRunResult,
  type ToolsAgentStreamEvent,
  type ToolsAgentUsage,
} from '@bridges/tools/agent/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { eq, inArray, or, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { toolsAgentRunError, toolsErrorName } from '../functions/tools-agent-run-error.function.js';
import {
  toolsBuildAgentProviderRequest,
  type ToolsAgentCapability,
} from '../functions/tools-build-agent-provider-request.function.js';
import { toolsRemoveAgentSecrets } from '../functions/tools-remove-agent-secrets.function.js';
import { toolsStripAgentNotStored } from '../functions/tools-strip-agent-not-stored.function.js';
import { toolsValidateAgentAnswer } from '../functions/tools-validate-agent-answer.function.js';
import { ToolsAgentMonthUsageService } from './tools-agent-month-usage.service.js';
import { ToolsAgentRegistryService } from './tools-agent-registry.service.js';
import { ToolsAgentStateService } from './tools-agent-state.service.js';

type Definition = ToolsAgentDefinition<any, any>;

/** What the monthly limit of a new call is read against. */
interface AgentBudget {
  agentId: string;
  monthlyTokenLimit?: number | null;
}

/** The version that runs, with what is needed to record its run. */
interface ResolvedRun {
  agent: string;
  major: ToolsAgentMajor;
  version: ToolsAgentVersion;
  isPinned: boolean;
}

interface PreparedRun extends ResolvedRun {
  provider: ToolsAgentProvider;
  request: ToolsAgentProviderRequest;
  /** The input as a run stores it. */
  record: unknown;
}

/**
 * Runs the version of an agent and writes one record per call that reaches a provider. The record
 * is written outside any transaction of the consumer, because the tokens are spent whatever the
 * consumer does next. Nothing of an input, an answer or a prompt goes to a log or an error.
 */
@Injectable()
export class ToolsAgentRunnerService implements Omit<
  IToolsAgentRunner,
  'recordFinal' | 'createCase'
> {
  private readonly logger = new Logger(ToolsAgentRunnerService.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: NodePgDatabase,
    private readonly agentRepository: ToolsDrizzleAgentRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly versionRepository: ToolsDrizzleAgentVersionRepository,
    private readonly runRepository: ToolsDrizzleAgentRunRepository,
    private readonly stateService: ToolsAgentStateService,
    private readonly monthUsageService: ToolsAgentMonthUsageService,
    private readonly registry: ToolsAgentRegistryService,
    @Inject(TOOLS_AGENT_PROVIDERS) private readonly providers: ToolsAgentProvider[],
  ) {}

  async run<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    input: NoInfer<TInput>,
    options?: ToolsAgentRunOptions,
  ): Promise<ToolsAgentRunResult<TOutput>> {
    const prepared = await this.prepare(definition, input, options);
    const startedAt = performance.now();

    let answer: ToolsAgentProviderAnswer;
    try {
      answer = await prepared.provider.generate(prepared.request);
    } catch (error) {
      throw await this.recordFailure(prepared, toolsAgentRunError(error), {
        durationMs: elapsed(startedAt),
      });
    }

    return this.settle<TOutput>(definition, prepared, answer, elapsed(startedAt));
  }

  async *stream<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    input: NoInfer<TInput>,
    options?: ToolsAgentRunOptions,
  ): AsyncGenerator<ToolsAgentStreamEvent<TOutput>> {
    const prepared = await this.prepare(definition, input, options, 'streaming');
    const startedAt = performance.now();
    let reported: { usage?: ToolsAgentUsage; model?: string } = {};
    let isRecorded = false;

    try {
      let answer: ToolsAgentProviderAnswer | undefined;
      for await (const event of prepared.provider.stream(prepared.request)) {
        if (event.type === 'text-delta') yield event;
        else if (event.type === 'usage') reported = event;
        else answer = event.answer;
      }
      if (!answer) {
        throw new ToolsAgentRunError('PROVIDER_FAILED', 'The stream ended without an answer');
      }

      isRecorded = true;
      const result = await this.settle<TOutput>(definition, prepared, answer, elapsed(startedAt));
      yield { type: 'complete', result };
    } catch (error) {
      if (isRecorded) throw error;
      isRecorded = true;
      const { code, message, usage, model } = toolsAgentRunError(error);
      throw await this.recordFailure(
        prepared,
        new ToolsAgentRunError(code, message, {
          usage: usage ?? reported.usage,
          model: model ?? reported.model,
        }),
        { durationMs: elapsed(startedAt) },
      );
    } finally {
      // Neither completed nor failed: the consumer stopped the iteration.
      if (!isRecorded) {
        await this.recordFailure(
          prepared,
          new ToolsAgentRunError(
            'PROVIDER_FAILED',
            'The consumer stopped the stream before the answer ended',
            reported,
          ),
          { durationMs: elapsed(startedAt) },
        );
      }
    }
  }

  async submit<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    input: NoInfer<TInput>,
    options?: ToolsAgentRunOptions,
  ): Promise<ToolsAgentDeferredRun> {
    const prepared = await this.prepare(definition, input, options, 'deferred');
    const runId = uuid();

    let reference: string;
    try {
      ({ reference } = await prepared.provider.submit(prepared.request, runId));
    } catch (error) {
      throw await this.recordFailure(prepared, toolsAgentRunError(error), { isDeferred: true });
    }

    await this.write(prepared, {
      id: runId,
      status: ToolsAgentRunStatusEnum.PENDING,
      isDeferred: true,
      deferredReference: reference,
    });

    return { reference, runId, version: versionOf(prepared) };
  }

  async collect<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    reference: string,
  ): Promise<ToolsAgentCollectResult<TOutput>> {
    const { runId, ...resolved } = await this.findDeferred(definition, reference);
    const provider = this.providerOf(resolved.version);

    // A failure here says nothing about the call: the run stays pending.
    const result = await provider.collect(reference).catch(async (cause: unknown) => {
      const error = toolsAgentRunError(cause);
      await this.stateService.recordRun(resolved, error);
      throw error;
    });
    if (result.status === 'PENDING') return { status: 'PENDING' };
    if (result.status === 'FAILED') {
      await this.stateService.recordRun(resolved, result.error);
      throw await this.finish(resolved, runId, result.error);
    }

    const { answer } = result;
    const { text, model, usage } = answer;
    let output: unknown;
    try {
      output = toolsValidateAgentAnswer(text, resolved.major.outputSchema);
    } catch (error) {
      const { code, message } = toolsAgentRunError(error);
      throw await this.finish(
        resolved,
        runId,
        new ToolsAgentRunError(code, message, { usage, model }),
      );
    }

    try {
      await this.finalize(runId, {
        status: ToolsAgentRunStatusEnum.COMPLETED,
        model,
        ...usage,
        output: await this.storedOutput(definition, resolved.major, output),
      });
    } catch (error) {
      throw this.recordError(resolved, error, { usage, model });
    }
    await this.stateService.recordRun(resolved);

    return {
      status: 'COMPLETED',
      output: output as TOutput,
      model,
      version: versionOf(resolved),
      runId,
      usage,
    };
  }

  async eraseRuns(
    documentReference: string,
    { transaction }: { transaction: unknown },
  ): Promise<void> {
    const tx = transaction as NodePgDatabase;
    const takesDocument = (input: AnyPgColumn) =>
      // PostgreSQL finds the document by its uuid in any case, without hyphens or in braces.
      sql`EXISTS (SELECT 1 FROM jsonb_path_query(${input}::jsonb, '$.*.reference') AS taken
        WHERE translate(lower(taken #>> '{}'), '{}-', '')
          = translate(lower(${documentReference}::text), '{}-', ''))`;

    // The runs first: their row locks make a collection in flight wait and then see the erasure.
    // By document and not by run: a consumer never learns the id of a run that failed.
    const erased = await tx
      .update(toolsAgentRunTable)
      .set({
        input: null,
        output: null,
        finalValues: null,
        error: null,
        deferredReference: null,
        erasedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .where(takesDocument(toolsAgentRunTable.input))
      .returning({ id: toolsAgentRunTable.id });

    const runIds = erased.map(({ id }) => id);
    await tx
      .delete(toolsAgentCorrectionTable)
      .where(inArray(toolsAgentCorrectionTable.runId, runIds));
    // A loaded case comes from no run, and its battery results hold readings of the document.
    await tx
      .delete(toolsAgentCaseTable)
      .where(
        or(inArray(toolsAgentCaseTable.runId, runIds), takesDocument(toolsAgentCaseTable.input)),
      );
  }

  /** Everything that can refuse a run before its provider is called. It writes nothing. */
  private async prepare(
    definition: Definition,
    input: unknown,
    options: ToolsAgentRunOptions = {},
    capability?: ToolsAgentCapability,
  ): Promise<PreparedRun> {
    const resolved = await this.resolve(definition, options.pinnedMinor);
    await this.assertBelowMonthlyLimit(resolved);
    const { major, version } = resolved;

    return {
      ...resolved,
      ...toolsBuildAgentProviderRequest({
        major,
        version,
        input,
        providers: this.providers,
        capability,
      }),
    };
  }

  /**
   * The active version of the major the code expects, read on each run, or the pinned one.
   *
   * @rule BR-TOOLS-AGENT-002
   */
  private async resolve(
    definition: Definition,
    pinnedMinor?: number,
  ): Promise<ResolvedRun & AgentBudget> {
    const { code, boundedContext } = definition;
    const agent = `${boundedContext}/${code}`;
    const row = await this.agentRepository.find({
      queryStatement: { where: { code: { eq: code }, boundedContext: { eq: boundedContext } } },
    });
    const major =
      row &&
      (await this.majorRepository.find({
        queryStatement: { where: { agentId: { eq: row.id }, number: { eq: definition.major } } },
      }));
    const isPinned = pinnedMinor !== undefined;
    const version =
      major &&
      (await this.versionRepository.find({
        queryStatement: {
          where: {
            majorId: { eq: major.id },
            ...(isPinned
              ? {
                  minor: { eq: pinnedMinor },
                  status: {
                    in: [ToolsAgentVersionStatusEnum.ACTIVE, ToolsAgentVersionStatusEnum.RETIRED],
                  },
                }
              : { status: { eq: ToolsAgentVersionStatusEnum.ACTIVE } }),
          },
        },
      }));

    if (!version) {
      throw new ToolsAgentRunError(
        'VERSION_NOT_FOUND',
        isPinned
          ? `The agent ${agent} has no version ${definition.major}.${pinnedMinor} that can run`
          : `The agent ${agent} has no active version of major ${definition.major}`,
      );
    }

    const { id: agentId, monthlyTokenLimit } = row;

    return { agent, agentId, monthlyTokenLimit, major, version, isPinned };
  }

  /**
   * Refuses a new call once the month reached the limit. It reads what finished runs wrote, so
   * calls that run at once can all pass and end above it.
   *
   * @rule BR-TOOLS-AGENT-008
   */
  private async assertBelowMonthlyLimit(run: ResolvedRun & AgentBudget): Promise<void> {
    const { agent, agentId, monthlyTokenLimit: limit } = run;
    if (limit === null || limit === undefined) return;

    const spent = await this.monthUsageService.total(agentId);
    if (spent < limit) return;

    throw new ToolsAgentRunError(
      'MONTHLY_LIMIT_REACHED',
      `The agent ${agent} reached its monthly limit of ${limit} tokens (${spent} spent)`,
    );
  }

  private async findDeferred(
    definition: Definition,
    reference: string,
  ): Promise<ResolvedRun & { runId: string }> {
    const agent = `${definition.boundedContext}/${definition.code}`;
    const run = await this.runRepository.find({
      queryStatement: { where: { deferredReference: { eq: reference } } },
    });
    const version = run && (await this.versionRepository.findById(run.versionId));
    const major = version && (await this.majorRepository.findById(version.majorId));
    const row = major && (await this.agentRepository.findById(major.agentId));

    // A run of another agent or major has another shape, so for this caller it is as unknown.
    if (
      row?.code !== definition.code ||
      row.boundedContext !== definition.boundedContext ||
      major.number !== definition.major
    ) {
      throw new ToolsAgentRunError(
        'UNKNOWN_REFERENCE',
        `No deferred run of the agent ${agent} holds the reference`,
      );
    }

    return { agent, major, version, isPinned: run.isPinned, runId: run.id };
  }

  private providerOf({ provider }: ToolsAgentVersion): ToolsAgentProvider {
    const adapter = this.providers.find((candidate) => candidate.name === provider);
    if (!adapter) {
      throw new ToolsAgentRunError(
        'PROVIDER_UNAVAILABLE',
        `The provider "${provider}" has no adapter in this installation`,
      );
    }

    return adapter;
  }

  /** Validates the answer of a finished call and records it, good or not. */
  private async settle<TOutput>(
    definition: Definition,
    prepared: PreparedRun,
    { text, model, usage }: ToolsAgentProviderAnswer,
    durationMs: number,
  ): Promise<ToolsAgentRunResult<TOutput>> {
    let output: unknown;
    try {
      output = toolsValidateAgentAnswer(text, prepared.major.outputSchema);
    } catch (error) {
      const { code, message } = toolsAgentRunError(error);
      throw await this.recordFailure(
        prepared,
        new ToolsAgentRunError(code, message, { usage, model }),
        { durationMs },
      );
    }

    let stored: unknown;
    try {
      stored = await this.storedOutput(definition, prepared.major, output);
    } catch (error) {
      throw this.recordError(prepared, error, { usage, model });
    }
    const runId = uuid();
    await this.write(prepared, {
      id: runId,
      status: ToolsAgentRunStatusEnum.COMPLETED,
      model,
      ...usage,
      durationMs,
      output: stored,
    });

    await this.stateService.recordRun(prepared);

    return {
      output: output as TOutput,
      model,
      version: versionOf(prepared),
      runId,
      usage,
    };
  }

  /** The answer as a run keeps it. */
  private async storedOutput(
    { boundedContext, code, major: number }: Definition,
    major: ToolsAgentMajor,
    output: unknown,
  ): Promise<unknown> {
    const registration = this.registry.find(boundedContext, code, number);

    return toolsStripAgentNotStored(
      await toolsRemoveAgentSecrets(output, registration),
      notStoredOf(major).output,
    );
  }

  /** Writes the record of a failed call and returns the error for the consumer. */
  private async recordFailure(
    prepared: PreparedRun,
    error: ToolsAgentRunError,
    call: { durationMs?: number; isDeferred?: boolean },
  ): Promise<ToolsAgentRunError> {
    await this.stateService.recordRun(prepared, error);
    try {
      await this.write(prepared, {
        id: uuid(),
        status: ToolsAgentRunStatusEnum.FAILED,
        model: error.model,
        ...error.usage,
        error: error.message,
        ...call,
      });
    } catch {
      // Logged by `write`. The consumer needs the cause of the failure more than this one.
    }

    return error;
  }

  private async write(
    prepared: PreparedRun,
    run: {
      id: string;
      status: ToolsAgentRunStatusEnum;
      model?: string;
      inputTokens?: number;
      outputTokens?: number;
      durationMs?: number;
      output?: unknown;
      error?: string;
      isDeferred?: boolean;
      deferredReference?: string;
    },
  ): Promise<void> {
    try {
      await this.runRepository.create({
        inputTokens: 0,
        outputTokens: 0,
        isDeferred: false,
        ...run,
        versionId: prepared.version.id,
        isPinned: prepared.isPinned,
        input: prepared.record,
      });
    } catch (error) {
      const { inputTokens = 0, outputTokens = 0, model } = run;
      throw this.recordError(prepared, error, {
        usage: { inputTokens, outputTokens },
        model,
      });
    }
  }

  /** Ends a deferred run that failed. */
  private async finish(
    resolved: ResolvedRun,
    runId: string,
    error: ToolsAgentRunError,
  ): Promise<ToolsAgentRunError> {
    try {
      await this.finalize(runId, {
        status: ToolsAgentRunStatusEnum.FAILED,
        model: error.model,
        ...error.usage,
        error: error.message,
      });
    } catch (recordFailure) {
      this.recordError(resolved, recordFailure);
    }

    return error;
  }

  /**
   * Writes the answer of a deferred run once: a finished run never changes, and an erased one
   * keeps its figures without getting content back.
   */
  private async finalize(
    runId: string,
    values: {
      status: ToolsAgentRunStatusEnum;
      model?: string;
      inputTokens?: number;
      outputTokens?: number;
      output?: unknown;
      error?: string;
    },
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [run] = await tx
        .select({ status: toolsAgentRunTable.status, erasedAt: toolsAgentRunTable.erasedAt })
        .from(toolsAgentRunTable)
        .where(eq(toolsAgentRunTable.id, runId))
        .for('update');
      if (run?.status !== ToolsAgentRunStatusEnum.PENDING) return;

      const { output, error, ...figures } = values;
      await tx
        .update(toolsAgentRunTable)
        .set({
          ...figures,
          ...(run.erasedAt ? {} : { output, error }),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(toolsAgentRunTable.id, runId));
    });
  }

  // Only the name of the failure: the message of a database error holds the values it was writing.
  private recordError(
    { agent }: ResolvedRun,
    error: unknown,
    answered?: { usage?: ToolsAgentUsage; model?: string },
  ): ToolsAgentRunError {
    const message = `A run of the agent ${agent} could not be recorded (${toolsErrorName(error)})`;
    this.logger.error(message);

    return new ToolsAgentRunError('RECORD_FAILED', message, answered);
  }
}

function notStoredOf(major: ToolsAgentMajor): { input: string[]; output: string[] } {
  return major.notStored as { input: string[]; output: string[] };
}

function versionOf({ major, version }: ResolvedRun): { id: string; number: string } {
  return { id: version.id, number: `${major.number}.${version.minor}` };
}

function elapsed(startedAt: number): number {
  return Math.round(performance.now() - startedAt);
}
