import {
  ToolsAgentBatteryRun,
  ToolsAgentBatteryRunStatusEnum,
  ToolsAgentCase,
  ToolsAgentMajor,
  ToolsAgentVersion,
} from '@api/graphql.js';
// The files and not the module barrels: see the runner.
import { ToolsDrizzleAgentBatteryResultRepository } from '@app/tools/agent-battery-result/infrastructure/drizzle/tools-drizzle-agent-battery-result.repository.js';
import { ToolsDrizzleAgentBatteryRunRepository } from '@app/tools/agent-battery-run/infrastructure/drizzle/tools-drizzle-agent-battery-run.repository.js';
import { toolsAgentBatteryRunTable } from '@app/tools/agent-battery-run/infrastructure/drizzle/tools-drizzle-agent-battery-run.schema.js';
import { ToolsDrizzleAgentCaseRepository } from '@app/tools/agent-case/infrastructure/drizzle/tools-drizzle-agent-case.repository.js';
import { toolsAgentCaseTable } from '@app/tools/agent-case/infrastructure/drizzle/tools-drizzle-agent-case.schema.js';
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import { TOOLS_AGENT_PROVIDERS, type ToolsAgentProvider } from '@app/tools/agent/domain/index.js';
import { ToolsDrizzleAgentRepository } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.repository.js';
import { DRIZZLE_CONNECTION, uuid } from '@aurorajs.dev/core-back';
import { ToolsAgentRunError, type ToolsAgentRegistration } from '@bridges/tools/agent/index.js';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { and, eq, inArray, ne } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { toolsAgentRunError, toolsErrorName } from '../functions/tools-agent-run-error.function.js';
import { toolsBuildAgentProviderRequest } from '../functions/tools-build-agent-provider-request.function.js';
import type { ToolsAgentInputFields } from '../functions/tools-check-agent-template.function.js';
import { toolsCompareAgentBatteryHits } from '../functions/tools-compare-agent-battery-hits.function.js';
import {
  toolsCompareAgentValues,
  type ToolsAgentValueComparators,
} from '../functions/tools-compare-agent-values.function.js';
import { toolsRemoveAgentSecrets } from '../functions/tools-remove-agent-secrets.function.js';
import {
  toolsRetryAgentCall,
  toolsRunWithLimit,
} from '../functions/tools-run-agent-battery-calls.function.js';
import { toolsStripAgentNotStored } from '../functions/tools-strip-agent-not-stored.function.js';
import { toolsValidateAgentAnswer } from '../functions/tools-validate-agent-answer.function.js';
import { ToolsAgentRegistryService } from './tools-agent-registry.service.js';

/**
 * Provider calls of one battery at once. An answer takes some seconds, so four calls stay under the
 * 50 requests a minute of the lowest Anthropic tier and leave room for the live runs of the same
 * account.
 */
const CONCURRENT_CALLS = 4;

interface Execution {
  agentCaseId: string;
  versionId: string;
  repetition: number;
  output?: unknown;
  hits?: Record<string, boolean> | null;
  inputTokens: number;
  outputTokens: number;
  durationMs?: number | null;
  error?: string | null;
}

/**
 * Runs the battery of a candidate version. It calls the providers as a run does, but leaves no run,
 * spends none of the monthly limit and touches neither the state of the agent nor any correction.
 * No input, answer or prompt goes to a log.
 *
 * Batteries run inside this process, so that Redis stays optional: one at a time, in the order they
 * were started, and none survives a restart.
 */
@Injectable()
export class ToolsAgentBatteryService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ToolsAgentBatteryService.name);
  /** Ends when the last battery handed over has ended. It never rejects. */
  private last: Promise<void> = Promise.resolve();

  /** Waits before a call a busy provider did not answer is made again. Over two minutes in all. */
  retryDelaysMs: readonly number[] = [5_000, 10_000, 20_000, 40_000, 60_000];

  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: NodePgDatabase,
    private readonly batteryRunRepository: ToolsDrizzleAgentBatteryRunRepository,
    private readonly batteryResultRepository: ToolsDrizzleAgentBatteryResultRepository,
    private readonly caseRepository: ToolsDrizzleAgentCaseRepository,
    private readonly agentRepository: ToolsDrizzleAgentRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly versionRepository: ToolsDrizzleAgentVersionRepository,
    private readonly registry: ToolsAgentRegistryService,
    @Inject(TOOLS_AGENT_PROVIDERS) private readonly providers: ToolsAgentProvider[],
  ) {}

  /**
   * Another instance may be running some of these. It writes its results when it ends, over the
   * failure written here.
   */
  async onApplicationBootstrap(): Promise<void> {
    const failed = await this.db
      .update(toolsAgentBatteryRunTable)
      .set(failure())
      .where(
        inArray(toolsAgentBatteryRunTable.status, [
          ToolsAgentBatteryRunStatusEnum.PENDING,
          ToolsAgentBatteryRunStatusEnum.RUNNING,
        ]),
      )
      .returning({ id: toolsAgentBatteryRunTable.id });
    if (failed.length > 0) {
      this.logger.log(`${failed.length} agent batteries left unfinished were marked as failed`);
    }
  }

  /** Hands a recorded battery over and returns at once. It runs when the ones before it end. */
  start(batteryRunId: string): void {
    this.last = this.last
      .then(() => this.execute(batteryRunId))
      .catch((error) => this.abandon(batteryRunId, error));
  }

  /** The results are written once, all together, when the last call ends. */
  async execute(batteryRunId: string): Promise<void> {
    const battery = await this.batteryRunRepository.findById(batteryRunId);
    // Gone with its candidate.
    if (!battery) return;
    await this.batteryRunRepository.updateById({
      id: batteryRunId,
      status: ToolsAgentBatteryRunStatusEnum.RUNNING,
      // Another instance that booted may have failed it while it waited.
      finishedAt: null,
    });

    const major = await this.majorRepository.findById(battery.majorId);
    const agent = await this.agentRepository.findById(major.agentId);
    const registration = this.registry.find(agent.boundedContext, agent.code, major.number);
    const versions: ToolsAgentVersion[] = [];
    for (const id of [battery.candidateVersionId, battery.activeVersionId]) {
      if (id) versions.push(await this.versionRepository.findById(id));
    }
    const cases = await this.caseRepository.get({
      queryStatement: {
        where: { majorId: { eq: major.id } },
        order: [{ field: 'rowId', dir: 'asc' }],
      },
    });

    const tasks = cases.flatMap((testCase) => {
      // Prepared once, for both versions and every repetition.
      let input: Promise<unknown> | undefined;
      const prepare = () => (input ??= this.prepareInput(testCase, major, registration));

      return versions.flatMap((version) =>
        Array.from({ length: battery.repetitions }, (_, index) => async () => {
          const isAlive = await this.batteryRunRepository.findById(batteryRunId);
          if (!isAlive) return null;
          const execution = await this.call(testCase, major, version, registration, prepare);
          return { ...execution, repetition: index + 1 };
        }),
      );
    });
    const executions = await toolsRunWithLimit(tasks, CONCURRENT_CALLS);

    await this.save(
      batteryRunId,
      executions.filter((execution) => execution !== null),
    );
  }

  /** Ends a battery that could not finish. A finished one does not change. */
  async fail(batteryRunId: string): Promise<void> {
    await this.db
      .update(toolsAgentBatteryRunTable)
      .set(failure())
      .where(
        and(
          eq(toolsAgentBatteryRunTable.id, batteryRunId),
          ne(toolsAgentBatteryRunTable.status, ToolsAgentBatteryRunStatusEnum.COMPLETED),
        ),
      );
  }

  // Only the name of an error is logged: the message of a database one holds the values it wrote.
  private async abandon(batteryRunId: string, error: unknown): Promise<void> {
    this.logger.error(`The agent battery ${batteryRunId} failed (${toolsErrorName(error)})`);
    try {
      await this.fail(batteryRunId);
    } catch (failure) {
      this.logger.error(
        `The agent battery ${batteryRunId} could not be ended (${toolsErrorName(failure)})`,
      );
    }
  }

  /** The input of a case as a run would receive it, with the content of its documents. */
  private async prepareInput(
    testCase: ToolsAgentCase,
    major: ToolsAgentMajor,
    registration: ToolsAgentRegistration | undefined,
  ): Promise<unknown> {
    try {
      let input = testCase.input as Record<string, any> | null;
      if (!input) {
        if (!registration?.prepareInput) throw unusable('The agent registers no prepareInput');
        input = (await registration.prepareInput(testCase.startingData)) as Record<string, any>;
      }

      const prepared = { ...input };
      const fields = major.inputDefinition as ToolsAgentInputFields;
      for (const [name, field] of Object.entries(fields)) {
        const document = prepared[name];
        if (field.type !== 'document' || !document || document.content) continue;
        if (!registration?.readDocument) throw unusable('The agent registers no readDocument');
        prepared[name] = await registration.readDocument(document.reference);
      }

      return prepared;
    } catch (error) {
      if (error instanceof ToolsAgentRunError) throw error;
      // The consumer's error may quote what it was reading.
      throw unusable(`The input of the case could not be prepared (${toolsErrorName(error)})`);
    }
  }

  /** One execution of one case by one version. A failure is the result, never thrown. */
  private async call(
    testCase: ToolsAgentCase,
    major: ToolsAgentMajor,
    version: ToolsAgentVersion,
    registration: ToolsAgentRegistration | undefined,
    prepare: () => Promise<unknown>,
  ): Promise<Omit<Execution, 'repetition'>> {
    const ids = { agentCaseId: testCase.id, versionId: version.id };
    let durationMs: number | undefined;
    let usage = { inputTokens: 0, outputTokens: 0 };

    try {
      const { provider, request } = toolsBuildAgentProviderRequest({
        major,
        version,
        input: await prepare(),
        providers: this.providers,
      });
      const answer = await toolsRetryAgentCall(async () => {
        const startedAt = performance.now();
        try {
          return await provider.generate(request);
        } catch (error) {
          throw toolsAgentRunError(error);
        } finally {
          durationMs = Math.round(performance.now() - startedAt);
        }
      }, this.retryDelaysMs);
      usage = answer.usage;
      const output = await toolsRemoveAgentSecrets(
        toolsValidateAgentAnswer(answer.text, major.outputSchema),
        registration,
      );
      const { hits } = toolsCompareAgentValues({
        expected: testCase.expectedValues,
        actual: output,
        comparators: major.comparators as ToolsAgentValueComparators,
      });
      const { output: notStored } = major.notStored as { output: string[] };

      return {
        ...ids,
        ...usage,
        durationMs,
        hits,
        output: toolsStripAgentNotStored(output, notStored),
      };
    } catch (error) {
      const failure = toolsAgentRunError(error);

      return { ...ids, ...(failure.usage ?? usage), durationMs, error: failure.message };
    }
  }

  /**
   * Writes the results and the verdict in one transaction. A battery whose candidate was deleted no longer exists, and a case deleted meanwhile leaves
   * nothing of its data behind.
   */
  private async save(batteryRunId: string, executions: Execution[]): Promise<void> {
    await this.db.transaction(async (transaction) => {
      const [battery] = (await transaction
        .select()
        .from(toolsAgentBatteryRunTable)
        .where(eq(toolsAgentBatteryRunTable.id, batteryRunId))
        .for('update')) as unknown as ToolsAgentBatteryRun[];
      if (!battery) return;

      const caseIds = [...new Set(executions.map((execution) => execution.agentCaseId))];
      // Locked until the commit, so a case cannot be deleted between this read and the insert.
      const existing = new Set(
        caseIds.length === 0
          ? []
          : (
              await transaction
                .select({ id: toolsAgentCaseTable.id })
                .from(toolsAgentCaseTable)
                .where(inArray(toolsAgentCaseTable.id, caseIds))
                .for('share')
            ).map(({ id }) => id),
      );
      const results = executions.filter((execution) => existing.has(execution.agentCaseId));

      for (const result of results) {
        await this.batteryResultRepository.create(
          { id: uuid(), batteryRunId, ...result },
          { createOptions: { transaction } },
        );
      }

      const hasPassed = battery.activeVersionId
        ? toolsCompareAgentBatteryHits({
            results,
            candidateVersionId: battery.candidateVersionId,
            activeVersionId: battery.activeVersionId,
            threshold: battery.threshold,
          }).hasPassed
        : null;
      await transaction
        .update(toolsAgentBatteryRunTable)
        .set({
          status: ToolsAgentBatteryRunStatusEnum.COMPLETED,
          hasPassed,
          finishedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(toolsAgentBatteryRunTable.id, batteryRunId));
    });
  }
}

/** What a battery that cannot finish is set to. */
function failure() {
  return {
    status: ToolsAgentBatteryRunStatusEnum.FAILED,
    finishedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function unusable(message: string): ToolsAgentRunError {
  return new ToolsAgentRunError('INVALID_INPUT', message);
}
