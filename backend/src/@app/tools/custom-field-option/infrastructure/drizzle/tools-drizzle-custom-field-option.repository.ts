/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import {
  ToolsCreateCustomFieldOptionInput,
  ToolsCustomFieldOption,
  ToolsUpdateCustomFieldOptionByIdInput,
  ToolsUpdateCustomFieldOptionsInput,
} from '@api/graphql.js';
import { toolsCustomFieldOptionTable } from '@app/tools/custom-field-option/infrastructure/drizzle/tools-drizzle-custom-field-option.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleCustomFieldOptionRepository extends DrizzleCatalystRepository<
  typeof toolsCustomFieldOptionTable.$inferSelect,
  ToolsCustomFieldOption,
  ToolsCreateCustomFieldOptionInput,
  ToolsUpdateCustomFieldOptionByIdInput,
  ToolsUpdateCustomFieldOptionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = toolsCustomFieldOptionTable;
    this.queryKey = 'toolsCustomFieldOption';
    this.aggregateName = 'ToolsCustomFieldOption';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
