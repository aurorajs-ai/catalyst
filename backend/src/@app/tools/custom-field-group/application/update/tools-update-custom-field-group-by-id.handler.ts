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

    // #region customizations
    // @rule BR-TOOLS-CUSTOM-FIELD-001 — code is fixed at creation and immutable
    // for the group's whole lifetime; only label_i18n is editable.
    if (payload.code !== undefined && payload.code !== customFieldGroup.code) {
      throw new BadRequestException(
        'ToolsCustomFieldGroup code is immutable and cannot be changed',
      );
    }
    // #endregion

    const dataToUpdate = Obj.diff(payload, customFieldGroup);

    // #region customizations — embedded i18n
    // the map is an ATOMIC value: Obj.diff key-diffs nested objects and its
    // partial result would REPLACE the whole jsonb column on persist, silently
    // dropping every unchanged locale — persist the payload map verbatim.
    if ('labelI18n' in payload) {
      await this.i18nService.assertActiveLocales(payload.labelI18n);
    }
    const i18nRecompute =
      'labelI18n' in payload
        ? {
            labelI18n: payload.labelI18n,
            labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n),
            translatedLocales: this.i18nService.computeTranslatedLocales(payload.labelI18n),
          }
        : {};
    // #endregion

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        ...i18nRecompute,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
