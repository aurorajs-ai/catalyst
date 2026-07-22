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
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldDefinitionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldDefinitionService,
    private readonly findByIdService: ToolsFindCustomFieldDefinitionByIdService,
    private readonly i18nService: ToolsCustomFieldI18nService,
  ) {}

  @EmitEvent('tools.customFieldDefinition.created')
  @ApplySchema(ToolsCustomFieldDefinitionFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldDefinitionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldDefinition> {
    // #region customizations — embedded i18n: locale keys must belong to the
    // active system-language list; derived columns computed by the shared service
    await this.i18nService.assertActiveLocales(payload.labelI18n);
    const i18nRecompute = {
      labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n),
      translatedLocales: this.i18nService.computeTranslatedLocales(payload.labelI18n),
    };
    // #endregion

    await this.createService.main({ ...payload, ...i18nRecompute }, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
