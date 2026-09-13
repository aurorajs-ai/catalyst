/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCustomFieldOption } from '@api/graphql';
import { ToolsFindCustomFieldOptionByIdService } from '@app/tools/custom-field-option/application/find/tools-find-custom-field-option-by-id.service';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain';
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
