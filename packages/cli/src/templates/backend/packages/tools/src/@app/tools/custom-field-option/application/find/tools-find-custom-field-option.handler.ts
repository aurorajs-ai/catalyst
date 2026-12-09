/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsCustomFieldOption } from '@api/graphql.js';
import { ToolsFindCustomFieldOptionService } from '@app/tools/custom-field-option/application/find/tools-find-custom-field-option.service.js';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldOptionHandler {
  constructor(private readonly findService: ToolsFindCustomFieldOptionService) {}

  @Format(ToolsCustomFieldOptionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldOption> {
    const customFieldOption = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!customFieldOption) {
      throw new NotFoundException(`ToolsCustomFieldOption not found`);
    }

    return customFieldOption;
  }
}
