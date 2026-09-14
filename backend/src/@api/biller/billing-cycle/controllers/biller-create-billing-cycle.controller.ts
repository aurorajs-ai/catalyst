/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycleDto, BillerCreateBillingCycleDto } from '@api/biller/billing-cycle';
import { BillerCreateBillingCycleHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-cycle')
@Controller('biller/billing-cycle/create')
@Auth('biller.billingCycle.create')
export class BillerCreateBillingCycleController {
  constructor(private readonly handler: BillerCreateBillingCycleHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create billing-cycle' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerBillingCycleDto,
  })
  async main(
    @Body() payload: BillerCreateBillingCycleDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
