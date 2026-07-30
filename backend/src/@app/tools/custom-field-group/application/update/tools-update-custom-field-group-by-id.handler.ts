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
import {
  ApplySchema,
  CoreI18nEmbeddedService,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateCustomFieldGroupByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateCustomFieldGroupByIdService,
    private readonly findByIdService: ToolsFindCustomFieldGroupByIdService,
    private readonly i18nService: CoreI18nEmbeddedService,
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

    const dataToUpdate = Obj.diff(payload, customFieldGroup);
    if (payload.labelI18n !== undefined) {
      await this.i18nService.assertActiveLocales(payload.labelI18n, 'labelI18n');
    }
    const i18nRecompute = {
      ...(payload.labelI18n !== undefined
        ? {
            labelI18n: payload.labelI18n,
            labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n),
          }
        : {}),
      ...(payload.labelI18n !== undefined
        ? {
            translatedLocales: [
              ...new Set([...this.i18nService.computeTranslatedLocales(payload.labelI18n)]),
            ],
          }
        : {}),
    };

    // #region customizations — atomic entityTypes (design.md D3,
    // remodel-custom-field-group-association). Same class of bug as labelI18n above: entityTypes
    // is a GIN varchar[] column and Obj.diff diffs arrays BY INDEX — a partial diff would corrupt
    // the column, dropping unchanged entries and writing holes. The incoming array REPLACES the
    // persisted one whole, never index-diffed.
    const entityTypesUpdate =
      payload.entityTypes !== undefined ? { entityTypes: payload.entityTypes } : {};
    // #endregion

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        ...i18nRecompute,
        ...entityTypesUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
