/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import {
  ToolsAgentCorrection,
  ToolsCreateAgentCorrectionInput,
  ToolsUpdateAgentCorrectionByIdInput,
  ToolsUpdateAgentCorrectionsInput,
} from '@api/graphql.js';
import { toolsAgentCorrectionTable } from '@app/tools/agent-correction/infrastructure/drizzle/tools-drizzle-agent-correction.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleAgentCorrectionRepository extends DrizzleCatalystRepository<
  typeof toolsAgentCorrectionTable.$inferSelect,
  ToolsAgentCorrection,
  ToolsCreateAgentCorrectionInput,
  ToolsUpdateAgentCorrectionByIdInput,
  ToolsUpdateAgentCorrectionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = toolsAgentCorrectionTable;
    this.queryKey = 'toolsAgentCorrection';
    this.aggregateName = 'ToolsAgentCorrection';
  }
}
