/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCustomFieldGroupEntity } from '@api/graphql';
import { ToolsFindCustomFieldGroupEntityService } from '@app/tools/custom-field-group-entity';
import { ToolsCustomFieldGroupEntityFieldSchema } from '@app/tools/custom-field-group-entity/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindCustomFieldGroupEntityHandler {
  constructor(private readonly findService: ToolsFindCustomFieldGroupEntityService) {}

  @Format(ToolsCustomFieldGroupEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroupEntity> {
    const customFieldGroupEntity = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!customFieldGroupEntity) {
      throw new NotFoundException(`ToolsCustomFieldGroupEntity not found`);
    }

    return customFieldGroupEntity;
  }
}
