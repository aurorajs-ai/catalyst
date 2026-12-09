/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamResetTwoFactorAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.account.resetTwoFactor')
export class IamResetTwoFactorAccountResolver {
  constructor(private readonly handler: IamResetTwoFactorAccountHandler) {}

  @Mutation('iamResetTwoFactorAccount')
  async main(@Args('id') id: string, @Timezone() timezone?: string): Promise<boolean> {
    return await this.handler.main({ id }, { timezone });
  }
}
