/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCreateCustomFieldGroupInput, ToolsCustomFieldGroup } from '@api/graphql.js';
import { ToolsCreateCustomFieldGroupService } from '@app/tools/custom-field-group/application/create/tools-create-custom-field-group.service.js';
import { ToolsFindCustomFieldGroupByIdService } from '@app/tools/custom-field-group/application/find/tools-find-custom-field-group-by-id.service.js';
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
export class ToolsCreateCustomFieldGroupHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldGroupService,
    private readonly findByIdService: ToolsFindCustomFieldGroupByIdService,
    private readonly i18nService: CoreI18nEmbeddedService,
  ) {}

  @EmitEvent('tools.customFieldGroup.created')
  @ApplySchema({ schema: ToolsCustomFieldGroupFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateCustomFieldGroupInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroup> {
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
