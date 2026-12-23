import { ToolsAgentCorrectionStatusEnum, ToolsAgentRunStatusEnum } from '@api/graphql.js';
// The files and not the module barrels: see the runner.
import { ToolsDrizzleAgentCorrectionRepository } from '@app/tools/agent-correction/infrastructure/drizzle/tools-drizzle-agent-correction.repository.js';
import { toolsAgentCorrectionTable } from '@app/tools/agent-correction/infrastructure/drizzle/tools-drizzle-agent-correction.schema.js';
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import { ToolsDrizzleAgentRunRepository } from '@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.repository.js';
import { toolsAgentRunTable } from '@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.schema.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import { ToolsDrizzleAgentRepository } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.repository.js';
import { DRIZZLE_CONNECTION, uuid } from '@aurorajs.dev/core-back';
import { ToolsAgentRunError, type ToolsAgentDefinition } from '@bridges/tools/agent/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, ne } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { toolsCheckAgentValues } from '../functions/tools-check-agent-values.function.js';
import {
  toolsCompareAgentValues,
  type ToolsAgentValueComparators,
} from '../functions/tools-compare-agent-values.function.js';
import { toolsRemoveAgentSecrets } from '../functions/tools-remove-agent-secrets.function.js';
import { toolsStripAgentNotStored } from '../functions/tools-strip-agent-not-stored.function.js';
import { ToolsAgentRegistryService } from './tools-agent-registry.service.js';

/** Takes the values a person accepted for a run and leaves its differences to be classified. */
@Injectable()
export class ToolsAgentFinalValuesService {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: NodePgDatabase,
    private readonly agentRepository: ToolsDrizzleAgentRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly versionRepository: ToolsDrizzleAgentVersionRepository,
    private readonly runRepository: ToolsDrizzleAgentRunRepository,
    private readonly correctionRepository: ToolsDrizzleAgentCorrectionRepository,
    private readonly registry: ToolsAgentRegistryService,
  ) {}

  async record(
    definition: ToolsAgentDefinition<any, any>,
    runId: string,
    finalValues: unknown,
  ): Promise<void> {
    const major = await this.findMajor(definition, runId);
    // As it is stored: no `undefined`, and a date object as its text.
    const values = JSON.parse(JSON.stringify(finalValues ?? null)) as unknown;
    toolsCheckAgentValues(values, major);
    const { output: notStored } = major.notStored as { output: string[] };
    const registration = this.registry.find(
      definition.boundedContext,
      definition.code,
      definition.major,
    );
    const stored = toolsStripAgentNotStored(
      await toolsRemoveAgentSecrets(values, registration),
      notStored,
    );

    await this.db.transaction(async (transaction) => {
      // The lock orders this with a review and with an erasure of the same run.
      const [run] = await transaction
        .select({
          status: toolsAgentRunTable.status,
          erasedAt: toolsAgentRunTable.erasedAt,
          output: toolsAgentRunTable.output,
        })
        .from(toolsAgentRunTable)
        .where(eq(toolsAgentRunTable.id, runId))
        .for('update');
      // Erased while the consumer was on its way: its content never comes back.
      if (!run || run.erasedAt) return;
      if (run.status !== ToolsAgentRunStatusEnum.COMPLETED) {
        throw new ToolsAgentRunError('RUN_NOT_COMPLETED', `The run ${runId} has no answer`);
      }

      const [classified] = await transaction
        .select({ id: toolsAgentCorrectionTable.id })
        .from(toolsAgentCorrectionTable)
        .where(
          and(
            eq(toolsAgentCorrectionTable.runId, runId),
            ne(toolsAgentCorrectionTable.status, ToolsAgentCorrectionStatusEnum.PENDING),
          ),
        )
        .limit(1);
      if (classified) {
        throw new ToolsAgentRunError(
          'RUN_ALREADY_REVIEWED',
          `The differences of the run ${runId} are already being classified`,
        );
      }

      const { differences } = toolsCompareAgentValues({
        expected: stored,
        actual: run.output,
        comparators: major.comparators as ToolsAgentValueComparators,
      });
      await transaction
        .delete(toolsAgentCorrectionTable)
        .where(eq(toolsAgentCorrectionTable.runId, runId));
      for (const { fieldPath, answeredValue, finalValue } of differences) {
        await this.correctionRepository.create(
          {
            id: uuid(),
            runId,
            fieldPath,
            answeredValue,
            finalValue,
            status: ToolsAgentCorrectionStatusEnum.PENDING,
          },
          { createOptions: { transaction } },
        );
      }
      await transaction
        .update(toolsAgentRunTable)
        .set({ finalValues: stored, updatedAt: new Date().toISOString() })
        .where(eq(toolsAgentRunTable.id, runId));
    });
  }

  /** The major version of a run of this definition; to any other caller the run is unknown. */
  private async findMajor(definition: ToolsAgentDefinition<any, any>, runId: string) {
    const run = await this.runRepository.findById(runId);
    const version = run && (await this.versionRepository.findById(run.versionId));
    const major = version && (await this.majorRepository.findById(version.majorId));
    const agent = major && (await this.agentRepository.findById(major.agentId));

    if (
      agent?.code !== definition.code ||
      agent.boundedContext !== definition.boundedContext ||
      major.number !== definition.major
    ) {
      throw new ToolsAgentRunError(
        'UNKNOWN_RUN',
        `The agent ${definition.boundedContext}/${definition.code} has no run ${runId}`,
      );
    }

    return major;
  }
}
