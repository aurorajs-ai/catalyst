/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamUpdateTagByIdInput } from '@api/graphql';
import { IamSubmitCustomFieldValuesTagHandler } from '@app/iam/tag';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.tag.update')
export class IamSubmitCustomFieldValuesTagResolver {
  constructor(private readonly handler: IamSubmitCustomFieldValuesTagHandler) {}

  @Mutation('iamSubmitCustomFieldValuesTag')
  async main(
    @Args('payload') payload: IamUpdateTagByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
