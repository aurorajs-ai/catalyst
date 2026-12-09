/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCreateCustomFieldDefinitionInput, ToolsCustomFieldDefinition } from '@api/graphql.js';
import { ToolsCreateCustomFieldDefinitionHandler } from '@app/tools/custom-field-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldDefinition.create')
export class ToolsCreateCustomFieldDefinitionResolver {
  constructor(private readonly handler: ToolsCreateCustomFieldDefinitionHandler) {}

  @Mutation('toolsCreateCustomFieldDefinition')
  async main(
    @Args('payload') payload: ToolsCreateCustomFieldDefinitionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsCustomFieldDefinition> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
