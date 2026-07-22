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

    // #region customizations
    // @rule BR-TOOLS-CUSTOM-FIELD-001 — key is the machine identifier, fixed at creation.
    // Translated-error pipeline (see tools-execute-procedure.service.ts / iam-update-account-by-id.handler.ts):
    // the object body carries `translation` + `params`; the Apollo ErrorLink/GRAPHQL_ERROR_HANDLER
    // resolves the toast copy from src/i18n/{lang}/tools.json — passing an object to the built-in
    // exception subclass keeps `instanceof BadRequestException` intact.
    if (payload.key !== undefined && payload.key !== customFieldDefinition.key) {
      throw new BadRequestException({
        translation: 'tools.error.customFieldDefinitionKeyImmutable',
        params: { key: customFieldDefinition.key, attemptedKey: payload.key },
      });
    }
    // #endregion

    const dataToUpdate = Obj.diff(payload, customFieldDefinition);

    // #region customizations — embedded i18n
    // atomic jsonb map — see ToolsUpdateCustomFieldGroupByIdHandler / ToolsCustomFieldI18nService JSDoc.
    // Explicit undefined must be treated as absent (see sibling handler for the full rationale);
    // `null` (means "clear the map") still passes the guard.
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
