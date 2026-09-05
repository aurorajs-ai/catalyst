/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriodDto, BillerUpdateBillingPeriodsDto } from '@api/biller/billing-period';
import { BillerUpdateBillingPeriodsHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-period')
@Controller('biller/billing-periods/update')
@Auth('biller.billingPeriod.update')
export class BillerUpdateBillingPeriodsController {
  constructor(private readonly handler: BillerUpdateBillingPeriodsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update billing-periods' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerBillingPeriodDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateBillingPeriodsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
