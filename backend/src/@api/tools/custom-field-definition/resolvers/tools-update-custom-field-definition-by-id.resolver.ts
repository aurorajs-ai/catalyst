/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import {
  ToolsCustomFieldDefinition,
  ToolsUpdateCustomFieldDefinitionByIdInput,
} from '@api/graphql';
import { ToolsUpdateCustomFieldDefinitionByIdHandler } from '@app/tools/custom-field-definition';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsUpdateCustomFieldDefinitionByIdResolver {
  constructor(private readonly handler: ToolsUpdateCustomFieldDefinitionByIdHandler) {}

  @Mutation('toolsUpdateCustomFieldDefinitionById')
  async main(
    @Args('payload') payload: ToolsUpdateCustomFieldDefinitionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsCustomFieldDefinition> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
