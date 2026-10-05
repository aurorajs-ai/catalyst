/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamUpdateAccountByIdInput } from '@api/graphql.js';
import { IamDisableTwoFactorMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.account.update')
export class IamDisableTwoFactorMeAccountResolver {
  constructor(private readonly handler: IamDisableTwoFactorMeAccountHandler) {}

  @Mutation('iamDisableTwoFactorMeAccount')
  async main(
    @Args('payload') payload: IamUpdateAccountByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
