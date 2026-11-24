/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCustomFieldDefinition } from '@api/graphql.js';
import { ToolsFindCustomFieldDefinitionHandler } from '@app/tools/custom-field-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
