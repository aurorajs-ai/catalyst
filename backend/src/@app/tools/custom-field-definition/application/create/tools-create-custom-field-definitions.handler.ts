/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCreateCustomFieldDefinitionInput } from '@api/graphql.js';
import { ToolsCreateCustomFieldDefinitionsService } from '@app/tools/custom-field-definition/application/create/tools-create-custom-field-definitions.service.js';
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
export class ToolsCreateCustomFieldDefinitionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldDefinitionsService,
    private readonly i18nService: CoreI18nEmbeddedService,
  ) {}

  @EmitEvent('tools.customFieldDefinition.created', { returnInputPayload: true })
  @ApplySchema({ schema: ToolsCustomFieldDefinitionFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateCustomFieldDefinitionInput[],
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
