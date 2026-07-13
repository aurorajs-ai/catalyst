/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCustomFieldGroup, ToolsUpdateCustomFieldGroupByIdInput } from '@api/graphql';
import { ToolsUpdateCustomFieldGroupByIdHandler } from '@app/tools/custom-field-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsUpdateCustomFieldGroupByIdResolver {
  constructor(private readonly handler: ToolsUpdateCustomFieldGroupByIdHandler) {}

  @Mutation('toolsUpdateCustomFieldGroupById')
  async main(
    @Args('payload') payload: ToolsUpdateCustomFieldGroupByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsCustomFieldGroup> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
