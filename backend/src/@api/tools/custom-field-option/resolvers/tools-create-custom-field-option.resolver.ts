/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsCreateCustomFieldOptionInput, ToolsCustomFieldOption } from '@api/graphql.js';
import { ToolsCreateCustomFieldOptionHandler } from '@app/tools/custom-field-option/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldOption.create')
export class ToolsCreateCustomFieldOptionResolver {
  constructor(private readonly handler: ToolsCreateCustomFieldOptionHandler) {}

  @Mutation('toolsCreateCustomFieldOption')
  async main(
    @Args('payload') payload: ToolsCreateCustomFieldOptionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsCustomFieldOption> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
