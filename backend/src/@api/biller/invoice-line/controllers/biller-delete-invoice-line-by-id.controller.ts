/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLineDto } from '@api/biller/invoice-line';
import { BillerDeleteInvoiceLineByIdHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice-line')
@Controller('biller/invoice-line/delete')
@Auth('biller.invoiceLine.delete')
export class BillerDeleteInvoiceLineByIdController {
  constructor(private readonly handler: BillerDeleteInvoiceLineByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete invoice-line by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerInvoiceLineDto,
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
