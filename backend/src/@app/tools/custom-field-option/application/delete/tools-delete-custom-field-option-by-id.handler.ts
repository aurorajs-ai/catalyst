/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCustomFieldOption } from '@api/graphql';
import {
  ToolsDeleteCustomFieldOptionByIdService,
  ToolsFindCustomFieldOptionByIdService,
} from '@app/tools/custom-field-option';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteCustomFieldOptionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteCustomFieldOptionByIdService,
    private readonly findByIdService: ToolsFindCustomFieldOptionByIdService,
  ) {}

  @EmitEvent('tools.customFieldOption.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return customFieldOption;
  }
}
