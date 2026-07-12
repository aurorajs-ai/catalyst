/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCustomFieldGroup, ToolsUpdateCustomFieldGroupByIdInput } from '@api/graphql';
import {
  ToolsFindCustomFieldGroupByIdService,
  ToolsUpdateCustomFieldGroupByIdService,
} from '@app/tools/custom-field-group';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateCustomFieldGroupByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateCustomFieldGroupByIdService,
    private readonly findByIdService: ToolsFindCustomFieldGroupByIdService,
    private readonly i18nService: ToolsCustomFieldI18nService,
  ) {}

  @EmitEvent('tools.customFieldGroup.updated')
  @ApplySchema(ToolsCustomFieldGroupFieldSchema)
  async main(
    payload: ToolsUpdateCustomFieldGroupByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroup> {
    const customFieldGroup = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!customFieldGroup) {
      throw new NotFoundException(`ToolsCustomFieldGroup with id: ${payload.id}, not found`);
    }

    // @rule BR-TOOLS-CUSTOM-FIELD-001 — code is the machine identifier, fixed at creation.
    if (payload.code !== undefined && payload.code !== customFieldGroup.code) {
      throw new BadRequestException('ToolsCustomFieldGroup.code is immutable after creation');
    }

    // design.md D3 — labelI18n locale keys must be active system languages.
    await this.i18nService.assertActiveLocales(payload.labelI18N);

    const dataToUpdate = Obj.diff(payload, customFieldGroup);

    if (payload.labelI18N !== undefined) {
      // Obj.diff performs a key-level diff on nested objects (jsonb maps included), so it
      // would only carry the CHANGED locale keys — a partial object that would wipe every
      // other locale on a full-column jsonb replace. labelI18n is client-owned wholesale:
      // always persist the FULL submitted map, never the diffed partial.
      dataToUpdate['labelI18N'] = payload.labelI18N;
      dataToUpdate['translatedLocales'] = this.i18nService.computeTranslatedLocales(
        payload.labelI18N,
      );
      // spec `custom-fields` — search_text recomputed whenever a group's labels change.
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
