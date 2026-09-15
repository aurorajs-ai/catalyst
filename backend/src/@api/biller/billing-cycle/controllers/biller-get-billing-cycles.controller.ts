/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycleDto } from '@api/biller/billing-cycle';
import { BillerGetBillingCyclesHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-cycle')
@Controller('biller/billing-cycles/get')
@Auth('biller.billingCycle.get')
export class BillerGetBillingCyclesController {
  constructor(private readonly handler: BillerGetBillingCyclesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get billing-cycles according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BillerBillingCycleDto],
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
