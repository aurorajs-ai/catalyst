/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLineDto } from '@api/biller/invoice-line';
import { BillerDeleteInvoiceLinesHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice-line')
@Controller('biller/invoice-lines/delete')
@Auth('biller.invoiceLine.delete')
export class BillerDeleteInvoiceLinesController {
  constructor(private readonly handler: BillerDeleteInvoiceLinesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete invoice-lines in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [BillerInvoiceLineDto],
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
