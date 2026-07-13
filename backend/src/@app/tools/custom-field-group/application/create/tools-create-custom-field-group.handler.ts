/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCreateCustomFieldGroupInput, ToolsCustomFieldGroup } from '@api/graphql';
import {
  ToolsCreateCustomFieldGroupService,
  ToolsFindCustomFieldGroupByIdService,
} from '@app/tools/custom-field-group';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldGroupHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldGroupService,
    private readonly findByIdService: ToolsFindCustomFieldGroupByIdService,
    private readonly i18nService: ToolsCustomFieldI18nService,
  ) {}

  @EmitEvent('tools.customFieldGroup.created')
  @ApplySchema(ToolsCustomFieldGroupFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldGroupInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroup> {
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
