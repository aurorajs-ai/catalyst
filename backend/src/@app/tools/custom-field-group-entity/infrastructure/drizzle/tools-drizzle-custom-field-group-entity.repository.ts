/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import {
  ToolsCreateCustomFieldGroupEntityInput,
  ToolsCustomFieldGroupEntity,
  ToolsUpdateCustomFieldGroupEntitiesInput,
  ToolsUpdateCustomFieldGroupEntityByIdInput,
} from '@api/graphql';
import { toolsCustomFieldGroupEntityTable } from '@app/tools/custom-field-group-entity';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleCustomFieldGroupEntityRepository extends DrizzleCatalystRepository<
  typeof toolsCustomFieldGroupEntityTable.$inferSelect,
  ToolsCustomFieldGroupEntity,
  ToolsCreateCustomFieldGroupEntityInput,
  ToolsUpdateCustomFieldGroupEntityByIdInput,
  ToolsUpdateCustomFieldGroupEntitiesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsCustomFieldGroupEntityTable;
    this.queryKey = 'toolsCustomFieldGroupEntity';
    this.aggregateName = 'ToolsCustomFieldGroupEntity';
  }
}
