/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { IamAccount, IamUser } from '@api/graphql.js';
import { IamDeleteUserByIdHandler } from '@app/iam/user/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.user.delete')
export class IamDeleteUserByIdResolver {
  constructor(private readonly handler: IamDeleteUserByIdHandler) {}

  @Mutation('iamDeleteUserById')
  async main(
    @Args('id') id: string,
    @CurrentAccount() currentAccount: IamAccount,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamUser> {
    return await this.handler.main(id, currentAccount, constraint, {
      timezone,
    });
  }
}
