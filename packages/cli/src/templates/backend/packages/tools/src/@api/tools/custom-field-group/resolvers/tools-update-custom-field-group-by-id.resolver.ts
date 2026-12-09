/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { ToolsCustomFieldGroup, ToolsUpdateCustomFieldGroupByIdInput } from '@api/graphql.js';
import { ToolsUpdateCustomFieldGroupByIdHandler } from '@app/tools/custom-field-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldGroup.update')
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
