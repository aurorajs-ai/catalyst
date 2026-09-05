/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunErrorDto } from '@api/biller/billing-run-error';
import { BillerFindBillingRunErrorByIdHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-error')
@Controller('biller/billing-run-error/find')
@Auth('biller.billingRunError.get')
export class BillerFindBillingRunErrorByIdController {
  constructor(private readonly handler: BillerFindBillingRunErrorByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find billing-run-error by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BillerBillingRunErrorDto,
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
