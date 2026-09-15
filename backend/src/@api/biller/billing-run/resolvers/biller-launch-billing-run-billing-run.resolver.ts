/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen (design D13): see the controller's header.
 *   - `ParseUUIDPipe` on `cycle` rejects a missing or malformed cycle id with 400 before it
 *     reaches `handler.main()`. Without it, a malformed value flowed straight into the launch
 *     handler's cycle lookup, which queries Postgres with `WHERE id = '<value>'` on a `uuid`
 *     column — an invalid literal is a raw DB conversion error (500), not a client-input error.
 */
import { IamAccount } from '@api/graphql';
import { BillerLaunchBillingRunBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { ParseUUIDPipe } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.launch')
export class BillerLaunchBillingRunBillingRunResolver {
  constructor(private readonly handler: BillerLaunchBillingRunBillingRunHandler) {}

  @Mutation('billerLaunchBillingRunBillingRun')
  async main(
    @Args('period') period: string,
    @Args('cycle', ParseUUIDPipe) cycle: string,
    @CurrentAccount() account: IamAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(
      { period, cycle, launchedByAccountId: account.id },
      { timezone, repositoryOptions: { auditing } },
    );
  }
}
