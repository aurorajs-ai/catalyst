/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerUpdateBillingRunByIdDto } from '@api/biller/billing-run';
import { BillerRetryBillingRunCustomerBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run')
@Controller('biller/billing-run/retry-billing-run-customer')
@Auth('biller.billingRun.update')
export class BillerRetryBillingRunCustomerBillingRunController {
  constructor(private readonly handler: BillerRetryBillingRunCustomerBillingRunHandler) {}

  @Post()
  @ApiOperation({ summary: 'retry-billing-run-customer billing-run' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: BillerUpdateBillingRunByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
