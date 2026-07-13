/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCustomFieldOption } from '@api/graphql';
import { ToolsFindCustomFieldOptionHandler } from '@app/tools/custom-field-option';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth() // manually maintained, re-apply after regen (design.md D6 - reads stay authenticated-only, no customField.manage)
export class ToolsFindCustomFieldOptionResolver {
  constructor(private readonly handler: ToolsFindCustomFieldOptionHandler) {}

  @Query('toolsFindCustomFieldOption')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsCustomFieldOption> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
