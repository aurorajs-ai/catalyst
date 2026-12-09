/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import {
  ToolsCreateCustomFieldDefinitionInput,
  ToolsCustomFieldDefinition,
  ToolsUpdateCustomFieldDefinitionByIdInput,
  ToolsUpdateCustomFieldDefinitionsInput,
} from '@api/graphql.js';
import { toolsCustomFieldDefinitionTable } from '@app/tools/custom-field-definition/infrastructure/drizzle/tools-drizzle-custom-field-definition.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleCustomFieldDefinitionRepository extends DrizzleCatalystRepository<
  typeof toolsCustomFieldDefinitionTable.$inferSelect,
  ToolsCustomFieldDefinition,
  ToolsCreateCustomFieldDefinitionInput,
  ToolsUpdateCustomFieldDefinitionByIdInput,
  ToolsUpdateCustomFieldDefinitionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsCustomFieldDefinitionTable;
    this.queryKey = 'toolsCustomFieldDefinition';
    this.aggregateName = 'ToolsCustomFieldDefinition';
  }
}
