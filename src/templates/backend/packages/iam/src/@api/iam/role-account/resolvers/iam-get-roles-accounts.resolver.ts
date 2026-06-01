/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamRoleAccount } from '@api/graphql';
import { IamGetRolesAccountsHandler } from '@app/iam/role-account';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.roleAccount.get')
export class IamGetRolesAccountsResolver {
  constructor(private readonly handler: IamGetRolesAccountsHandler) {}

  @Query('iamGetRolesAccounts')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamRoleAccount[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
