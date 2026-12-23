/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryComparison } from '@api/graphql.js';
// The files and not the module barrels: see the runner.
import { ToolsDrizzleAgentBatteryResultRepository } from '@app/tools/agent-battery-result/infrastructure/drizzle/tools-drizzle-agent-battery-result.repository.js';
import { ToolsDrizzleAgentBatteryRunRepository } from '@app/tools/agent-battery-run/infrastructure/drizzle/tools-drizzle-agent-battery-run.repository.js';
import { toolsAgentBatteryRunNotFound } from '@app/tools/agent/domain/index.js';
import { toolsCompareAgentBatteryHits } from '@app/tools/agent/shared/functions/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/** Figures of a battery by field: names of fields and ids, never a value of a case. */
@Injectable()
export class ToolsGetComparisonAgentBatteryResultHandler {
  constructor(
    private readonly repository: ToolsDrizzleAgentBatteryResultRepository,
    private readonly batteryRunRepository: ToolsDrizzleAgentBatteryRunRepository,
  ) {}

  /** `id` is the battery. Until it completes it has no results. */
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentBatteryComparison> {
    const battery = await this.batteryRunRepository.findById(id, { constraint, handlerMeta });
    if (!battery) throw toolsAgentBatteryRunNotFound(id);
    const results = await this.repository.get({
      queryStatement: { where: { batteryRunId: { eq: id } } },
      handlerMeta,
    });

    const { candidateVersionId, activeVersionId, threshold, status, hasPassed } = battery;
    // Without an active version the candidate is read against itself and nothing is compared.
    const comparison = toolsCompareAgentBatteryHits({
      results,
      candidateVersionId,
      activeVersionId: activeVersionId ?? candidateVersionId,
      threshold,
    });
    const versionIds = [candidateVersionId, activeVersionId].filter(Boolean) as string[];

    return {
      candidateVersionId,
      activeVersionId,
      status,
      hasPassed,
      comparedCases: comparison.comparedCases,
      errorCaseIds: comparison.errorCaseIds,
      differingCases: comparison.differingCases,
      fields: comparison.fields.map((field) => ({
        ...field,
        activeHits: activeVersionId ? field.activeHits : null,
        difference: activeVersionId ? field.candidateHits - field.activeHits : null,
        isWorse: comparison.worseFields.includes(field.field),
      })),
      versions: versionIds.map((versionId) => {
        const own = results.filter((result) => result.versionId === versionId);

        return {
          versionId,
          inputTokens: own.reduce((total, result) => total + result.inputTokens, 0),
          outputTokens: own.reduce((total, result) => total + result.outputTokens, 0),
        };
      }),
    };
  }
}
