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
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateCustomFieldGroupByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateCustomFieldGroupByIdService,
    private readonly findByIdService: ToolsFindCustomFieldGroupByIdService,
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
    const labelI18n = (payload.labelI18n ?? {}) as Record<string, string>;
    const i18nRecompute = {
      ...(payload.labelI18n !== undefined
        ? {
            labelI18n: payload.labelI18n,
            labelI18nSearchText: Object.values(labelI18n).join(' ').trim(),
          }
        : {}),
      ...(payload.labelI18n !== undefined ? { translatedLocales: Object.keys(labelI18n) } : {}),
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
