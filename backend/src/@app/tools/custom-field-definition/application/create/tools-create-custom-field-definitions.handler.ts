/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCreateCustomFieldDefinitionInput } from '@api/graphql';
import { ToolsCreateCustomFieldDefinitionsService } from '@app/tools/custom-field-definition';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldDefinitionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldDefinitionsService,
  ) {}

  @EmitEvent('tools.customFieldDefinition.created', { returnInputPayload: true })
  @ApplySchema(ToolsCustomFieldDefinitionFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldDefinitionInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(
      payload.map((item) => {
        const labelI18n = (item.labelI18n ?? {}) as Record<string, string>;
        const i18nRecompute = {
          labelI18nSearchText: Object.values(labelI18n).join(' ').trim(),
          translatedLocales: Object.keys(labelI18n),
        };

        return { ...item, ...i18nRecompute };
      }),
      handlerMeta,
    );

    return true;
  }
}
