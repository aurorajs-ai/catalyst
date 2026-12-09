/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCustomFieldEntity } from '@api/graphql.js';
import { ToolsFindCustomFieldEntityByIdService } from '@app/tools/custom-field-entity/application/find/tools-find-custom-field-entity-by-id.service.js';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldEntityByIdHandler {
  constructor(private readonly findByIdService: ToolsFindCustomFieldEntityByIdService) {}

  @Format(ToolsCustomFieldEntityFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldEntity> {
    const customFieldEntity = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customFieldEntity) {
      throw new NotFoundException(`ToolsCustomFieldEntity with id: ${id}, not found`);
    }

    return customFieldEntity;
  }
}
