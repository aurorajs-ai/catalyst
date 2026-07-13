/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCustomFieldGroupEntity } from '@api/graphql';
import { ToolsDeleteCustomFieldGroupEntitiesHandler } from '@app/tools/custom-field-group-entity';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsDeleteCustomFieldGroupEntitiesResolver {
  constructor(private readonly handler: ToolsDeleteCustomFieldGroupEntitiesHandler) {}

  @Mutation('toolsDeleteCustomFieldGroupEntities')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsCustomFieldGroupEntity[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
