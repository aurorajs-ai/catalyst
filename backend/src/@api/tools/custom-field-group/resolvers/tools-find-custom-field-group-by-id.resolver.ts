/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCustomFieldGroup } from '@api/graphql';
import { ToolsFindCustomFieldGroupByIdHandler } from '@app/tools/custom-field-group';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth() // manually maintained, re-apply after regen (design.md D6 - reads stay authenticated-only, no customField.manage)
export class ToolsFindCustomFieldGroupByIdResolver {
  constructor(private readonly handler: ToolsFindCustomFieldGroupByIdHandler) {}

  @Query('toolsFindCustomFieldGroupById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsCustomFieldGroup> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
