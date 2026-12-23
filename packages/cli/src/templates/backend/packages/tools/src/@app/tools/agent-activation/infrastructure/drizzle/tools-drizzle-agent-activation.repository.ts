/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import {
  ToolsAgentActivation,
  ToolsCreateAgentActivationInput,
  ToolsUpdateAgentActivationByIdInput,
  ToolsUpdateAgentActivationsInput,
} from '@api/graphql.js';
import { toolsAgentActivationTable } from '@app/tools/agent-activation/infrastructure/drizzle/tools-drizzle-agent-activation.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleAgentActivationRepository extends DrizzleCatalystRepository<
  typeof toolsAgentActivationTable.$inferSelect,
  ToolsAgentActivation,
  ToolsCreateAgentActivationInput,
  ToolsUpdateAgentActivationByIdInput,
  ToolsUpdateAgentActivationsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = toolsAgentActivationTable;
    this.queryKey = 'toolsAgentActivation';
    this.aggregateName = 'ToolsAgentActivation';
  }
}
