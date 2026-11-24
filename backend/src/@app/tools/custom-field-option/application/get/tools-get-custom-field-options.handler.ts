/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsCustomFieldOption } from '@api/graphql.js';
import { ToolsGetCustomFieldOptionsService } from '@app/tools/custom-field-option/application/get/tools-get-custom-field-options.service.js';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetCustomFieldOptionsHandler {
  constructor(private readonly getService: ToolsGetCustomFieldOptionsService) {}

  @Format(ToolsCustomFieldOptionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldOption[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
