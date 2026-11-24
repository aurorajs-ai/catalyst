/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { ToolsCreateCustomFieldGroupInput } from '@api/graphql.js';
import { ToolsCreateCustomFieldGroupsHandler } from '@app/tools/custom-field-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldGroup.create')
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
