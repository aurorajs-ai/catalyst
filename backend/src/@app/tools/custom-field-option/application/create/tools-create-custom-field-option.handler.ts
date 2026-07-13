/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCreateCustomFieldOptionInput, ToolsCustomFieldOption } from '@api/graphql';
import {
  ToolsCreateCustomFieldOptionService,
  ToolsFindCustomFieldOptionByIdService,
} from '@app/tools/custom-field-option';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldOptionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldOptionService,
    private readonly findByIdService: ToolsFindCustomFieldOptionByIdService,
    private readonly i18nService: ToolsCustomFieldI18nService,
  ) {}

  @EmitEvent('tools.customFieldOption.created')
  @ApplySchema(ToolsCustomFieldOptionFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldOptionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldOption> {
    // design.md D3 — labelI18n locale keys must be active system languages.
    await this.i18nService.assertActiveLocales(payload.labelI18N);

    await this.createService.main(
      {
        ...payload,
        translatedLocales: this.i18nService.computeTranslatedLocales(payload.labelI18N),
        // spec `custom-fields` — search_text concatenates every locale present in labelI18n.
        searchText: this.i18nService.computeSearchText(payload.labelI18N),
      },
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
