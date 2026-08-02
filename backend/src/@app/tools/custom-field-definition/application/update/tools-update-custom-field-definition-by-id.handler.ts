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
import {
  ApplySchema,
  CoreI18nEmbeddedService,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateCustomFieldDefinitionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateCustomFieldDefinitionByIdService,
    private readonly findByIdService: ToolsFindCustomFieldDefinitionByIdService,
    private readonly i18nService: CoreI18nEmbeddedService,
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
    // Translated-error pipeline: the object body carries `translation` + `params`, which the Apollo
    // ErrorLink / GRAPHQL_ERROR_HANDLER resolves into the toast copy from src/i18n/{lang}/tools.json.
    // Passing an object to the built-in subclass still keeps `instanceof BadRequestException` intact.
    if (payload.key !== undefined && payload.key !== customFieldDefinition.key) {
      throw new BadRequestException({
        translation: 'tools.error.customFieldDefinitionKeyImmutable',
        params: { key: customFieldDefinition.key, attemptedKey: payload.key },
      });
    }
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, customFieldDefinition);
    if (payload.labelI18n !== undefined) {
      await this.i18nService.assertActiveLocales(payload.labelI18n, 'labelI18n');
    }
    const i18nRecompute = {
      ...(payload.labelI18n !== undefined
        ? {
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
