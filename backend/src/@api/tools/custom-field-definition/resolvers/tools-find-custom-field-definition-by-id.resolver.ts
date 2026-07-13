/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCustomFieldDefinition } from '@api/graphql';
import { ToolsFindCustomFieldDefinitionByIdHandler } from '@app/tools/custom-field-definition';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth() // manually maintained, re-apply after regen (design.md D6 - reads stay authenticated-only, no customField.manage)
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
