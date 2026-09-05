/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriodDto } from '@api/biller/billing-period';
import { BillerFindBillingPeriodByIdHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-period')
@Controller('biller/billing-period/find')
@Auth('biller.billingPeriod.get')
export class BillerFindBillingPeriodByIdController {
  constructor(private readonly handler: BillerFindBillingPeriodByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find billing-period by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BillerBillingPeriodDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
