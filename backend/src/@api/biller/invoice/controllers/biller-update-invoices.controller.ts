/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoiceDto, BillerUpdateInvoicesDto } from '@api/biller/invoice';
import { BillerUpdateInvoicesHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice')
@Controller('biller/invoices/update')
@Auth('biller.invoice.update')
export class BillerUpdateInvoicesController {
  constructor(private readonly handler: BillerUpdateInvoicesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update invoices' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerInvoiceDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateInvoicesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
