/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen (design D13):
 *   - Payload narrowed to { runId } — this is not an update-by-id operation.
 *   - @Auth('biller.billingRun.cancel') — a distinct permission per control-plane endpoint.
 */
import { BillerCancelBillingRunBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run')
@Controller('biller/billing-run/cancel-billing-run')
@Auth('biller.billingRun.cancel')
export class BillerCancelBillingRunBillingRunController {
  constructor(private readonly handler: BillerCancelBillingRunBillingRunHandler) {}

  @Post()
  @ApiOperation({ summary: 'cancel-billing-run billing-run' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: { runId: string },
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, { timezone, repositoryOptions: { auditing } });
  }
}
