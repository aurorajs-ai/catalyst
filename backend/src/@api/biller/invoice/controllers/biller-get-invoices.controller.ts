/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoiceDto } from '@api/biller/invoice';
import { BillerGetInvoicesHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice')
@Controller('biller/invoices/get')
@Auth('biller.invoice.get')
export class BillerGetInvoicesController {
  constructor(private readonly handler: BillerGetInvoicesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get invoices according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BillerInvoiceDto],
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
