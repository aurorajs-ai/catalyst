/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCustomFieldEntity, ToolsUpdateCustomFieldEntityByIdInput } from '@api/graphql.js';
import { ToolsUpdateCustomFieldEntityByIdHandler } from '@app/tools/custom-field-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldEntity.update')
export class ToolsUpdateCustomFieldEntityByIdResolver {
  constructor(private readonly handler: ToolsUpdateCustomFieldEntityByIdHandler) {}

  @Mutation('toolsUpdateCustomFieldEntityById')
  async main(
    @Args('payload') payload: ToolsUpdateCustomFieldEntityByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsCustomFieldEntity> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
