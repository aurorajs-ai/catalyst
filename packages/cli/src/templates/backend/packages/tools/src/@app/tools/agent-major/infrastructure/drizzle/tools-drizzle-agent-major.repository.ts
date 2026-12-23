/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import {
  ToolsAgentMajor,
  ToolsCreateAgentMajorInput,
  ToolsUpdateAgentMajorByIdInput,
  ToolsUpdateAgentMajorsInput,
} from '@api/graphql.js';
import { toolsAgentMajorTable } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleAgentMajorRepository extends DrizzleCatalystRepository<
  typeof toolsAgentMajorTable.$inferSelect,
  ToolsAgentMajor,
  ToolsCreateAgentMajorInput,
  ToolsUpdateAgentMajorByIdInput,
  ToolsUpdateAgentMajorsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = toolsAgentMajorTable;
    this.queryKey = 'toolsAgentMajor';
    this.aggregateName = 'ToolsAgentMajor';
  }
}
