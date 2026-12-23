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
  type ToolsAgentDocument,
  type ToolsAgentMessage,
  type ToolsAgentRunOptions,
  type ToolsAgentRunResult,
  type ToolsAgentStreamEvent,
  type ToolsAgentUsage,
} from '@bridges/tools/agent/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { eq, inArray } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { toolsBuildAgentOutputSchema } from '../functions/tools-build-agent-output-schema.function.js';
import { toolsCheckAgentInput } from '../functions/tools-check-agent-input.function.js';
import type { ToolsAgentInputFields } from '../functions/tools-check-agent-template.function.js';
import { toolsCompileAgentTemplate } from '../functions/tools-render-agent-template.function.js';
import { toolsStripAgentNotStored } from '../functions/tools-strip-agent-not-stored.function.js';
import { toolsValidateAgentAnswer } from '../functions/tools-validate-agent-answer.function.js';
import { ToolsAgentMonthUsageService } from './tools-agent-month-usage.service.js';
import { ToolsAgentStateService } from './tools-agent-state.service.js';

type Definition = ToolsAgentDefinition<any, any>;
type Capability = 'streaming' | 'deferred';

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
export class ToolsAgentRunnerService implements IToolsAgentRunner {
  private readonly logger = new Logger(ToolsAgentRunnerService.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: NodePgDatabase,
    private readonly agentRepository: ToolsDrizzleAgentRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly versionRepository: ToolsDrizzleAgentVersionRepository,
    private readonly runRepository: ToolsDrizzleAgentRunRepository,
    private readonly stateService: ToolsAgentStateService,
    private readonly monthUsageService: ToolsAgentMonthUsageService,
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
      throw await this.recordFailure(prepared, toRunError(error), {
        durationMs: elapsed(startedAt),
      });
    }

    return this.settle<TOutput>(prepared, answer, elapsed(startedAt));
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
      const result = await this.settle<TOutput>(prepared, answer, elapsed(startedAt));
      yield { type: 'complete', result };
    } catch (error) {
      if (isRecorded) throw error;
      isRecorded = true;
      const { code, message, usage, model } = toRunError(error);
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
      throw await this.recordFailure(prepared, toRunError(error), { isDeferred: true });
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
    const result = await provider.collect(reference).catch((error: unknown) => {
      throw toRunError(error);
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
      const { code, message } = toRunError(error);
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
        output: toolsStripAgentNotStored(output, notStoredOf(resolved.major).output),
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

  async eraseRuns(runIds: string[], { transaction }: { transaction: unknown }): Promise<void> {
    if (runIds.length === 0) return;
    const tx = transaction as NodePgDatabase;

    // The runs first: their row locks make a collection in flight wait and then see the erasure.
    await tx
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
      .where(inArray(toolsAgentRunTable.id, runIds));
    await tx
      .delete(toolsAgentCorrectionTable)
      .where(inArray(toolsAgentCorrectionTable.runId, runIds));
    await tx.delete(toolsAgentCaseTable).where(inArray(toolsAgentCaseTable.runId, runIds));
  }

  /** Everything that can refuse a run before its provider is called. It writes nothing. */
  private async prepare(
    definition: Definition,
    input: unknown,
    options: ToolsAgentRunOptions = {},
    capability?: Capability,
  ): Promise<PreparedRun> {
    const resolved = await this.resolve(definition, options.pinnedMinor);
    const { major, version } = resolved;
    await this.assertBelowMonthlyLimit(resolved);
    const fields = major.inputDefinition as ToolsAgentInputFields;
    toolsCheckAgentInput(input, fields);

    const values = input as Record<string, unknown>;
    const record = { ...values };
    const documents: ToolsAgentDocument[] = [];
    const history: ToolsAgentMessage[] = [];
    for (const [name, field] of Object.entries(fields)) {
      if (!values[name]) continue;
      if (field.type === 'conversation') history.push(...(values[name] as ToolsAgentMessage[]));
      if (field.type === 'document') {
        const document = values[name] as ToolsAgentDocument;
        documents.push(document);
        record[name] = { mediaType: document.mediaType, reference: document.reference ?? null };
      }
    }

    const provider = this.providerOf(version);
    assertCapabilities(provider, version.effort, documents.length > 0, capability);

    return {
      ...resolved,
      provider,
      record: toolsStripAgentNotStored(record, notStoredOf(major).input),
      request: {
        model: version.model,
        effort: version.effort,
        maxTokens: version.maxTokens,
        system: version.systemPrompt,
        history,
        documents: documents.map(({ mediaType, content }) => ({ mediaType, content })),
        text: toolsCompileAgentTemplate(version.messageTemplate)(values),
        outputSchema: toolsBuildAgentOutputSchema(
          major.outputSchema,
          version.descriptions as Record<string, string>,
        ),
      },
    };
  }

  /** The active version of the major the code expects, read on each run, or the pinned one. */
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
    prepared: PreparedRun,
    { text, model, usage }: ToolsAgentProviderAnswer,
    durationMs: number,
  ): Promise<ToolsAgentRunResult<TOutput>> {
    let output: unknown;
    try {
      output = toolsValidateAgentAnswer(text, prepared.major.outputSchema);
    } catch (error) {
      const { code, message } = toRunError(error);
      throw await this.recordFailure(
        prepared,
        new ToolsAgentRunError(code, message, { usage, model }),
        { durationMs },
      );
    }

    const runId = uuid();
    await this.write(prepared, {
      id: runId,
      status: ToolsAgentRunStatusEnum.COMPLETED,
      model,
      ...usage,
      durationMs,
      output: toolsStripAgentNotStored(output, notStoredOf(prepared.major).output),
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
    const message = `A run of the agent ${agent} could not be recorded (${nameOf(error)})`;
    this.logger.error(message);

    return new ToolsAgentRunError('RECORD_FAILED', message, answered);
  }
}

function assertCapabilities(
  { name, capabilities }: ToolsAgentProvider,
  effort: string,
  hasDocuments: boolean,
  capability?: Capability,
): void {
  const missing = [
    hasDocuments && !capabilities.documents && 'documents',
    capability && !capabilities[capability] && capability,
    !capabilities.effortLevels.includes(effort) && `effort "${effort}"`,
  ].filter(Boolean);

  if (missing.length > 0) {
    throw new ToolsAgentRunError(
      'UNSUPPORTED',
      `The provider "${name}" does not support ${missing.join(', ')}`,
    );
  }
}

function toRunError(error: unknown): ToolsAgentRunError {
  return error instanceof ToolsAgentRunError
    ? error
    : new ToolsAgentRunError('PROVIDER_FAILED', `The provider call failed (${nameOf(error)})`);
}

function nameOf(error: unknown): string {
  return error instanceof Error ? error.name : typeof error;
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
