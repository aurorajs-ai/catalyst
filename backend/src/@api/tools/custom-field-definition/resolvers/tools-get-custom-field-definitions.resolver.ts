/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCustomFieldDefinition } from '@api/graphql';
import { ToolsGetCustomFieldDefinitionsHandler } from '@app/tools/custom-field-definition';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth() // manually maintained, re-apply after regen (design.md D6 - reads stay authenticated-only, no customField.manage)
export class ToolsGetCustomFieldDefinitionsResolver {
  constructor(private readonly handler: ToolsGetCustomFieldDefinitionsHandler) {}

  @Query('toolsGetCustomFieldDefinitions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsCustomFieldDefinition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
