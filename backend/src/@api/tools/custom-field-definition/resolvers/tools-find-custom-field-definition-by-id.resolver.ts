/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCustomFieldDefinition } from '@api/graphql.js';
import { ToolsFindCustomFieldDefinitionByIdHandler } from '@app/tools/custom-field-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldDefinition.get')
export class ToolsFindCustomFieldDefinitionByIdResolver {
  constructor(private readonly handler: ToolsFindCustomFieldDefinitionByIdHandler) {}

  @Query('toolsFindCustomFieldDefinitionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsCustomFieldDefinition> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
