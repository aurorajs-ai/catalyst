/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsCustomFieldOption } from '@api/graphql.js';
import { ToolsGetCustomFieldOptionsHandler } from '@app/tools/custom-field-option/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldOption.get')
export class ToolsGetCustomFieldOptionsResolver {
  constructor(private readonly handler: ToolsGetCustomFieldOptionsHandler) {}

  @Query('toolsGetCustomFieldOptions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsCustomFieldOption[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
