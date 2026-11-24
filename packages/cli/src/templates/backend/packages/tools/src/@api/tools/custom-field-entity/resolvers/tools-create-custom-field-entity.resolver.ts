/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCreateCustomFieldEntityInput, ToolsCustomFieldEntity } from '@api/graphql.js';
import { ToolsCreateCustomFieldEntityHandler } from '@app/tools/custom-field-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldEntity.create')
export class ToolsCreateCustomFieldEntityResolver {
  constructor(private readonly handler: ToolsCreateCustomFieldEntityHandler) {}

  @Mutation('toolsCreateCustomFieldEntity')
  async main(
    @Args('payload') payload: ToolsCreateCustomFieldEntityInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsCustomFieldEntity> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
