/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCreateCustomFieldGroupInput } from '@api/graphql.js';
import { ToolsCreateCustomFieldGroupsService } from '@app/tools/custom-field-group/application/create/tools-create-custom-field-groups.service.js';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain/index.js';
import {
  ApplySchema,
  CoreI18nEmbeddedService,
  EmitEvent,
  HandlerMeta,
} from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldGroupsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldGroupsService,
    private readonly i18nService: CoreI18nEmbeddedService,
  ) {}

  @EmitEvent('tools.customFieldGroup.created', { returnInputPayload: true })
  @ApplySchema({ schema: ToolsCustomFieldGroupFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateCustomFieldGroupInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.i18nService.assertActiveLocales(
      payload.reduce((acc, item) => Object.assign(acc, item.labelI18n ?? {}), {}),
      'labelI18n',
    );

    await this.createService.main(
      payload.map((item) => {
        const i18nRecompute = {
          labelI18nSearchText: this.i18nService.computeSearchText(item.labelI18n),
          translatedLocales: [
            ...new Set([...this.i18nService.computeTranslatedLocales(item.labelI18n)]),
          ],
        };

        return { ...item, ...i18nRecompute };
      }),
      handlerMeta,
    );

    return true;
  }
}
