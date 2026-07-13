/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCustomFieldOption, ToolsUpdateCustomFieldOptionByIdInput } from '@api/graphql';
import { ToolsUpdateCustomFieldOptionByIdHandler } from '@app/tools/custom-field-option';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsUpdateCustomFieldOptionByIdResolver {
  constructor(private readonly handler: ToolsUpdateCustomFieldOptionByIdHandler) {}

  @Mutation('toolsUpdateCustomFieldOptionById')
  async main(
    @Args('payload') payload: ToolsUpdateCustomFieldOptionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsCustomFieldOption> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
