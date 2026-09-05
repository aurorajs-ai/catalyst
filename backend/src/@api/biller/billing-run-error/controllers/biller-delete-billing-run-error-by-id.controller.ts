/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunErrorDto } from '@api/biller/billing-run-error';
import { BillerDeleteBillingRunErrorByIdHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-error')
@Controller('biller/billing-run-error/delete')
@Auth('biller.billingRunError.delete')
export class BillerDeleteBillingRunErrorByIdController {
  constructor(private readonly handler: BillerDeleteBillingRunErrorByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete billing-run-error by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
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
