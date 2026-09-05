/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import {
  BillerBillingRunErrorDto,
  BillerUpdateBillingRunErrorsDto,
} from '@api/biller/billing-run-error';
import { BillerUpdateBillingRunErrorsHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-error')
@Controller('biller/billing-run-errors/update')
@Auth('biller.billingRunError.update')
export class BillerUpdateBillingRunErrorsController {
  constructor(private readonly handler: BillerUpdateBillingRunErrorsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update billing-run-errors' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerBillingRunErrorDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateBillingRunErrorsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
