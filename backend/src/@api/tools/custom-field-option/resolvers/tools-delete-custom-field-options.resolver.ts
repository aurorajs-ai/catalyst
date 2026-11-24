/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsCustomFieldOption } from '@api/graphql.js';
import { ToolsDeleteCustomFieldOptionsHandler } from '@app/tools/custom-field-option/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldOption.delete')
export class ToolsDeleteCustomFieldOptionsResolver {
  constructor(private readonly handler: ToolsDeleteCustomFieldOptionsHandler) {}

  @Mutation('toolsDeleteCustomFieldOptions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsCustomFieldOption[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
