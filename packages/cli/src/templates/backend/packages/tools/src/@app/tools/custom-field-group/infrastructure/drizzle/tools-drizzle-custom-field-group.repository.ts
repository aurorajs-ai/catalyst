/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import {
  ToolsCreateCustomFieldGroupInput,
  ToolsCustomFieldGroup,
  ToolsUpdateCustomFieldGroupByIdInput,
  ToolsUpdateCustomFieldGroupsInput,
} from '@api/graphql.js';
import { toolsCustomFieldGroupTable } from '@app/tools/custom-field-group/infrastructure/drizzle/tools-drizzle-custom-field-group.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleCustomFieldGroupRepository extends DrizzleCatalystRepository<
  typeof toolsCustomFieldGroupTable.$inferSelect,
  ToolsCustomFieldGroup,
  ToolsCreateCustomFieldGroupInput,
  ToolsUpdateCustomFieldGroupByIdInput,
  ToolsUpdateCustomFieldGroupsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = toolsCustomFieldGroupTable;
    this.queryKey = 'toolsCustomFieldGroup';
    this.aggregateName = 'ToolsCustomFieldGroup';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
