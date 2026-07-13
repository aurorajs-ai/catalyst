/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCustomFieldGroupEntity } from '@api/graphql';
import { ToolsFindCustomFieldGroupEntityByIdService } from '@app/tools/custom-field-group-entity';
import { ToolsCustomFieldGroupEntityFieldSchema } from '@app/tools/custom-field-group-entity/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldGroupEntityByIdHandler {
  constructor(private readonly findByIdService: ToolsFindCustomFieldGroupEntityByIdService) {}

  @Format(ToolsCustomFieldGroupEntityFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroupEntity> {
    const customFieldGroupEntity = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customFieldGroupEntity) {
      throw new NotFoundException(`ToolsCustomFieldGroupEntity with id: ${id}, not found`);
    }

    return customFieldGroupEntity;
  }
}
