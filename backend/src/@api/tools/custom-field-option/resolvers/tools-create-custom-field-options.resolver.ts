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
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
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
