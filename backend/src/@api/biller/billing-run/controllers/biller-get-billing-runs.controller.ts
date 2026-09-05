/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRunDto } from '@api/biller/billing-run';
import { BillerGetBillingRunsHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run')
@Controller('biller/billing-runs/get')
@Auth('biller.billingRun.get')
export class BillerGetBillingRunsController {
  constructor(private readonly handler: BillerGetBillingRunsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get billing-runs according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BillerBillingRunDto],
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
