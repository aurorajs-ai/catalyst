/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCustomFieldDefinition } from '@api/graphql';
import { ToolsFindCustomFieldDefinitionHandler } from '@app/tools/custom-field-definition';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldDefinition.get')
export class ToolsFindCustomFieldDefinitionResolver {
  constructor(private readonly handler: ToolsFindCustomFieldDefinitionHandler) {}

  @Query('toolsFindCustomFieldDefinition')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsCustomFieldDefinition> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
