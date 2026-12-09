/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamCheckUniqueUsernameAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.account.get')
export class IamCheckUniqueUsernameAccountResolver {
  constructor(private readonly handler: IamCheckUniqueUsernameAccountHandler) {}

  @Query('iamCheckUniqueUsernameAccount')
  async main(
    @Args('username') username: string,
    @Args('avoidUsernames') avoidUsernames?: string[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(username, avoidUsernames, { timezone });
  }
}
