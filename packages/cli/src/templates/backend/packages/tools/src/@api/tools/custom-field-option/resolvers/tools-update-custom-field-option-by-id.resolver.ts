/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsCustomFieldOption, ToolsUpdateCustomFieldOptionByIdInput } from '@api/graphql.js';
import { ToolsUpdateCustomFieldOptionByIdHandler } from '@app/tools/custom-field-option/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldOption.update')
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
