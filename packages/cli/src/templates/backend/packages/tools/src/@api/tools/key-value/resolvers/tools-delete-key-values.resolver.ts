/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsKeyValue } from '@api/graphql.js';
import { ToolsDeleteKeyValuesHandler } from '@app/tools/key-value/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.keyValue.delete')
export class ToolsDeleteKeyValuesResolver {
  constructor(private readonly handler: ToolsDeleteKeyValuesHandler) {}

  @Mutation('toolsDeleteKeyValues')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsKeyValue[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
