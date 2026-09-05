/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLineDto, BillerUpdateInvoiceLinesDto } from '@api/biller/invoice-line';
import { BillerUpdateInvoiceLinesHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice-line')
@Controller('biller/invoice-lines/update')
@Auth('biller.invoiceLine.update')
export class BillerUpdateInvoiceLinesController {
  constructor(private readonly handler: BillerUpdateInvoiceLinesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update invoice-lines' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerInvoiceLineDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateInvoiceLinesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
