/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount } from '@api/graphql';
import { IamCheckUniqueUsernameAccountHandler } from '@app/iam/account';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.account.get')
export class IamCheckUniqueUsernameAccountResolver {
  constructor(private readonly handler: IamCheckUniqueUsernameAccountHandler) {}

  @Query('iamCheckUniqueUsernameAccount')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamAccount[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
