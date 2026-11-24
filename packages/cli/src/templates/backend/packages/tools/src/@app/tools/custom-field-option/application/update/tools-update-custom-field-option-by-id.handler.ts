/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsCustomFieldOption, ToolsUpdateCustomFieldOptionByIdInput } from '@api/graphql.js';
import { ToolsFindCustomFieldOptionByIdService } from '@app/tools/custom-field-option/application/find/tools-find-custom-field-option-by-id.service.js';
import { ToolsUpdateCustomFieldOptionByIdService } from '@app/tools/custom-field-option/application/update/tools-update-custom-field-option-by-id.service.js';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain/index.js';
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
export class ToolsUpdateCustomFieldOptionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateCustomFieldOptionByIdService,
    private readonly findByIdService: ToolsFindCustomFieldOptionByIdService,
    private readonly i18nService: CoreI18nEmbeddedService,
  ) {}

  @EmitEvent('tools.customFieldOption.updated')
  @ApplySchema({ schema: ToolsCustomFieldOptionFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateCustomFieldOptionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldOption> {
    const customFieldOption = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!customFieldOption) {
      throw new NotFoundException(`ToolsCustomFieldOption with id: ${payload.id}, not found`);
    }

    // #region customizations
    // `code` is the machine identifier, fixed at creation: only the translatable
    // label is editable afterwards. Not covered by a catalogued business rule yet
    // (BR-TOOLS-CUSTOM-FIELD-001 governs `definition.key`, a different aggregate).
    //
    // Translated-error pipeline. Two non-obvious requirements, both load-bearing:
    //   1. `statusCode` MUST be in the body. `HttpException.createBody` passes an object
    //      argument through verbatim, so it is NOT filled in for us — and
    //      `@nestjs/apollo` only publishes `extensions.originalError` when
    //      `response.statusCode` is truthy. Without it the frontend's `hasOriginalError`
    //      gate (`typeof statusCode === 'number'`) drops the error and NO toast appears.
    //   2. `translation` is resolved CLIENT-side by Transloco, from
    //      `frontend/public/i18n/<bc>/*.json` — never from `backend/src/i18n/`, which only
    //      feeds nestjs-i18n inside the mailer module for e-mail templates.
    //   3. `message` is the degradation path, not decoration: `HttpException.initMessage`
    //      only reads `response.message`, so without it `exception.message` is the bare
    //      class name ("Bad Request Exception") in the Nest log AND in the REST response
    //      body of the controller this same handler backs.
    // Passing an object to the built-in subclass still keeps `instanceof BadRequestException` intact.
    if (payload.code !== undefined && payload.code !== customFieldOption.code) {
      throw new BadRequestException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: `ToolsCustomFieldOption.code is immutable after creation (attempted to change "${customFieldOption.code}" to "${payload.code}")`,
        translation: 'tools.error.customFieldOptionCodeImmutable',
        params: { code: customFieldOption.code, attemptedCode: payload.code },
      });
    }
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, customFieldOption);
    if (payload.labelI18n !== undefined) {
      await this.i18nService.assertActiveLocales(payload.labelI18n, 'labelI18n');
    }
    const i18nRecompute = {
      ...(payload.labelI18n !== undefined
        ? { labelI18nSearchText: this.i18nService.computeSearchText(payload.labelI18n) }
        : {}),
      ...(payload.labelI18n !== undefined
        ? {
            translatedLocales: [
              ...new Set(this.i18nService.computeTranslatedLocales(payload.labelI18n)),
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
