/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCreateCustomFieldOptionInput } from '@api/graphql.js';
import { ToolsCreateCustomFieldOptionsService } from '@app/tools/custom-field-option/application/create/tools-create-custom-field-options.service.js';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain/index.js';
import {
  ApplySchema,
  CoreI18nEmbeddedService,
  EmitEvent,
  HandlerMeta,
} from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldOptionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldOptionsService,
    private readonly i18nService: CoreI18nEmbeddedService,
  ) {}

  @EmitEvent('tools.customFieldOption.created', { returnInputPayload: true })
  @ApplySchema({ schema: ToolsCustomFieldOptionFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateCustomFieldOptionInput[],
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
