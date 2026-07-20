/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCreateCustomFieldOptionInput } from '@api/graphql';
import { ToolsCreateCustomFieldOptionsHandler } from '@app/tools/custom-field-option';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldOption.create')
export class ToolsCreateCustomFieldOptionsResolver {
  constructor(private readonly handler: ToolsCreateCustomFieldOptionsHandler) {}

  @Mutation('toolsCreateCustomFieldOptions')
  async main(
    @Args('payload') payload: ToolsCreateCustomFieldOptionInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
