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
import { Injectable, NotFoundException } from '@nestjs/common';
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

    const dataToUpdate = Obj.diff(payload, customFieldGroup);

    // #region customizations — embedded i18n
    // the map is an ATOMIC value: Obj.diff key-diffs nested objects and its
    // partial result would REPLACE the whole jsonb column on persist, silently
    // dropping every unchanged locale — persist the payload map verbatim.
    // `'labelI18n' in payload` alone also matches an EXPLICIT `labelI18n: undefined`
    // (key present, value undefined) — the ORM drops that key on persist while the
    // derived columns below would still be recomputed to ''/[], desyncing the row.
    // Treat explicit undefined as absent; `null` (means "clear the map") still passes.
    const hasLabelI18n = 'labelI18n' in payload && payload.labelI18n !== undefined;
    if (hasLabelI18n) {
      await this.i18nService.assertActiveLocales(payload.labelI18n);
    }
    const i18nRecompute = hasLabelI18n
      ? {
          labelI18n: payload.labelI18n,
          labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n),
          translatedLocales: this.i18nService.computeTranslatedLocales(payload.labelI18n),
        }
      : {};
    // #endregion

    // #region customizations — atomic entityTypes (design.md D3,
    // remodel-custom-field-group-association). Same class of bug as
    // labelI18n above: entityTypes is a GIN varchar[] column and Obj.diff
    // diffs arrays BY INDEX — a partial/sparse diff would corrupt the column
    // (drop unchanged entries, write holes as null). The incoming array
    // REPLACES the persisted one whole, never index-diffed.
    const entityTypesOverride =
      'entityTypes' in payload ? { entityTypes: payload.entityTypes } : {};
    // #endregion

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        ...i18nRecompute,
        ...entityTypesOverride,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
