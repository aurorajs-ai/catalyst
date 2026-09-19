/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCreateCustomFieldOptionInput, ToolsCustomFieldOption } from '@api/graphql.js';
import { ToolsCreateCustomFieldOptionService } from '@app/tools/custom-field-option/application/create/tools-create-custom-field-option.service.js';
import { ToolsFindCustomFieldOptionByIdService } from '@app/tools/custom-field-option/application/find/tools-find-custom-field-option-by-id.service.js';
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
export class ToolsCreateCustomFieldOptionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldOptionService,
    private readonly findByIdService: ToolsFindCustomFieldOptionByIdService,
    private readonly i18nService: CoreI18nEmbeddedService,
  ) {}

  @EmitEvent('tools.customFieldOption.created')
  @ApplySchema({ schema: ToolsCustomFieldOptionFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateCustomFieldOptionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldOption> {
    await this.i18nService.assertActiveLocales(payload.labelI18n, 'labelI18n');
    const i18nRecompute = {
      labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n),
      translatedLocales: [
        ...new Set([...this.i18nService.computeTranslatedLocales(payload.labelI18n)]),
      ],
    };

    await this.createService.main({ ...payload, ...i18nRecompute }, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
