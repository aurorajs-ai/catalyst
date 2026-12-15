/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import {
  ToolsCreateCustomFieldEntityInput,
  ToolsCustomFieldEntity,
  ToolsUpdateCustomFieldEntitiesInput,
  ToolsUpdateCustomFieldEntityByIdInput,
} from '@api/graphql.js';
import { toolsCustomFieldEntityTable } from '@app/tools/custom-field-entity/infrastructure/drizzle/tools-drizzle-custom-field-entity.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleCustomFieldEntityRepository extends DrizzleCatalystRepository<
  typeof toolsCustomFieldEntityTable.$inferSelect,
  ToolsCustomFieldEntity,
  ToolsCreateCustomFieldEntityInput,
  ToolsUpdateCustomFieldEntityByIdInput,
  ToolsUpdateCustomFieldEntitiesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = toolsCustomFieldEntityTable;
    this.queryKey = 'toolsCustomFieldEntity';
    this.aggregateName = 'ToolsCustomFieldEntity';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
