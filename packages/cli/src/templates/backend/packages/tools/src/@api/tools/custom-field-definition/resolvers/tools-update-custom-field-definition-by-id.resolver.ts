/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import {
  ToolsCustomFieldDefinition,
  ToolsUpdateCustomFieldDefinitionByIdInput,
} from '@api/graphql.js';
import { ToolsUpdateCustomFieldDefinitionByIdHandler } from '@app/tools/custom-field-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldDefinition.update')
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
