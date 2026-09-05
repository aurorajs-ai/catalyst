/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriodDto, BillerCreateBillingPeriodDto } from '@api/biller/billing-period';
import { BillerCreateBillingPeriodsHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-period')
@Controller('biller/billing-periods/create')
@Auth('biller.billingPeriod.create')
export class BillerCreateBillingPeriodsController {
  constructor(private readonly handler: BillerCreateBillingPeriodsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create billing-periods in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerBillingPeriodDto],
  })
  @ApiBody({ type: [BillerCreateBillingPeriodDto] })
  async main(
    @Body() payload: BillerCreateBillingPeriodDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
