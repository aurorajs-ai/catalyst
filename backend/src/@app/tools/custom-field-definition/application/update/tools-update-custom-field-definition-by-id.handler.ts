/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import {
  ToolsCustomFieldDefinition,
  ToolsUpdateCustomFieldDefinitionByIdInput,
} from '@api/graphql';
import {
  ToolsFindCustomFieldDefinitionByIdService,
  ToolsUpdateCustomFieldDefinitionByIdService,
} from '@app/tools/custom-field-definition';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateCustomFieldDefinitionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateCustomFieldDefinitionByIdService,
    private readonly findByIdService: ToolsFindCustomFieldDefinitionByIdService,
    private readonly i18nService: ToolsCustomFieldI18nService,
  ) {}

  @EmitEvent('tools.customFieldDefinition.updated')
  @ApplySchema(ToolsCustomFieldDefinitionFieldSchema)
  async main(
    payload: ToolsUpdateCustomFieldDefinitionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldDefinition> {
    const customFieldDefinition = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!customFieldDefinition) {
      throw new NotFoundException(`ToolsCustomFieldDefinition with id: ${payload.id}, not found`);
    }

    // @rule BR-TOOLS-CUSTOM-FIELD-001 — key is the machine identifier, fixed at creation.
    if (payload.key !== undefined && payload.key !== customFieldDefinition.key) {
      throw new BadRequestException('ToolsCustomFieldDefinition.key is immutable after creation');
    }

    // design.md D3 — labelI18n locale keys must be active system languages.
    await this.i18nService.assertActiveLocales(payload.labelI18N);

    const dataToUpdate = Obj.diff(payload, customFieldDefinition);

    if (payload.labelI18N !== undefined) {
      // See ToolsUpdateCustomFieldGroupByIdHandler — Obj.diff key-diffs nested jsonb maps,
      // which would wipe every other locale on a full-column replace. Persist the full map.
      dataToUpdate['labelI18N'] = payload.labelI18N;
      dataToUpdate['translatedLocales'] = this.i18nService.computeTranslatedLocales(
        payload.labelI18N,
      );
      // spec `custom-fields` — search_text recomputed whenever a definition's labels change.
      dataToUpdate['searchText'] = this.i18nService.computeSearchText(payload.labelI18N);
    }

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
