/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamRoleAccount, IamUpdateRoleAccountByIdInput } from '@api/graphql';
import { IamUpdateRoleAccountByIdHandler } from '@app/iam/role-account';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.roleAccount.update')
export class IamUpdateRoleAccountByIdResolver {
  constructor(private readonly handler: IamUpdateRoleAccountByIdHandler) {}

  @Mutation('iamUpdateRoleAccountById')
  async main(
    @Args('payload') payload: IamUpdateRoleAccountByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamRoleAccount> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
