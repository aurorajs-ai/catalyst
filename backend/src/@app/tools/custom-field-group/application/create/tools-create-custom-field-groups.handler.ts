/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCreateCustomFieldGroupInput } from '@api/graphql';
import { ToolsCreateCustomFieldGroupsService } from '@app/tools/custom-field-group';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldGroupsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldGroupsService,
  ) {}

  @EmitEvent('tools.customFieldGroup.created', { returnInputPayload: true })
  @ApplySchema(ToolsCustomFieldGroupFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldGroupInput[],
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
