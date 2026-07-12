/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCreateCustomFieldDefinitionInput, ToolsCustomFieldDefinition } from '@api/graphql';
import { ToolsCreateCustomFieldDefinitionHandler } from '@app/tools/custom-field-definition';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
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
