/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCreateCustomFieldGroupInput } from '@api/graphql';
import { ToolsCreateCustomFieldGroupsHandler } from '@app/tools/custom-field-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsCreateCustomFieldGroupsResolver {
  constructor(private readonly handler: ToolsCreateCustomFieldGroupsHandler) {}

  @Mutation('toolsCreateCustomFieldGroups')
  async main(
    @Args('payload') payload: ToolsCreateCustomFieldGroupInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
