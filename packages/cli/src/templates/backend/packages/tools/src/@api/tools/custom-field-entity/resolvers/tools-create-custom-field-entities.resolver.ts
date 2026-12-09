/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCreateCustomFieldEntityInput } from '@api/graphql.js';
import { ToolsCreateCustomFieldEntitiesHandler } from '@app/tools/custom-field-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldEntity.create')
export class ToolsCreateCustomFieldEntitiesResolver {
  constructor(private readonly handler: ToolsCreateCustomFieldEntitiesHandler) {}

  @Mutation('toolsCreateCustomFieldEntities')
  async main(
    @Args('payload') payload: ToolsCreateCustomFieldEntityInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
