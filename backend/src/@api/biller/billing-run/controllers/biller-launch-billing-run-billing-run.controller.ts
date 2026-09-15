/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen (design D13):
 *   - Payload narrowed to { period, cycle } — this is not an update-by-id operation.
 *   - @CurrentAccount() supplies launchedByAccountId — IDOR-safe, never client-supplied.
 *   - @Auth('biller.billingRun.launch') — a distinct permission per control-plane endpoint.
 *   - `ParseUUIDPipe` on `cycle` rejects a missing or malformed cycle id with 400 before it
 *     reaches `handler.main()`. Without it, a malformed value flowed straight into the launch
 *     handler's cycle lookup, which queries Postgres with `WHERE id = '<value>'` on a `uuid`
 *     column — an invalid literal is a raw DB conversion error (500), not a client-input error.
 */
import { IamAccount } from '@api/graphql';
import { BillerLaunchBillingRunBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run')
@Controller('biller/billing-run/launch-billing-run')
@Auth('biller.billingRun.launch')
export class BillerLaunchBillingRunBillingRunController {
  constructor(private readonly handler: BillerLaunchBillingRunBillingRunHandler) {}

  @Post()
  @ApiOperation({ summary: 'launch-billing-run billing-run' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
  })
  async main(
    @Body('period') period: string,
    @Body('cycle', ParseUUIDPipe) cycle: string,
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
