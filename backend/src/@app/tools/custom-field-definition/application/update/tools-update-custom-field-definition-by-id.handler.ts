/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import {
  ToolsCustomFieldDefinition,
  ToolsUpdateCustomFieldDefinitionByIdInput,
} from '@api/graphql.js';
import { ToolsFindCustomFieldDefinitionByIdService } from '@app/tools/custom-field-definition/application/find/tools-find-custom-field-definition-by-id.service.js';
import { ToolsUpdateCustomFieldDefinitionByIdService } from '@app/tools/custom-field-definition/application/update/tools-update-custom-field-definition-by-id.service.js';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain/index.js';
import {
  ApplySchema,
  CoreI18nEmbeddedService,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { BadRequestException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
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
  @ApplySchema({ schema: ToolsCustomFieldDefinitionFieldSchema, operation: 'update' })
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
    // Translated-error pipeline. Two non-obvious requirements, both load-bearing:
    //   1. `statusCode` MUST be in the body. `HttpException.createBody` passes an object
    //      argument through verbatim, so it is NOT filled in for us — and
    //      `@nestjs/apollo` only publishes `extensions.originalError` when
    //      `response.statusCode` is truthy. Without it the frontend's `hasOriginalError`
    //      gate (`typeof statusCode === 'number'`) drops the error and NO toast appears.
    //   2. `translation` is resolved CLIENT-side by Transloco, from
    //      `frontend/public/i18n/<bc>/*.json` — never from `backend/src/i18n/`, which only
    //      feeds nestjs-i18n inside the mailer module for e-mail templates. The key must
    //      therefore exist in the FRONTEND bundle, with `{{param}}` interpolation.
    //   3. `message` is the degradation path, not decoration: `HttpException.initMessage`
    //      only reads `response.message`, so without it `exception.message` is the bare
    //      class name ("Bad Request Exception") in the Nest log AND in the REST response
    //      body of the controller this same handler backs.
    // Passing an object to the built-in subclass still keeps `instanceof BadRequestException` intact.
    if (payload.key !== undefined && payload.key !== customFieldDefinition.key) {
      throw new BadRequestException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: `ToolsCustomFieldDefinition.key is immutable after creation (attempted to change "${customFieldDefinition.key}" to "${payload.key}")`,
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
