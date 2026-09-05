/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import {
  BillerBillingPeriodDto,
  BillerUpdateBillingPeriodByIdDto,
} from '@api/biller/billing-period';
import { BillerUpdateBillingPeriodByIdHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-period')
@Controller('biller/billing-period/update')
@Auth('biller.billingPeriod.update')
export class BillerUpdateBillingPeriodByIdController {
  constructor(private readonly handler: BillerUpdateBillingPeriodByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update billing-period by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerBillingPeriodDto,
  })
  async main(
    @Body() payload: BillerUpdateBillingPeriodByIdDto,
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
