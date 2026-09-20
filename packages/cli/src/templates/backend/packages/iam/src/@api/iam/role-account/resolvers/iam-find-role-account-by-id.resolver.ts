/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamRoleAccount } from '@api/graphql.js';
import { IamFindRoleAccountByIdHandler } from '@app/iam/role-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.roleAccount.get')
export class IamFindRoleAccountByIdResolver {
  constructor(private readonly handler: IamFindRoleAccountByIdHandler) {}

  @Query('iamFindRoleAccountById')
  async main(
    @Args('roleId') roleId: string,
    @Args('accountId') accountId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamRoleAccount> {
    return await this.handler.main(roleId, accountId, constraint, {
      timezone,
    });
  }
}
