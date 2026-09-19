/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCreateCustomFieldDefinitionInput, ToolsCustomFieldDefinition } from '@api/graphql.js';
import { ToolsCreateCustomFieldDefinitionService } from '@app/tools/custom-field-definition/application/create/tools-create-custom-field-definition.service.js';
import { ToolsFindCustomFieldDefinitionByIdService } from '@app/tools/custom-field-definition/application/find/tools-find-custom-field-definition-by-id.service.js';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain/index.js';
import {
  ApplySchema,
  CoreI18nEmbeddedService,
  EmitEvent,
  HandlerMeta,
} from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldDefinitionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldDefinitionService,
    private readonly findByIdService: ToolsFindCustomFieldDefinitionByIdService,
    private readonly i18nService: CoreI18nEmbeddedService,
  ) {}

  @EmitEvent('tools.customFieldDefinition.created')
  @ApplySchema({ schema: ToolsCustomFieldDefinitionFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateCustomFieldDefinitionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldDefinition> {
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
