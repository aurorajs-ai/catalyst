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
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateCustomFieldDefinitionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateCustomFieldDefinitionByIdService,
    private readonly findByIdService: ToolsFindCustomFieldDefinitionByIdService,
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

    const dataToUpdate = Obj.diff(payload, customFieldDefinition);
    const i18nRecompute = {
      ...(payload.labelI18n !== undefined
        ? {
            labelI18n: payload.labelI18n,
            labelI18nSearchText: Object.values<string>(payload.labelI18n ?? {})
              .join(' ')
              .trim(),
          }
        : {}),
      ...(payload.labelI18n !== undefined
        ? { translatedLocales: [...new Set([...Object.keys(payload.labelI18n ?? {})])] }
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
