/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen (design D13):
 *   - Payload narrowed to { period, cycle } — this is not an update-by-id operation.
 *   - @CurrentAccount() supplies launchedByAccountId — IDOR-safe, never client-supplied.
 *   - @Auth('biller.billingRun.launch') — a distinct permission per control-plane endpoint.
 */
import { IamAccount } from '@api/graphql';
import { BillerLaunchBillingRunBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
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
    @Body() payload: { period: string; cycle: string },
    @CurrentAccount() account: IamAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(
      { period: payload.period, cycle: payload.cycle, launchedByAccountId: account.id },
      { timezone, repositoryOptions: { auditing } },
    );
  }
}
