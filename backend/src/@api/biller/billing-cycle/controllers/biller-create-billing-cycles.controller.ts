/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycleDto, BillerCreateBillingCycleDto } from '@api/biller/billing-cycle';
import { BillerCreateBillingCyclesHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-cycle')
@Controller('biller/billing-cycles/create')
@Auth('biller.billingCycle.create')
export class BillerCreateBillingCyclesController {
  constructor(private readonly handler: BillerCreateBillingCyclesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create billing-cycles in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerBillingCycleDto],
  })
  @ApiBody({ type: [BillerCreateBillingCycleDto] })
  async main(
    @Body() payload: BillerCreateBillingCycleDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
