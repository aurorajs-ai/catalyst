/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCustomFieldOption, ToolsUpdateCustomFieldOptionByIdInput } from '@api/graphql';
import {
  ToolsFindCustomFieldOptionByIdService,
  ToolsUpdateCustomFieldOptionByIdService,
} from '@app/tools/custom-field-option';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain';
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
export class ToolsUpdateCustomFieldOptionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateCustomFieldOptionByIdService,
    private readonly findByIdService: ToolsFindCustomFieldOptionByIdService,
    private readonly i18nService: CoreI18nEmbeddedService,
  ) {}

  @EmitEvent('tools.customFieldOption.updated')
  @ApplySchema(ToolsCustomFieldOptionFieldSchema)
  async main(
    payload: ToolsUpdateCustomFieldOptionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldOption> {
    const customFieldOption = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!customFieldOption) {
      throw new NotFoundException(`ToolsCustomFieldOption with id: ${payload.id}, not found`);
    }

    // @rule BR-TOOLS-CUSTOM-FIELD-001 — code is the machine identifier, fixed at creation.
    if (payload.code !== undefined && payload.code !== customFieldOption.code) {
      throw new BadRequestException('ToolsCustomFieldOption.code is immutable after creation');
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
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
