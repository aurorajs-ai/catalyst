/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsCustomFieldOption } from '@api/graphql.js';
import { ToolsFindCustomFieldOptionByIdService } from '@app/tools/custom-field-option/application/find/tools-find-custom-field-option-by-id.service.js';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldOptionByIdHandler {
  constructor(private readonly findByIdService: ToolsFindCustomFieldOptionByIdService) {}

  @Format(ToolsCustomFieldOptionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldOption> {
    const customFieldOption = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customFieldOption) {
      throw new NotFoundException(`ToolsCustomFieldOption with id: ${id}, not found`);
    }

    return customFieldOption;
  }
}
