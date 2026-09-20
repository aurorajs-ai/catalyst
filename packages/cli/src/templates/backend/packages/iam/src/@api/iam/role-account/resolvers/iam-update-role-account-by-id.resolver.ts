/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamRoleAccount, IamUpdateRoleAccountByIdInput } from '@api/graphql.js';
import { IamUpdateRoleAccountByIdHandler } from '@app/iam/role-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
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
