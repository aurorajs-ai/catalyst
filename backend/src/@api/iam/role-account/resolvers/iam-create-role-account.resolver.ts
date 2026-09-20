/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamCreateRoleAccountInput, IamRoleAccount } from '@api/graphql.js';
import { IamCreateRoleAccountHandler } from '@app/iam/role-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.roleAccount.create')
export class IamCreateRoleAccountResolver {
  constructor(private readonly handler: IamCreateRoleAccountHandler) {}

  @Mutation('iamCreateRoleAccount')
  async main(
    @Args('payload') payload: IamCreateRoleAccountInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamRoleAccount> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
