/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen (design D13):
 *   - Payload narrowed to { runId, customerId } — this is not an update-by-id operation.
 *   - @Auth('biller.billingRun.retryCustomer') — a distinct permission per control-plane endpoint.
 */
import { BillerRetryBillingRunCustomerBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run')
@Controller('biller/billing-run/retry-billing-run-customer')
@Auth('biller.billingRun.retryCustomer')
export class BillerRetryBillingRunCustomerBillingRunController {
  constructor(private readonly handler: BillerRetryBillingRunCustomerBillingRunHandler) {}

  @Post()
  @ApiOperation({ summary: 'retry-billing-run-customer billing-run' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: { runId: string; customerId: string },
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, { timezone, repositoryOptions: { auditing } });
  }
}
