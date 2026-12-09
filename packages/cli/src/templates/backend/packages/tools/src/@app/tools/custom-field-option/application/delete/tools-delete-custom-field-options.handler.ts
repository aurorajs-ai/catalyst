/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsCustomFieldOption } from '@api/graphql.js';
import { ToolsDeleteCustomFieldOptionsService } from '@app/tools/custom-field-option/application/delete/tools-delete-custom-field-options.service.js';
import { ToolsGetCustomFieldOptionsService } from '@app/tools/custom-field-option/application/get/tools-get-custom-field-options.service.js';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteCustomFieldOptionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteCustomFieldOptionsService,
    private readonly getService: ToolsGetCustomFieldOptionsService,
  ) {}

  @EmitEvent('tools.customFieldOption.deleted')
  @Format(ToolsCustomFieldOptionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldOption[]> {
    const customFieldOptions = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return customFieldOptions;
  }
}
