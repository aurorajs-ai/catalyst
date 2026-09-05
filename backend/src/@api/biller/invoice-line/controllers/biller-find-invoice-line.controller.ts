/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLineDto } from '@api/biller/invoice-line';
import { BillerFindInvoiceLineHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice-line')
@Controller('biller/invoice-line/find')
@Auth('biller.invoiceLine.get')
export class BillerFindInvoiceLineController {
  constructor(private readonly handler: BillerFindInvoiceLineHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find invoice-line according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BillerInvoiceLineDto,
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
