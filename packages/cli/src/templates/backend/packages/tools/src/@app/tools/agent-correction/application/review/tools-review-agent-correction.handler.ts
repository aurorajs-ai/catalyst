/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentCorrectionStatusEnum, ToolsReviewAgentCorrectionInput } from '@api/graphql.js';
import { ToolsReviewAgentCorrectionDto } from '@api/tools/agent-correction/index.js';
// The files and not the module barrels: see the runner.
import { toolsAgentCaseTable } from '@app/tools/agent-case/infrastructure/drizzle/tools-drizzle-agent-case.schema.js';
import { ToolsDrizzleAgentCorrectionRepository } from '@app/tools/agent-correction/infrastructure/drizzle/tools-drizzle-agent-correction.repository.js';
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import { ToolsDrizzleAgentRunRepository } from '@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.repository.js';
import { toolsAgentRunTable } from '@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.schema.js';
import { ToolsDrizzleAgentVersionRepository } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
import {
  toolsAgentCorrectionCaseCreated,
  toolsAgentCorrectionNotFound,
  toolsAgentCorrectionStatusInvalid,
} from '@app/tools/agent/domain/index.js';
import {
  toolsBuildAgentExpectedValues,
  toolsCompareAgentValues,
  type ToolsAgentValueComparators,
} from '@app/tools/agent/shared/functions/index.js';
import { ToolsAgentCaseService } from '@app/tools/agent/shared/services/index.js';
import { DRIZZLE_CONNECTION, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

@Injectable()
export class ToolsReviewAgentCorrectionHandler {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: NodePgDatabase,
    private readonly repository: ToolsDrizzleAgentCorrectionRepository,
    private readonly runRepository: ToolsDrizzleAgentRunRepository,
    private readonly versionRepository: ToolsDrizzleAgentVersionRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly caseService: ToolsAgentCaseService,
  ) {}

  /**
   * Classifies one difference. The one that leaves no difference of its run pending makes the test
   * case, when at least one of them is an error of the agent.
   *
   * @rule BR-TOOLS-AGENT-007
   */
  async main(
    payload: ToolsReviewAgentCorrectionInput | ToolsReviewAgentCorrectionDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const { id } = payload;
    const status = payload.status as ToolsAgentCorrectionStatusEnum;
    if (
      status !== ToolsAgentCorrectionStatusEnum.AGENT_ERROR &&
      status !== ToolsAgentCorrectionStatusEnum.DISCARDED
    ) {
      throw toolsAgentCorrectionStatusInvalid();
    }
    const found = await this.repository.findById(id, { constraint, handlerMeta });
    if (!found) throw toolsAgentCorrectionNotFound(id);

    await this.db.transaction(async (transaction) => {
      const meta: HandlerMeta = { ...handlerMeta, repositoryOptions: { transaction } };
      // Two reviews of one run wait here, so only one of them sees the last pending difference.
      await transaction
        .select({ id: toolsAgentRunTable.id })
        .from(toolsAgentRunTable)
        .where(eq(toolsAgentRunTable.id, found.runId))
        .for('update');
      const correction = await this.repository.findById(id, { handlerMeta: meta });
      // New final values replaced it meanwhile.
      if (!correction) throw toolsAgentCorrectionNotFound(id);
      if (correction.status === status) return;

      const [testCase] = await transaction
        .select({ id: toolsAgentCaseTable.id })
        .from(toolsAgentCaseTable)
        .where(eq(toolsAgentCaseTable.runId, found.runId))
        .limit(1);
      if (testCase) throw toolsAgentCorrectionCaseCreated();

      await this.repository.updateById(
        { id, status },
        { updateByIdOptions: { transaction }, handlerMeta: meta },
      );
      const all = await this.repository.get({
        queryStatement: { where: { runId: { eq: found.runId } } },
        handlerMeta: meta,
      });
      const has = (value: ToolsAgentCorrectionStatusEnum) =>
        all.some((other) => other.status === value);
      if (
        has(ToolsAgentCorrectionStatusEnum.PENDING) ||
        !has(ToolsAgentCorrectionStatusEnum.AGENT_ERROR)
      ) {
        return;
      }

      const run = await this.runRepository.findById(found.runId, { handlerMeta: meta });
      const version = await this.versionRepository.findById(run.versionId, { handlerMeta: meta });
      const major = await this.majorRepository.findById(version.majorId, { handlerMeta: meta });
      const discarded = new Set(
        all
          .filter((other) => other.status === ToolsAgentCorrectionStatusEnum.DISCARDED)
          .map((other) => other.fieldPath),
      );
      const { differences } = toolsCompareAgentValues({
        expected: run.finalValues,
        actual: run.output,
        comparators: major.comparators as ToolsAgentValueComparators,
      });
      await this.caseService.createFromRun(
        run,
        major,
        toolsBuildAgentExpectedValues(
          run.finalValues,
          differences.filter((difference) => discarded.has(difference.fieldPath)),
        ),
        transaction,
      );
    });

    return true;
  }
}
