/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCustomFieldGroup, ToolsUpdateCustomFieldGroupByIdInput } from '@api/graphql.js';
import { ToolsFindCustomFieldGroupByIdService } from '@app/tools/custom-field-group/application/find/tools-find-custom-field-group-by-id.service.js';
import { ToolsUpdateCustomFieldGroupByIdService } from '@app/tools/custom-field-group/application/update/tools-update-custom-field-group-by-id.service.js';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain/index.js';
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
  @ApplySchema({ schema: ToolsCustomFieldGroupFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateCustomFieldGroupByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroup> {
    const customFieldGroup = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!customFieldGroup) {
      throw new NotFoundException(`ToolsCustomFieldGroup with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, customFieldGroup);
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
