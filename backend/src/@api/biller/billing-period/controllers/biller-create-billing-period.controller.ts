/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriodDto, BillerCreateBillingPeriodDto } from '@api/biller/billing-period';
import { BillerCreateBillingPeriodHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-period')
@Controller('biller/billing-period/create')
@Auth('biller.billingPeriod.create')
export class BillerCreateBillingPeriodController {
  constructor(private readonly handler: BillerCreateBillingPeriodHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create billing-period' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerBillingPeriodDto,
  })
  async main(
    @Body() payload: BillerCreateBillingPeriodDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
