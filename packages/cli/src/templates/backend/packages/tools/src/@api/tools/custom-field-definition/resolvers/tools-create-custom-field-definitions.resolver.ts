/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCreateCustomFieldDefinitionInput } from '@api/graphql.js';
import { ToolsCreateCustomFieldDefinitionsHandler } from '@app/tools/custom-field-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldDefinition.create')
export class ToolsCreateCustomFieldDefinitionsResolver {
  constructor(private readonly handler: ToolsCreateCustomFieldDefinitionsHandler) {}

  @Mutation('toolsCreateCustomFieldDefinitions')
  async main(
    @Args('payload') payload: ToolsCreateCustomFieldDefinitionInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
