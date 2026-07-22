/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCreateCustomFieldGroupInput, ToolsCustomFieldGroup } from '@api/graphql';
import {
  ToolsCreateCustomFieldGroupService,
  ToolsFindCustomFieldGroupByIdService,
} from '@app/tools/custom-field-group';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldGroupHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldGroupService,
    private readonly findByIdService: ToolsFindCustomFieldGroupByIdService,
  ) {}

  @EmitEvent('tools.customFieldGroup.created')
  @ApplySchema(ToolsCustomFieldGroupFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldGroupInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroup> {
    const labelI18n = (payload.labelI18n ?? {}) as Record<string, string>;
    const i18nRecompute = {
      labelI18nSearchText: Object.values(labelI18n).join(' ').trim(),
      translatedLocales: Object.keys(labelI18n),
    };

    await this.createService.main({ ...payload, ...i18nRecompute }, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
