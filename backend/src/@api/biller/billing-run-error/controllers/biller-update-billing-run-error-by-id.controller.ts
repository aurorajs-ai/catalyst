/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import {
  BillerBillingRunErrorDto,
  BillerUpdateBillingRunErrorByIdDto,
} from '@api/biller/billing-run-error';
import { BillerUpdateBillingRunErrorByIdHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-error')
@Controller('biller/billing-run-error/update')
@Auth('biller.billingRunError.update')
export class BillerUpdateBillingRunErrorByIdController {
  constructor(private readonly handler: BillerUpdateBillingRunErrorByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update billing-run-error by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerBillingRunErrorDto,
  })
  async main(
    @Body() payload: BillerUpdateBillingRunErrorByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
