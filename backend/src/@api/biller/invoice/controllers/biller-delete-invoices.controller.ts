/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoiceDto } from '@api/biller/invoice';
import { BillerDeleteInvoicesHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice')
@Controller('biller/invoices/delete')
@Auth('biller.invoice.delete')
export class BillerDeleteInvoicesController {
  constructor(private readonly handler: BillerDeleteInvoicesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete invoices in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [BillerInvoiceDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
