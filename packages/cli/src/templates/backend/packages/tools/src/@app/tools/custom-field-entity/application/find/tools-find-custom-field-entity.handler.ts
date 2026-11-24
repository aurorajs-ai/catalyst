/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCustomFieldEntity } from '@api/graphql.js';
import { ToolsFindCustomFieldEntityService } from '@app/tools/custom-field-entity/application/find/tools-find-custom-field-entity.service.js';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldEntityHandler {
  constructor(private readonly findService: ToolsFindCustomFieldEntityService) {}

  @Format(ToolsCustomFieldEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldEntity> {
    const customFieldEntity = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!customFieldEntity) {
      throw new NotFoundException(`ToolsCustomFieldEntity not found`);
    }

    return customFieldEntity;
  }
}
