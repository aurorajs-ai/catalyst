/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCreateCustomFieldDefinitionInput } from '@api/graphql';
import { ToolsCreateCustomFieldDefinitionsHandler } from '@app/tools/custom-field-definition';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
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
