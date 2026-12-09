/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsKeyValue, ToolsUpdateKeyValueByIdInput } from '@api/graphql.js';
import { ToolsUpdateKeyValueByIdHandler } from '@app/tools/key-value/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.keyValue.update')
export class ToolsUpdateKeyValueByIdResolver {
  constructor(private readonly handler: ToolsUpdateKeyValueByIdHandler) {}

  @Mutation('toolsUpdateKeyValueById')
  async main(
    @Args('payload') payload: ToolsUpdateKeyValueByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsKeyValue> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
