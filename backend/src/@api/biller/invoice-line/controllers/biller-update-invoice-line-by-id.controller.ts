/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLineDto, BillerUpdateInvoiceLineByIdDto } from '@api/biller/invoice-line';
import { BillerUpdateInvoiceLineByIdHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice-line')
@Controller('biller/invoice-line/update')
@Auth('biller.invoiceLine.update')
export class BillerUpdateInvoiceLineByIdController {
  constructor(private readonly handler: BillerUpdateInvoiceLineByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update invoice-line by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerInvoiceLineDto,
  })
  async main(
    @Body() payload: BillerUpdateInvoiceLineByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
