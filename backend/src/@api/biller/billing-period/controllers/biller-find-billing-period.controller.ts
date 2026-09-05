/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriodDto } from '@api/biller/billing-period';
import { BillerFindBillingPeriodHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-period')
@Controller('biller/billing-period/find')
@Auth('biller.billingPeriod.get')
export class BillerFindBillingPeriodController {
  constructor(private readonly handler: BillerFindBillingPeriodHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find billing-period according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BillerBillingPeriodDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
