/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamRoleAccount } from '@api/graphql';
import { IamDeleteRoleAccountByIdHandler } from '@app/iam/role-account';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.roleAccount.delete')
export class IamDeleteRoleAccountByIdResolver {
  constructor(private readonly handler: IamDeleteRoleAccountByIdHandler) {}

  @Mutation('iamDeleteRoleAccountById')
  async main(
    @Args('roleId') roleId: string,
    @Args('accountId') accountId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamRoleAccount> {
    return await this.handler.main(roleId, accountId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
