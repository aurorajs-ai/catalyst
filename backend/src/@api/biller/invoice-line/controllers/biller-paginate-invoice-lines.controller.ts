/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerPaginateInvoiceLinesHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice-line')
@Controller('biller/invoice-lines/paginate')
@Auth('biller.invoiceLine.get')
export class BillerPaginateInvoiceLinesController {
  constructor(private readonly handler: BillerPaginateInvoiceLinesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate invoice-lines' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
