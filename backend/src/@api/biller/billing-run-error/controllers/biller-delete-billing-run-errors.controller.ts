/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunErrorDto } from '@api/biller/billing-run-error';
import { BillerDeleteBillingRunErrorsHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-error')
@Controller('biller/billing-run-errors/delete')
@Auth('biller.billingRunError.delete')
export class BillerDeleteBillingRunErrorsController {
  constructor(private readonly handler: BillerDeleteBillingRunErrorsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete billing-run-errors in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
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
