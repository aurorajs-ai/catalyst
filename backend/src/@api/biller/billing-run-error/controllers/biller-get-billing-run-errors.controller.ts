/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunErrorDto } from '@api/biller/billing-run-error';
import { BillerGetBillingRunErrorsHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-error')
@Controller('biller/billing-run-errors/get')
@Auth('biller.billingRunError.get')
export class BillerGetBillingRunErrorsController {
  constructor(private readonly handler: BillerGetBillingRunErrorsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get billing-run-errors according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BillerBillingRunErrorDto],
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
