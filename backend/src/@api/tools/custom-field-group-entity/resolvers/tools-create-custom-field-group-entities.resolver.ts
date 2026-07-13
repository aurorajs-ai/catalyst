/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCreateCustomFieldGroupEntityInput } from '@api/graphql';
import { ToolsCreateCustomFieldGroupEntitiesHandler } from '@app/tools/custom-field-group-entity';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsCreateCustomFieldGroupEntitiesResolver {
  constructor(private readonly handler: ToolsCreateCustomFieldGroupEntitiesHandler) {}

  @Mutation('toolsCreateCustomFieldGroupEntities')
  async main(
    @Args('payload') payload: ToolsCreateCustomFieldGroupEntityInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
