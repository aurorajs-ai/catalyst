/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { ToolsCustomFieldGroup } from '@api/graphql.js';
import { ToolsFindCustomFieldGroupByIdHandler } from '@app/tools/custom-field-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldGroup.get')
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
