/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoiceDto } from '@api/biller/invoice';
import { BillerFindInvoiceHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice')
@Controller('biller/invoice/find')
@Auth('biller.invoice.get')
export class BillerFindInvoiceController {
  constructor(private readonly handler: BillerFindInvoiceHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find invoice according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BillerInvoiceDto,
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
