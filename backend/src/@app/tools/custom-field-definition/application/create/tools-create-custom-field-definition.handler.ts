/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCreateCustomFieldDefinitionInput, ToolsCustomFieldDefinition } from '@api/graphql';
import {
  ToolsCreateCustomFieldDefinitionService,
  ToolsFindCustomFieldDefinitionByIdService,
} from '@app/tools/custom-field-definition';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldDefinitionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldDefinitionService,
    private readonly findByIdService: ToolsFindCustomFieldDefinitionByIdService,
  ) {}

  @EmitEvent('tools.customFieldDefinition.created')
  @ApplySchema(ToolsCustomFieldDefinitionFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldDefinitionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldDefinition> {
    const labelI18n = (payload.labelI18n ?? {}) as Record<string, string>;
    const i18nRecompute = {
      labelI18nSearchText: Object.values(labelI18n).join(' ').trim(),
      translatedLocales: Object.keys(labelI18n),
    };

    await this.createService.main({ ...payload, ...i18nRecompute }, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
